import type { IAutoMovieEnvironmentCollisionShape as Shape } from "@automovie/interface";

/** Detach the public frame immediately. A bounds query never needs the local hull. */
export function publishShape(shape: Shape): Shape {
  const { geometry, frame, bounds } = shape;
  const placed = {
    ...shape,
    frame: { position: { ...frame.position }, rotation: { ...frame.rotation } },
    bounds: { min: { ...bounds.min }, max: { ...bounds.max } },
  };
  if (geometry.kind === "box")
    return { ...placed, geometry: { ...geometry, halfExtents: { ...geometry.halfExtents } } };
  if (geometry.kind === "sphere" || geometry.kind === "capsule")
    return { ...placed, geometry: { ...geometry } };
  // Clone the point set together with any prepared faces to preserve vertex
  // identity within the sample. Only this sample owns the resulting graph.
  let copy: Shape["geometry"] | undefined;
  return {
    ...placed,
    get geometry() {
      copy ??= structuredClone(geometry);
      return copy;
    },
  };
}
