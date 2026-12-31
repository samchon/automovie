import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieModelSubstance,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { placedExtent } from "../family/placedExtent";
import { partSolids } from "../model-relation/partSolids";
import type { IPlantMisfit } from "../plant-footing/IPlantMisfit";
import { footingFaults } from "../plant-footing/footingFaults";
import { plantMisfits } from "../plant-footing/plantMisfits";
import { slopeAngle } from "../plant-footing/slopeAngle";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { of } from "../rigid-transforms/transform/of";
import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { prepareClosestPointOnSegmentXZ } from "../segment-geometry/segmentDistanceOperations/prepareClosestPointOnSegmentXZ";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { ITerrainExclusion } from "./ITerrainExclusion";
import { collisionIndex } from "./collisionIndex";
import { environmentDimension } from "./environmentDimension";
import { planBounds } from "./planBounds";
import { environmentShape } from "./environmentShape";
import { plantingPoints } from "./plantingPoints";
import { scalePhysicalShape } from "./scalePhysicalShape";

/**
 * Place the plants of a terrain. A row that asks for more than fit has those that do.
 *
 * Counters of their own keep a variation from moving the places or changing the species.
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): a forest from seeded counters
 */
export function terrainPlantings(
  builder: IEnvironmentBuilder, entry: string, frame: IAutoMovieRigidTransform, seed: string | undefined,
  rows: readonly IAutoMovieEnvironmentPlanting[], drawing: IEnvironmentState.ITerrain, exclusions: readonly ITerrainExclusion[],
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
  if (!rows.length) return;
  const parcel: string = seed;
  const { width, depth } = drawing.rule.extent;
  const { y } = frame.position;
  const world = preparePoint(frame);
  const composeWorld = prepareCompose(frame);
  // Only a candidate inside the parcel can reach an exclusion. Its rim and
  // islands are needed only after the candidate reaches its bounds.
  let zones: ReturnType<typeof prepareZones> | undefined;
  function prepareZones() {
    return collisionIndex(exclusions.map((zone) => {
      let prepared: ReturnType<typeof prepareZone> | undefined;
      return {
        bounds: planBounds(zone.ring, 0),
        read() {
          prepared ??= prepareZone(zone);
          return prepared;
        },
      };
    }));
  }
  function prepareZone({ ring, holes = [], water }: ITerrainExclusion) {
    return {
      water,
      contains: prepareSurfaceContainsPoint(ring),
      islands: holes.map((hole) => prepareSurfaceContainsPoint(hole)),
      edges: collisionIndex([ring, ...holes].flatMap((loop) => loop.map((p, i) => {
        const end = loop[(i + 1) % loop.length]!;
        return { bounds: planBounds([p, end], 0), nearest: prepareClosestPointOnSegmentXZ(p, end) };
      }))),
    };
  }
  const seen = new Set<string>();
  const seenModels = new Set(builder.state.instanceModels?.map(({ key }) => key));
  const vertical = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  for (const row of rows) builder.attempt([...field, row.id], () => plant(row));

  function plant(row: IAutoMovieEnvironmentPlanting): void {
    const { id } = row;
    const path = [...field, id];
    if (!id.trim() || seen.has(id))
      throw new EnvironmentFault(path, "Duplicate or blank planting name");
    seen.add(id);
    const count: number | undefined = row.count;
    if (count !== undefined && (!Number.isInteger(count) || count <= 0 || count > 0xffffffff))
      throw new EnvironmentFault([...path, "count"], "A count must be a positive whole number",
        { kind: "range", minimum: 1, maximum: 0xffffffff, whole: true, unit: "" }, undefined, count);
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

    interface ISpeciesSolid {
      readonly part: string;
      readonly index: number;
      readonly shape: IAutoMoviePhysicalShape;
      readonly anchored: boolean;
      readonly surface: AutoMovieModelMaterial | null;
      readonly substances: Readonly<Record<string, IAutoMovieModelSubstance>> | undefined;
    }

    function prepare(s: IAutoMovieEnvironmentSpecies) {
      const key = [...path, "species", s.id];
      const model: IEnvironmentInput.IModel = builder.lookup(entry, s.model);
      const { publication } = model;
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
      for (
        const { field: part, value, reason } of
        footingFaults(s.footing ?? {})
      )
        report(new EnvironmentFault([...key, "footing", part], reason, undefined, undefined, value));
      ids.add(s.id);
      const width = bounds(s.width, s.trunks, trunk);
      const height = bounds(s.height, s.heights, stature);
      total += weight;
      widest = Math.max(widest, trunk * width.most);
      const extent: IAutoMovieWorldBounds | null = model.scene.parts.length
        ? builder.extent(model)
        : null;
      const fixedSet: ReadonlySet<string> = new Set(model.fixed);
      const { surfaces = {}, material = null, substances } = publication.model;
      const solids: ISpeciesSolid[] = [];
      const solidEntries = Object.entries(model.solids);
      if (solidEntries.some(([, list]) => list.length > 0)) {
        for (const [part, shapes] of solidEntries) {
          const partAnchored: boolean = model.joints.length === 0 || fixedSet.has(part);
          const surface: AutoMovieModelMaterial | null = Object.hasOwn(surfaces, part)
            ? surfaces[part] ?? material : material;
          for (const [index, shape] of shapes.entries())
            solids.push({ part, index, shape, anchored: partAnchored, surface, substances });
        }
      } else {
        for (const part of model.scene.parts) {
          const partAnchored: boolean = model.joints.length === 0 || fixedSet.has(part.id);
          const surface: AutoMovieModelMaterial | null = Object.hasOwn(surfaces, part.id)
            ? surfaces[part.id] ?? material : material;
          for (const [index, shape] of partSolids(part, model.solids).entries())
            solids.push({ part: part.id, index, shape, anchored: partAnchored, surface, substances });
        }
      }
      return { s, tints, width, height, trunk, publication, model, extent, solids, end: total };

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
    /** The farthest misfit of each measure of each species, and the places that it cost. */
    const misfits = new Map<string, { path: string[]; worst: IPlantMisfit; places: number }>();
    /** Waters that were asked to bear a plant and state no bed. */
    const bottomless = new Set<NonNullable<ITerrainExclusion["water"]>>();
    // The oblique section of the widest stem has its largest diameter at maximum lean.
    const spacing = row.spacing ?? (lean ? widest / cosBinary64(lean.most * Math.PI / 180) : widest);
    plantingPoints(row.area, spacing, random, (point, i) => {
      const ticket = choices.float(i) * total;
      const choice = (options.find((option) => ticket < option.end) ?? options.at(-1))!;
      const { s, width: band, height } = choice;
      const across = band.least + (band.most - band.least) * widths.float(i);
      const angle = lean ? lean.most * tilts!.float(i) : 0;
      const radius = choice.trunk * across / 2 / (angle ? cosBinary64(angle * Math.PI / 180) : 1);
      const q = world({ x: point.x, y: 0, z: point.z });
      if (
        Math.min(point.x, point.z, width - point.x, depth - point.z) <= radius
      )
        return false;
      const { footing } = s;
      const covers: NonNullable<ITerrainExclusion["water"]>[] = [];
      if (exclusions.length) {
        zones ??= prepareZones();
        const bounds: IAutoMovieWorldBounds = {
          min: { x: q.x - radius, y: 0, z: q.z - radius },
          max: { x: q.x + radius, y: 0, z: q.z + radius },
        };
        for (const zone of zones(bounds)) {
          const { water, contains, islands, edges } = zone.read();
          if (edges(bounds).some(({ nearest }) => {
            return horizontalDistance(q, nearest(q)) <= radius;
          })) return false;
          if (!contains(q) || islands.some((inside) => inside(q))) continue;
          if (!water || !footing?.depth) return false;
          covers.push(water);
        }
      }
      const unknown = covers.filter((water) => water.depth === undefined);
      for (const water of unknown) bottomless.add(water);
      if (unknown.length) return false;
      const under: number = Math.max(0, ...covers.map((water) => water.depth!));
      const up = height.least + (height.most - height.least) * heights.float(i);
      let sampledHeight: number | undefined;
      if (footing) {
        const sampled = footing.slope ? ground.sample(q.x, q.z) : null;
        if (sampled) sampledHeight = sampled.height;
        const normal = sampled?.normal;
        const wrong = plantMisfits(footing, {
          slope: normal ? slopeAngle(normal) : null,
          depth: under,
          size: up,
        });
        for (const misfit of wrong) {
          const at = [s.id, "footing", misfit.measure];
          const last = misfits.get(at.join("/"));
          misfits.set(at.join("/"), { path: at, places: (last?.places ?? 0) + 1,
            worst: last && last.worst.excess >= misfit.excess ? last.worst : misfit });
        }
        if (wrong.length) return false;
      }
      let rotation = vertical(s.turn === false ? 0 : 360 * turns.float(i));
      if (lean) {
        const heading = (lean.toward + (lean.spread ?? 0) * (2 * headings!.float(i) - 1)) * Math.PI / 180;
        const tilt = prepareAxisAngle({ x: cosBinary64(heading), y: 0, z: -sinBinary64(heading) });
        rotation = multiply(tilt(angle), rotation);
      }
      const plantKey: string = String(i);
      const translation = { ...point, y: (sampledHeight ?? ground.height(q.x, q.z)) - under - y };
      const plantScale = { x: across, y: up, z: across };
      transforms.push({ id: plantKey, prototype: s.id, rotation, scale: plantScale,
        translation,
        ...(choice.tints.length ? { palette: choice.tints[Math.floor(tints.float(i) * choice.tints.length)]! } : {}) });
      const plantPath: readonly [string, ...string[]] = [entry, "plantings", id, plantKey];
      const plantAddress: string = builder.address(plantPath);
      const worldPlantFrame: IAutoMovieRigidTransform = composeWorld({
        position: translation,
        rotation,
      });
      const extent: IAutoMovieWorldBounds | null = choice.extent ? {
        min: { x: choice.extent.min.x * across, y: choice.extent.min.y * up, z: choice.extent.min.z * across },
        max: { x: choice.extent.max.x * across, y: choice.extent.max.y * up, z: choice.extent.max.z * across },
      } : null;
      if (extent) builder.state.extents?.set(plantAddress, extent);
      const plantBounds: IAutoMovieWorldBounds | null = extent
        ? placedExtent(extent, of(worldPlantFrame.position, worldPlantFrame.rotation)) : null;
      builder.record({
        id: plantAddress,
        entryId: entry,
        path: plantPath,
        iterations: [transforms.length - 1],
        frame: worldPlantFrame,
        model: choice.publication,
        bounds: plantBounds,
        anchored: true,
        anchoredParts: choice.model.fixed,
      });
      for (const solid of choice.solids) {
        builder.state.collisions.push(
          environmentShape(
            plantAddress,
            solid.part,
            solid.index,
            worldPlantFrame,
            scalePhysicalShape(solid.shape, plantScale),
            solid.anchored,
            solid.surface,
            solid.substances,
          ),
        );
      }
      return true;
    }, count);
    // Where all that were asked for stand, the places that were passed over cost nothing.
    if (count === undefined || transforms.length < count) {
      for (const { path: at, worst, places } of misfits.values())
        report(new EnvironmentFault([...path, "species", ...at],
          `${places} of the places are left empty: the plant ${worst.reason} at the farthest`, undefined,
          "Widen the range, or move the area.", worst.measured));
      for (const water of bottomless)
        report(new EnvironmentFault(["entries", entry, "content", ...water.path, "depth"],
          "A plant that stands in water needs the depth of this one"));
    }
    if (count !== undefined && transforms.length < count)
      report(new EnvironmentFault([...path, "count"], "Only " + transforms.length + " plants fit",
        transforms.length ? { kind: "range", minimum: 1, maximum: transforms.length, whole: true, unit: "" } : undefined,
        "Reduce the count or expand the planting area.", count));
    if (builder.state.instanceModels) {
      for (const { publication, model } of options) {
        if (seenModels.has(publication.key)) continue;
        seenModels.add(publication.key);
        builder.state.instanceModels.push({ key: publication.key, model: model.scene });
      }
    }
    builder.state.instances.push({
      path: [entry, "plantings", id],
      frame,
      transforms,
      prototypes: options.map(({ s, publication }) => ({
        id: s.id,
        model: publication,
      })),
    });
  }
}
