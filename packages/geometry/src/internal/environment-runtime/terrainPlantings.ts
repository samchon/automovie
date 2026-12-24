import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { prepareClosestPointOnSegmentXZ } from "../segment-geometry/segmentDistanceOperations/prepareClosestPointOnSegmentXZ";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import { TERRAIN_PIECES } from "./TERRAIN_PIECES";
import { environmentDimension } from "./environmentDimension";
import { plantingPoints } from "./plantingPoints";

// ProcThreeTree 68fe2ed88194767072116e310b6050d09053c706 src/forest/plan.js:257-303,
// test/forest.test.js:71-87. Independent counters keep variation from advancing
// the location stream or changing the chosen species. A row that asks for more plants
// than fit has those that do.
export function terrainPlantings(
  builder: IEnvironmentBuilder, entry: string, frame: IAutoMovieRigidTransform, seed: string | undefined,
  rows: readonly IAutoMovieEnvironmentPlanting[], drawing: IEnvironmentState.ITerrain, exclusions: IAutoMovieVector3[][],
  ground: IGroundRule,
): void {
  const field = ["entries", entry, "content", "plantings"];
  if (seed === undefined) {
    builder.report(
      new EnvironmentFault(field, "Plantings require an environment seed"),
    );
    return;
  }
  const { report } = builder;
  const parcel: string = seed;
  const { width, depth } = drawing.rule.extent;
  const { x, y, z } = frame.position;
  const forbidden = exclusions.map((ring) => ({
    contains: prepareSurfaceContainsPoint(ring),
    edges: ring.map((p, i) =>
      prepareClosestPointOnSegmentXZ(p, ring[(i + 1) % ring.length]!),
    ),
  }));
  const seen = new Set<string>();
  const vertical = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  for (const row of rows) builder.attempt([...field, row.id], () => plant(row));

  function plant(row: IAutoMovieEnvironmentPlanting): void {
    const { id } = row;
    const path = [...field, id];
    if (
      !id.trim() ||
      seen.has(id) ||
      Object.keys(TERRAIN_PIECES).includes(id.split("/")[0]!)
    )
      throw new EnvironmentFault(path, "Duplicate, blank or reserved planting name");
    seen.add(id);
    const count: number | undefined = row.count === undefined
      ? undefined
      : Math.min(0xffffffff, Math.round(row.count));
    if (count !== row.count)
      report(new EnvironmentFault([...path, "count"], "A count must be a positive whole number"));
    if (count !== undefined && count <= 0) throw new EnvironmentFault([...path, "count"], "No plant is asked for",
      undefined, undefined, undefined, undefined, count !== row.count);
    const variation: number = Math.min(1, Math.max(0, row.variation ?? 1));
    // Out of its limits a lean has no attitude to take, so the stems stand upright.
    const lean = row.lean && row.lean.most >= 0 && row.lean.most < 90 && (row.lean.spread ?? 0) >= 0 &&
      (row.lean.spread ?? 0) <= 180 ? row.lean : undefined;
    if (variation !== (row.variation ??
      1) || lean !== row.lean)
      report(new EnvironmentFault(path, "Invalid variation or lean"));
    const random = createRandom(deriveSeed(parcel, "plantings", id));
    const choices = random.stream("species");
    const widths = random.stream("width");
    const heights = random.stream("height");
    const tilts = lean && random.stream("lean");
    const headings = lean && random.stream("heading");
    const turns = random.stream("turn");
    const tints = random.stream("tint");
    let total = 0;
    let widest = 0;
    const ids = new Set<string>();
    const options = row.species.flatMap(
      (s) => builder.attempt([...path, "species", s.id], () => [prepare(s)]) ?? [],
    );

    function prepare(s: IAutoMovieEnvironmentSpecies) {
      const key = [...path, "species", s.id];
      const { publication } = builder.lookup(entry, s.model);
      const trunk = environmentDimension(publication, s.trunk);
      const stature = s.stature === undefined
        ? undefined
        : environmentDimension(publication, s.stature);
      const { weight = 1, scale = 1 } = s;
      const invalid = new EnvironmentFault(
        key,
        "Invalid species identity, weight, tint or dimensions",
      );
      if (
        !s.id ||
        ids.has(s.id) ||
        weight <= 0 ||
        scale <= 0 ||
        trunk < 0 ||
        (stature !== undefined &&
        stature <= 0)
      )
        throw invalid;
      // A tint that is no colour is passed over.
      const tints = s.tints?.filter((v) => /^#[0-9a-f]{6}$/i.test(v)) ?? [];
      if (s.tints && (!tints.length ||
        tints.length < s.tints.length))
        report(invalid);
      ids.add(s.id);
      const width = bounds(s.width, s.trunks, trunk);
      const height = bounds(s.height, s.heights, stature);
      total += weight;
      widest = Math.max(widest, trunk * width.most);
      return { s, tints, width, height, trunk, publication, end: total };

      function bounds(relative?: IAutoMovieEnvironmentSpecies.IRange, absolute?: IAutoMovieEnvironmentSpecies.IRange,
        measure?: number): IAutoMovieEnvironmentSpecies.IRange {
        if (absolute && (relative || !measure))
          report(new EnvironmentFault(key, "A metre range requires its own positive measure"));
        const metres = measure ? absolute : undefined;
        const limits = metres ?? relative ?? { least: 1, most: 1 };
        const least: number = Math.min(limits.least, limits.most);
        const ranged = new EnvironmentFault(key, "Invalid size range");
        if (least <= 0) throw ranged;
        if (limits.most < limits.least) report(ranged);
        const stretch = (v: number): number => scale *
          (metres ? 1 + variation * (v / measure! - 1) : v);
        return {
          least: stretch(least),
          most: stretch(Math.max(limits.least, limits.most)),
        };
      }
    }
    // Sum of species weights can overflow to Infinity. A species that is left out has its finding.
    if (total <= 0 || total === Infinity) throw new EnvironmentFault(path, "Select weighted species",
      undefined, undefined, undefined, undefined, row.species.length > 0 && !options.length);
    const transforms: IAutoMovieCompilerEnvironment.IInstance[] = [];
    plantingPoints(row.area, row.spacing ?? widest, random, (point, i) => {
      const ticket = choices.float(i) * total;
      const choice = (options.find((option) => ticket < option.end) ?? options.at(-1))!;
      const { s, width: band, height } = choice;
      const across = band.least + (band.most - band.least) * widths.float(i);
      const angle = lean ? lean.most * tilts!.float(i) : 0;
      const radius = choice.trunk * across / 2 / (angle ? cosBinary64(angle * Math.PI / 180) : 1);
      const q = { x: point.x + x, z: point.z + z };
      if (Math.min(point.x, point.z, width - point.x, depth - point.z) <= radius ||
        forbidden.some((zone) => zone.contains(q) || zone.edges.some((edge) => {
          const p = edge(q);
          return hypotBinary64(q.x - p.x, q.z - p.z) <= radius;
        }))) return false;
      const up = height.least + (height.most - height.least) * heights.float(i);
      let rotation = vertical(s.turn === false ? 0 : 360 * turns.float(i));
      if (lean) {
        const heading = (lean.toward + (lean.spread ?? 0) * (2 * headings!.float(i) - 1)) * Math.PI / 180;
        const tilt = prepareAxisAngle({ x: cosBinary64(heading), y: 0, z: -sinBinary64(heading) });
        rotation = multiply(tilt(angle), rotation);
      }
      transforms.push({ id: String(i), prototype: s.id, rotation, scale: { x: across, y: up, z: across },
        translation: { ...point, y: ground.height(q.x, q.z) - y },
        ...(choice.tints.length ? { palette: choice.tints[Math.floor(tints.float(i) * choice.tints.length)]! } : {}) });
      return true;
    }, count);
    if (count !== undefined && transforms.length < count)
      report(new EnvironmentFault([...path, "count"], "Only " + transforms.length + " plants fit",
        transforms.length ? { kind: "range", minimum: 1, maximum: transforms.length, whole: true, unit: "" } : undefined,
        "Reduce the count or expand the planting area.", count));
    builder.state.instances.push({
      path: [entry, id],
      frame,
      transforms,
      prototypes: options.map(({ s, publication }) => ({
        id: s.id,
        model: publication,
      })),
    });
  }
}
