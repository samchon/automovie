import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import type { IPreparedPart } from "./IPreparedPart";

interface ICachedEnvelopePart {
  readonly kind: "envelope";
  readonly source: IAutoMovieSceneCollision.IPart["geometry"];
  readonly bounds: IAutoMovieSubjectBox;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly prepared: IPreparedPart | null;
}

interface ICachedShapePart {
  readonly kind: "shape";
  readonly source: IAutoMovieSceneCollision.IPart["geometry"];
  readonly collider: IAutoMoviePreparePhysicalGeometry.ICollider;
  readonly shape: IAutoMoviePreparePhysicalGeometry.ICollider["shape"];
  readonly pose: IAutoMoviePreparePhysicalGeometry.ICollider["pose"];
  readonly px: number;
  readonly py: number;
  readonly pz: number;
  readonly rx: number;
  readonly ry: number;
  readonly rz: number;
  readonly rw: number;
  readonly prepared: IPreparedPart | null;
}

type CachedPreparedPart = ICachedEnvelopePart | ICachedShapePart;

const PREPARED_PART_CACHE: WeakMap<
  IAutoMovieSceneCollision.IPart,
  CachedPreparedPart
> = new WeakMap();

/**
 * Apply the native query's coordinate-scale allowance before culling.
 */
export function preparePart(
  part: IAutoMovieSceneCollision.IPart,
): IPreparedPart | null {
  const source: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
  if (
    source === null ||
    (source.kind === "shape" &&
      source.basis !== "displayed" &&
      source.basis !== "enclosing" &&
      source.basis !== "proxy")
  )
    return null;

  const cached: CachedPreparedPart | undefined = PREPARED_PART_CACHE.get(part);
  if (cached !== undefined && cached.source === source) {
    if (source.kind === "envelope" && cached.kind === "envelope") {
      const b: IAutoMovieSubjectBox = source.bounds;
      if (
        cached.bounds === b &&
        cached.minX === b.min.x &&
        cached.minY === b.min.y &&
        cached.minZ === b.min.z &&
        cached.maxX === b.max.x &&
        cached.maxY === b.max.y &&
        cached.maxZ === b.max.z
      )
        return cached.prepared;
    } else if (source.kind === "shape" && cached.kind === "shape") {
      const c: IAutoMoviePreparePhysicalGeometry.ICollider = source.collider;
      const p: IAutoMoviePreparePhysicalGeometry.ICollider["pose"] = c.pose;
      if (
        cached.collider === c &&
        cached.shape === c.shape &&
        cached.pose === p &&
        cached.px === p.position.x &&
        cached.py === p.position.y &&
        cached.pz === p.position.z &&
        cached.rx === p.rotation.x &&
        cached.ry === p.rotation.y &&
        cached.rz === p.rotation.z &&
        cached.rw === p.rotation.w
      )
        return cached.prepared;
    }
  }

  let bounds: IAutoMovieSubjectBox;
  let shape: IPreparedPart["shape"] = null;
  try {
    if (source.kind === "envelope") bounds = source.bounds;
    else {
      const collider: IAutoMoviePreparePhysicalGeometry.ICollider =
        source.collider;
      bounds = preparePhysicalShapeBounds(collider.shape)(collider.pose);
      shape = { collider, bounds };
    }
  } catch (_error) {
    return null;
  }
  let prepared: IPreparedPart | null = null;
  if (
    bounds.min.x <= bounds.max.x &&
    bounds.min.y <= bounds.max.y &&
    bounds.min.z <= bounds.max.z
  ) {
    // The same coordinate-scale margin used by preparePhysicalGeometry before
    // its single-precision native query. Ambiguity around a limit stays visible.
    const margin: number =
      32 *
      2 ** -23 *
      Math.max(
        1,
        Math.abs(bounds.min.x),
        Math.abs(bounds.min.y),
        Math.abs(bounds.min.z),
        Math.abs(bounds.max.x),
        Math.abs(bounds.max.y),
        Math.abs(bounds.max.z),
      );
    const padded: IAutoMovieSubjectBox = {
      min: {
        x: bounds.min.x - margin,
        y: bounds.min.y - margin,
        z: bounds.min.z - margin,
      },
      max: {
        x: bounds.max.x + margin,
        y: bounds.max.y + margin,
        z: bounds.max.z + margin,
      },
    };
    prepared = { source: part, bounds: padded, shape, margin };
  }

  if (source.kind === "envelope") {
    PREPARED_PART_CACHE.set(part, {
      kind: "envelope",
      source,
      bounds: source.bounds,
      minX: source.bounds.min.x,
      minY: source.bounds.min.y,
      minZ: source.bounds.min.z,
      maxX: source.bounds.max.x,
      maxY: source.bounds.max.y,
      maxZ: source.bounds.max.z,
      prepared,
    });
  } else {
    const c: IAutoMoviePreparePhysicalGeometry.ICollider = source.collider;
    const p: IAutoMoviePreparePhysicalGeometry.ICollider["pose"] = c.pose;
    PREPARED_PART_CACHE.set(part, {
      kind: "shape",
      source,
      collider: c,
      shape: c.shape,
      pose: p,
      px: p.position.x,
      py: p.position.y,
      pz: p.position.z,
      rx: p.rotation.x,
      ry: p.rotation.y,
      rz: p.rotation.z,
      rw: p.rotation.w,
      prepared,
    });
  }
  return prepared;
}
