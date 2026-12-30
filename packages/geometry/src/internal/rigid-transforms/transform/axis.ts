import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The unit direction of one of a frame's axes in its parent's space. */
export function axis(
  frame: Pick<IAutoMovieTransform, "rotation">,
  name: "x" | "y" | "z",
): IAutoMovieVector3 {
  const { x, y, z, w } = frame.rotation;
  switch (name) {
    case "x":
      return { x: 1 - 2 * (y * y + z * z), y: 2 * (w * z + x * y), z: 2 * (x * z - w * y) };
    case "y":
      return { x: 2 * (x * y - w * z), y: 1 - 2 * (x * x + z * z), z: 2 * (w * x + y * z) };
    case "z":
      return { x: 2 * (w * y + x * z), y: 2 * (y * z - w * x), z: 1 - 2 * (x * x + y * y) };
  }
}
