import type {
  IAutoMoviePhysicalShape,
  IAutoMovieEnvironmentCollisionShape as Shape,
} from "@automovie/interface";

/** Shape coordinates are already expressed relative to the supplied frame. */
export function readPhysicalShape(
  shape: Shape,
): IAutoMoviePhysicalShape | null {
  const { geometry } = shape;
  if (geometry.kind === "ground") return null;
  const solid = geometry.kind === "hull"
    ? { ...geometry, points: [...geometry.points] }
    : geometry;
  return {
    ...solid,
    id: shape.id,
    material: "",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
