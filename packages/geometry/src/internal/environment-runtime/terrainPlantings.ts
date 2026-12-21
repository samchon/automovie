import type {
  IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentPlanting, IAutoMovieEnvironmentSpecies,
  IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { prepareClosestPointOnSegmentXZ } from "../segment-geometry/segmentDistanceOperations/prepareClosestPointOnSegmentXZ";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentDimension } from "./environmentDimension";
import { plantingPoints } from "./plantingPoints";

// ProcThreeTree 68fe2ed88194767072116e310b6050d09053c706 src/forest/plan.js:257-303,
// test/forest.test.js:71-87. Independent counters keep variation from advancing
// the location stream or changing the chosen species.
export function terrainPlantings(
  builder: IEnvironmentBuilder, entry: string, frame: IAutoMovieRigidTransform, seed: string | undefined,
  rows: readonly IAutoMovieEnvironmentPlanting[], drawing: IEnvironmentState.ITerrain, exclusions: IAutoMovieVector3[][],
  ground: IGroundRule,
): void {
  const field = ["entries", entry, "content", "plantings"];
  if (seed === undefined) throw new EnvironmentFault(field, "Plantings require an environment seed");
  const { width, depth } = drawing.rule.extent;
  const { x, y, z } = frame.position;
  const forbidden = exclusions.map((ring) => ({
    contains: prepareSurfaceContainsPoint(ring),
    edges: ring.map((p, i) => prepareClosestPointOnSegmentXZ(p, ring[(i + 1) % ring.length]!)),
  }));
  const seen = new Set<string>();
  const vertical = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const errors: EnvironmentFault[] = [];
  for (const row of rows) {
    try { plant(row); }
    catch (error) {
      if (!(error instanceof Error)) throw error;
      errors.push(error instanceof EnvironmentFault ? error : new EnvironmentFault([...field, row.id], error.message));
    }
  }
  if (errors.length) throw new AggregateError(errors);

  function plant(row: IAutoMovieEnvironmentPlanting): void {
    const { id, variation = 1, count, lean } = row;
    const path = [...field, id];
    if (!id.trim() || seen.has(id) || ["ground", "regions", "water", "paths"].includes(id.split("/")[0]!))
      throw new EnvironmentFault(path, "Duplicate, blank or reserved planting name");
    seen.add(id);
    if (count !== undefined && (!Number.isSafeInteger(count) || count <= 0 || count > 0xffffffff))
      throw new EnvironmentFault([...path, "count"], "A count must be a positive whole number");
    if (variation < 0 || variation > 1 || (lean && (lean.most < 0 || lean.most >= 90 ||
      (lean.spread ?? 0) < 0 || (lean.spread ?? 0) > 180))) throw new EnvironmentFault(path, "Invalid variation or lean");
    const random = createRandom(deriveSeed(seed!, "plantings", id));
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
    const options = row.species.map((s) => {
      const key = [...path, "species", s.id];
      const { publication } = builder.lookup(entry, s.model);
      const trunk = environmentDimension(publication, s.trunk);
      const stature = s.stature === undefined ? undefined : environmentDimension(publication, s.stature);
      const { weight = 1, scale = 1 } = s;
      if (!s.id || ids.has(s.id) || weight <= 0 || scale <= 0 || trunk < 0 ||
        (stature !== undefined && stature <= 0) || s.tints && (!s.tints.length || s.tints.some((v) => !/^#[0-9a-f]{6}$/i.test(v))))
        throw new EnvironmentFault(key, "Invalid species identity, weight, tint or dimensions");
      ids.add(s.id);
      const width = bounds(s.width, s.trunks, trunk);
      const height = bounds(s.height, s.heights, stature);
      total += weight;
      widest = Math.max(widest, trunk * width.most);
      return { s, width, height, trunk, publication, end: total };

      function bounds(relative?: IAutoMovieEnvironmentSpecies.IRange, absolute?: IAutoMovieEnvironmentSpecies.IRange,
        measure?: number): IAutoMovieEnvironmentSpecies.IRange {
        if (absolute && (relative || !measure)) throw new EnvironmentFault(key, "A metre range requires its own positive measure");
        const limits = absolute ?? relative ?? { least: 1, most: 1 };
        if (limits.least <= 0 || limits.most < limits.least) throw new EnvironmentFault(key, "Invalid size range");
        const stretch = (v: number): number => scale * (absolute ? 1 + variation * (v / measure! - 1) : v);
        return { least: stretch(limits.least), most: stretch(limits.most) };
      }
    });
    // Sum of species weights can overflow to Infinity.
    if (total <= 0 || total === Infinity) throw new EnvironmentFault(path, "Select weighted species");
    const transforms: IAutoMovieCompilerEnvironment.IInstance[] = [];
    plantingPoints(row.area, row.spacing ?? widest, random, (point, i) => {
      const ticket = choices.float(i) * total;
      const choice = (options.find((option) => ticket < option.end) ?? options.at(-1))!;
      const { s, width: band, height } = choice;
      const across = band.least + (band.most - band.least) * widths.float(i);
      const angle = lean ? lean.most * tilts!.float(i) : 0;
      const radius = choice.trunk * across / 2 / (angle ? Math.cos(angle * Math.PI / 180) : 1);
      const q = { x: point.x + x, z: point.z + z };
      if (Math.min(point.x, point.z, width - point.x, depth - point.z) <= radius ||
        forbidden.some((zone) => zone.contains(q) || zone.edges.some((edge) => {
          const p = edge(q);
          return Math.hypot(q.x - p.x, q.z - p.z) <= radius;
        }))) return false;
      const up = height.least + (height.most - height.least) * heights.float(i);
      let rotation = vertical(s.turn === false ? 0 : 360 * turns.float(i));
      if (lean) {
        const heading = (lean.toward + (lean.spread ?? 0) * (2 * headings!.float(i) - 1)) * Math.PI / 180;
        const tilt = prepareAxisAngle({ x: Math.cos(heading), y: 0, z: -Math.sin(heading) });
        rotation = multiply(tilt(angle), rotation);
      }
      transforms.push({ id: String(i), prototype: s.id, rotation, scale: { x: across, y: up, z: across },
        translation: { ...point, y: ground.height(q.x, q.z) - y },
        ...(s.tints ? { palette: s.tints[Math.floor(tints.float(i) * s.tints.length)]! } : {}) });
      return true;
    }, count);
    if (count !== undefined && transforms.length < count)
      throw new EnvironmentFault([...path, "count"], "Only " + transforms.length + " plants fit",
        transforms.length ? { kind: "range", minimum: 1, maximum: transforms.length, whole: true, unit: "" } : undefined,
        "Reduce the count or expand the planting area.", count);
    builder.state.instances.push({ path: [entry, id], frame, transforms,
      prototypes: options.map(({ s, publication }) => ({ id: s.id, model: publication })) });
  }
}
