import type { IAutoMovieEnvironmentCollisionShape as Shape } from "@automovie/interface";

/** Detach the public frame immediately. A bounds query never needs the local hull. */
export function publishShape(shape: Shape): Shape {
  const { geometry, frame, bounds } = shape;
  const pos = frame.position;
  const rot = frame.rotation;
  const min = bounds.min;
  const max = bounds.max;
  const placedFrame = {
    position: { x: pos.x, y: pos.y, z: pos.z },
    rotation: { x: rot.x, y: rot.y, z: rot.z, w: rot.w },
  };
  const placedBounds = {
    min: { x: min.x, y: min.y, z: min.z },
    max: { x: max.x, y: max.y, z: max.z },
  };
  if (geometry.kind === "box") {
    const h = geometry.halfExtents;
    return {
      ...shape,
      frame: placedFrame,
      bounds: placedBounds,
      geometry: { kind: "box", halfExtents: { x: h.x, y: h.y, z: h.z } },
    };
  }
  if (geometry.kind === "sphere" || geometry.kind === "capsule") {
    return {
      ...shape,
      frame: placedFrame,
      bounds: placedBounds,
      geometry: { ...geometry },
    };
  }
  // Clone the point set together with any prepared faces to preserve vertex
  // identity within the sample. Only this sample owns the resulting graph.
  let copy: Shape["geometry"] | undefined;
  return {
    ...shape,
    frame: placedFrame,
    bounds: placedBounds,
    get geometry() {
      copy ??= structuredClone(geometry);
      return copy;
    },
  };
}
