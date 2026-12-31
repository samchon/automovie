import type {
  IAutoMovieEnvironmentGround,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { canonicalize } from "../canonical-json/canonicalize";
import type { IGroundSlope } from "../graded-ground/IGroundSlope";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { isUprightFrame } from "./isUprightFrame";
import { planBounds } from "./planBounds";
import { worldDeckPatch } from "./worldDeckPatch";

/**
 * Prepare the ground under a point of the given layers.
 *
 * A point that states its height is answered by the topmost patch at or below it, so what
 * stands under a deck is not lifted onto it.
 *
 * Select the supporting patch before reporting its finish. A lattice seam has a
 * derivative on each side. Where several patches at one height state different
 * finishes, the first declared one is answered and `tell` hears of it, or it throws
 * where nobody listens.
 *
 * @reference [O3DE](https://github.com/o3de/o3de): terrain height lookup and blending
 */
export function environmentGround(
  patches: readonly IEnvironmentState.IPatch[], spaces: ReadonlySet<string>,
  spaceFrames?: ReadonlyMap<string, IAutoMovieRigidTransform>,
  localHeight: boolean = false,
): (
  point: IAutoMovieEnvironmentGround.IPoint,
  tell?: (fault: EnvironmentFault) => void,
) => IAutoMovieEnvironmentGround | null {
  if (spaces.size === 0)
    return () => { throw new RangeError("Select a prepared space and a finite world point"); };
  const grades = new Map<IAutoMovieHeightRule.IGraded, ReturnType<typeof prepareGradedGround>>();
  type Row = ReturnType<typeof prepare>;
  interface ILayer {
    readonly surfaces: ReadonlySet<string>;
    /** Its patches whose plan box meets another one. */
    readonly near: (plan: IAutoMovieWorldBounds) => readonly Row[];
    /** World-to-layer transform for non-upright layers; absent for upright layers. */
    readonly toLocal?: (point: IAutoMovieVector3) => IAutoMovieVector3;
    readonly frame?: IAutoMovieRigidTransform;
  }
  const turned = new Map<string, { readonly frame: IAutoMovieRigidTransform; readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3 }>();
  if (spaceFrames && localHeight) {
    for (const id of spaces) {
      const frame = spaceFrames.get(id);
      if (frame && !isUprightFrame(frame)) {
        turned.set(id, { frame, toLocal: preparePoint(inverse(frame)) });
      }
    }
  }
  const rows: Map<string, Row[]> = new Map([...spaces].map((id) => [id, []]));
  const surfaces = new Map([...spaces].map((id) => [id, new Set<string>()]));
  for (const source of patches) {
    const bucket = rows.get(source.support.spaceId);
    if (!bucket) continue;
    const patch = localHeight ? source : worldDeckPatch(source);
    const id = patch.support.spaceId;
    surfaces.get(id)!.add(patch.support.surfaceId);
    if (!localHeight && patch.layerFrame) continue;
    if (patch.layerFrame && !turned.has(id))
      turned.set(id, { frame: patch.layerFrame, toLocal: preparePoint(inverse(patch.layerFrame)) });
    bucket.push(prepare(patch, turned.get(id)?.toLocal));
  }
  const layers: ReadonlyMap<string, ILayer> = new Map([...rows].map(([id, own]) => {
    const info = turned.get(id);
    return [id, {
      surfaces: surfaces.get(id)!,
      near: collisionIndex(own),
      ...(info ? { toLocal: info.toLocal, frame: info.frame } : {}),
    }];
  }));

  function prepare(
    patch: IEnvironmentState.IPatch,
    toLocal?: (point: IAutoMovieVector3) => IAutoMovieVector3,
  ) {
    if (patch.rule.kind === "graded" && !grades.has(patch.rule))
      grades.set(patch.rule, prepareGradedGround(patch.rule));
    const boundary = toLocal ? patch.support.boundary.map(toLocal) : patch.support.boundary;
    const holes = toLocal
      ? patch.support.holes.map((ring) => ring.map(toLocal))
      : patch.support.holes;
    return {
      ...patch, contains: prepareSurfaceContainsPoint(boundary),
      // A point within the weld of a border is on the patch.
      bounds: planBounds(boundary, placeWeldDistance(boundary)),
      holes: holes.map((ring) => prepareSurfaceContainsPoint(ring, false)),
      ground: patch.rule.kind === "graded" ? undefined : prepareGroundRule(patch.rule),
    };
  }
  return (
    point,
    tell = (fault) => {
    throw fault;
  },
  ): IAutoMovieEnvironmentGround | null => {
    const { spaceId, surfaceId } = point;
    const layer: ILayer | undefined = layers.get(spaceId);
    if (!layer)
      throw new RangeError("Select a prepared space and a finite world point");
    if (surfaceId !== undefined && !layer.surfaces.has(surfaceId))
      throw new RangeError(`Unknown surface ${surfaceId}`);
    let x: number = point.x;
    let z: number = point.z;
    let below: number | undefined = point.below;
    let queryPoint: { readonly x: number; readonly z: number } = point;
    if (layer.toLocal && layer.frame) {
      const local = layer.toLocal({
        x: point.x,
        y: point.below ?? layer.frame.position.y,
        z: point.z,
      });
      x = local.x;
      z = local.z;
      below = point.below === undefined ? undefined : local.y;
      queryPoint = local;
    }
    let highest: number = -Infinity;
    const under: { row: Row; height: number }[] = [];
    // Grading yields height and slope together. Ground and finish patches
    // over the same parcel use one sample, local to this read.
    let samples: Map<IAutoMovieHeightRule.IGraded, IGroundSlope> | undefined;
    const qy: number = "y" in queryPoint ? Math.abs((queryPoint as IAutoMovieVector3).y) : 0;
    const queryPad: number = weldDistance(Math.max(Math.abs(queryPoint.x), qy, Math.abs(queryPoint.z)));
    const queryBox: IAutoMovieWorldBounds = {
      min: { x: x - queryPad, y: 0, z: z - queryPad },
      max: { x: x + queryPad, y: 0, z: z + queryPad },
    };
    for (const row of layer.near(queryBox)) {
      if (surfaceId !== undefined && surfaceId !== row.support.surfaceId)
        continue;
      if (!row.contains(queryPoint) || row.holes.some((hole) => hole(queryPoint)))
        continue;
      let height: number;
      if (row.rule.kind === "graded") {
        samples ??= new Map();
        let sample = samples.get(row.rule);
        if (!sample)
          samples.set(row.rule, sample = grades.get(row.rule)!.at(x, z));
        height = sample.value;
      } else height = row.ground!.height(x, z);
      // Ground height rule evaluation can overflow to Infinity.
      if (Math.abs(height) === Infinity)
        throw new RangeError("Ground height is not representable");
      // What stands on a patch may state its height with another rounding.
      if (
        below !== undefined &&
        height > below + weldDistance(Math.max(Math.abs(x), Math.abs(height), Math.abs(z)))
      )
        continue;
      if (height > highest) highest = height;
      under.push({ row, height });
    }
    if (!under.length) return null;
    let owners: Row[];
    if (under.length === 1) {
      owners = [under[0]!.row];
    } else {
      // Two frames give one height with different rounding, so the surfaces that share it are level.
      const level: number = weldDistance(Math.max(Math.abs(x), Math.abs(highest), Math.abs(z)));
      const hits: Row[] = [];
      const finished: Row[] = [];
      for (let i: number = 0; i < under.length; ++i) {
        const entry = under[i]!;
        if (highest - entry.height <= level) {
          hits.push(entry.row);
          if (entry.row.finish) finished.push(entry.row);
        }
      }
      owners = finished.length ? finished : hits;
      if (owners.length > 1) {
        const firstSupport = owners[0]!.support;
        const differs = (key: "material" | "acoustic"): boolean => {
          let firstCanon: string | undefined;
          for (let i: number = 1; i < owners.length; ++i) {
            const val = owners[i]!.support[key];
            if (val === firstSupport[key]) continue;
            firstCanon ??= canonicalize(firstSupport[key]);
            if (canonicalize(val) !== firstCanon) return true;
          }
          return false;
        };
        if (differs("material") || differs("acoustic"))
          tell(new EnvironmentFault([], `Ambiguous ground finish of ${owners.map(({ support }) => support.surfaceId).join(", ")}, so the first one is taken`));
      }
    }
    const { support } = owners[0]!;
    const facets: IAutoMovieEnvironmentGround.IFacet[] = [];
    for (const hit of owners) {
      const id: string = hit.support.surfaceId;
      const rule: IAutoMovieHeightRule = hit.rule;
      if (rule.kind === "heightfield") {
        const u: number = (x - rule.originX) / rule.spacingX;
        const v: number = (z - rule.originZ) / rule.spacingZ;
        for (
          let i: number = Math.ceil(u - 1);
          i <= Math.floor(u) && i < rule.columns - 1;
          ++i
        )
          for (
            let j: number = Math.ceil(v - 1);
            j <= Math.floor(v) && j < rule.rows - 1;
            ++j
          ) {
            if (i < 0 || j < 0) continue;
            const a: number = i + j * rule.columns;
            const b: number = a + rule.columns;
            const h = rule.samples;
            facets.push({
              surfaceId: id,
              risePerX: ((1 - (v - j)) * (h[a + 1]! - h[a]!) + (v - j) * (h[b + 1]! - h[b]!)) / rule.spacingX,
              risePerZ: ((1 - (u - i)) * (h[b]! - h[a]!) + (u - i) * (h[b + 1]! - h[a + 1]!)) / rule.spacingZ,
            });
          }
      } else if (rule.kind === "plane" || rule.kind === "constant")
        facets.push({ surfaceId: id, risePerX: rule.kind === "plane" ? rule.slopeX : 0,
          risePerZ: rule.kind === "plane" ? rule.slopeZ : 0 });
      else {
        const slope = samples!.get(rule)!;
        // Graded ground surface slope can overflow to Infinity on vertical faces.
        if (Math.abs(slope.x) === Infinity || Math.abs(slope.z) === Infinity)
          throw new RangeError("Ground has no upward normal");
        for (const side of slope.sides ?? [slope])
          facets.push({ surfaceId: id, risePerX: side.x, risePerZ: side.z });
      }
    }
    const first = facets[0];
    if (!first) throw new RangeError("Point outside the heightfield samples");
    const shared = (key: "risePerX" | "risePerZ"): number | null => {
      if (facets.length === 1) return first[key];
      const baseVal: number = first[key];
      const absBase: number = Math.abs(baseVal);
      for (let i: number = 1; i < facets.length; ++i) {
        const v: number = facets[i]![key];
        if (Math.abs(v - baseVal) > weldDistance(Math.max(Math.abs(v), absBase))) return null;
      }
      return baseVal;
    };
    return {
      spaceId,
      surfaceId: support.surfaceId,
      height: highest,
      material: support.material,
      acoustic: support.acoustic,
      availableStart: support.availableStart,
      facets,
      risePerX: shared("risePerX"),
      risePerZ: shared("risePerZ"),
    };
  };
}
