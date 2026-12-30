import {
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
 * Share measurements of the same geometry, part transforms and receiver
 * rotation within one space. Any change can cross an exact size limit.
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
        const id = idOf(part.geometry);
        if (!t) return `${id}@0,0,0|0,0,0,1|1,1,1`;
        const { translation, rotation, scale } = t;
        return `${id}@${translation.x},${translation.y},${translation.z}|${canonicalQuaternionKey(rotation)}|${scale.x},${scale.y},${scale.z}`;
      })
      .join(";");
    const cacheKey: string = `${geomKey}#${rotKey}`;
    if (extentCache.has(cacheKey)) return extentCache.get(cacheKey)!;

    const rotFrame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: relativeRotation,
    };
    const compose = rotKey === "0,0,0,1" ? null : AutoMovieGeometryRigidTransform.prepareCompose(rotFrame);
    const measuredParts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[] = compose === null
      ? parts
      : parts.map((part) => {
          const base: IAutoMovieRigidTransform = part.transform
            ? { position: part.transform.translation, rotation: part.transform.rotation }
            : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
          const composed = compose(base);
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
  // The two signs describe one turn. Preserve every other difference.
  const { x, y, z, w } = q;
  return (w || x || y || z) < 0
    ? `${-x},${-y},${-z},${-w}`
    : `${x},${y},${z},${w}`;
}
