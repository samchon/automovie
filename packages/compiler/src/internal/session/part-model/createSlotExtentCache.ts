import {
  AutoMovieGeometryMath,
  AutoMovieGeometryModel,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Create a per-space extent measurement cache keyed by `(resolved geometry identity,
 * canonical relative rotation to slot axes)` so equal geometry at equal orientation measures
 * once across any number of slots while distinct turns measure separately.
 */
export function createSlotExtentCache(): (
  compiled: IAutoMovieGeometryPartCompiled,
  relativeRotation: IAutoMovieQuaternion,
) => IAutoMovieModelProducts.IExtent | null {
  const geomIds: WeakMap<IAutoMovieGeometry, number> = new WeakMap();
  let nextGeomId: number = 1;
  const extentCache: Map<string, IAutoMovieModelProducts.IExtent | null> = new Map();

  const idOf = (geom: IAutoMovieGeometry): number => {
    let id: number | undefined = geomIds.get(geom);
    if (id === undefined) {
      id = nextGeomId++;
      geomIds.set(geom, id);
    }
    return id;
  };

  return (
    compiled: IAutoMovieGeometryPartCompiled,
    relativeRotation: IAutoMovieQuaternion,
  ): IAutoMovieModelProducts.IExtent | null => {
    const parts = compiled.scene.parts;
    if (parts.length === 0) return null;
    const rotKey: string = canonicalQuaternionKey(relativeRotation);
    const geomKey: string = parts
      .map((part) => {
        const t = part.transform;
        const pos = t
          ? `${roundKey(t.translation.x)},${roundKey(t.translation.y)},${roundKey(t.translation.z)}`
          : "0,0,0";
        const rot = t ? canonicalQuaternionKey(t.rotation) : "0,0,0,1";
        return `${idOf(part.geometry)}@${pos}|${rot}`;
      })
      .join(";");
    const cacheKey: string = `${geomKey}#${rotKey}`;
    if (extentCache.has(cacheKey)) return extentCache.get(cacheKey)!;

    const rotFrame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: relativeRotation,
    };
    const isIdentity: boolean =
      Math.abs(relativeRotation.x) <= 1e-12 &&
      Math.abs(relativeRotation.y) <= 1e-12 &&
      Math.abs(relativeRotation.z) <= 1e-12 &&
      Math.abs(Math.abs(relativeRotation.w) - 1) <= 1e-12;
    const measuredParts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[] = isIdentity
      ? parts
      : parts.map((part) => {
          const base: IAutoMovieRigidTransform = part.transform
            ? { position: part.transform.translation, rotation: part.transform.rotation }
            : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
          const composed = AutoMovieGeometryRigidTransform.prepareCompose(rotFrame)(base);
          return {
            geometry: part.geometry,
            transform: {
              translation: composed.position,
              rotation: composed.rotation,
              scale: part.transform?.scale ?? { x: 1, y: 1, z: 1 },
            },
          };
        });
    const extent: IAutoMovieModelProducts.IExtent = AutoMovieGeometryModel.restExtent(measuredParts);
    extentCache.set(cacheKey, extent);
    return extent;
  };
}

function canonicalQuaternionKey(q: IAutoMovieQuaternion): string {
  const len: number =
    AutoMovieGeometryMath.hypot(
      AutoMovieGeometryMath.hypot(q.x, q.y),
      AutoMovieGeometryMath.hypot(q.z, q.w),
    ) || 1;
  let x: number = q.x / len;
  let y: number = q.y / len;
  let z: number = q.z / len;
  let w: number = q.w / len;
  // Canonicalize hemisphere (`q` and `-q` represent the same rotation).
  const firstNonZero: number =
    Math.abs(w) > 1e-12 ? w : Math.abs(x) > 1e-12 ? x : Math.abs(y) > 1e-12 ? y : z;
  if (firstNonZero < 0) {
    x = -x;
    y = -y;
    z = -z;
    w = -w;
  }
  return `${roundKey(x)},${roundKey(y)},${roundKey(z)},${roundKey(w)}`;
}

function roundKey(n: number): number {
  const r: number = Math.round(n * 1e9) / 1e9;
  return Object.is(r, -0) ? 0 : r;
}
