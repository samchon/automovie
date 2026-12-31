import type {
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { restExtent } from "../model-runtime/restExtent";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";

/**
 * Share measurements of the same geometry, part transforms and receiver
 * rotation within one space. Any change can cross an exact size limit.
 */
export function prepareSlotExtent(): (
  compiled: IAutoMovieGeometryPartCompiled,
  relativeRotation: IAutoMovieQuaternion,
) => IAutoMovieModelProducts.IExtent | null {
  const geomIds: Map<IAutoMovieGeometry, number> = new Map();
  let nextGeomId: number = 1;
  const extentCache: Map<string, IAutoMovieModelProducts.IExtent> = new Map();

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
    const parts: readonly IAutoMovieModelPart[] = compiled.scene.parts;
    if (parts.length === 0) return null;
    const rotKey: string = quaternionKey(relativeRotation);
    const geomKey: string = parts
      .map((part) => {
        const t = part.transform;
        const id = idOf(part.geometry);
        if (!t) return `${id}@0,0,0|0,0,0,1|1,1,1`;
        const { translation, rotation, scale } = t;
        return `${id}@${vectorKey(translation)}|${quaternionKey(rotation)}|${vectorKey(scale)}`;
      })
      .join(";");
    const cacheKey: string = `${geomKey}#${rotKey}`;
    const reused: IAutoMovieModelProducts.IExtent | undefined = extentCache.get(cacheKey);
    if (reused !== undefined) return reused;

    const rotFrame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: relativeRotation,
    };
    const compose = rotKey === "0,0,0,1" ? null : prepareCompose(rotFrame);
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
    const extent: IAutoMovieModelProducts.IExtent = restExtent(measuredParts);
    // The reader returns the same measurement to every matching demand.
    Object.freeze(extent.min);
    Object.freeze(extent.max);
    Object.freeze(extent);
    extentCache.set(cacheKey, extent);
    return extent;
  };
}

function quaternionKey(q: IAutoMovieQuaternion): string {
  // Antipodes describe the same rotation. Break a half-turn tie on the
  // first nonzero axis. A zero component carries no direction.
  const sign: number = (q.w || q.x || q.y || q.z) < 0 ? -1 : 1;
  return `${sign * q.x},${sign * q.y},${sign * q.z},${sign * q.w}`;
}

function vectorKey({ x, y, z }: Pick<IAutoMovieQuaternion, "x" | "y" | "z">): string {
  return `${scalarKey(x)},${scalarKey(y)},${scalarKey(z)}`;
}

function scalarKey(value: number): string {
  return Object.is(value, -0) ? "-0" : String(value);
}
