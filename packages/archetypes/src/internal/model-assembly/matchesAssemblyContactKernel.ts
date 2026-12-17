import type { IAutoMovieGeometry } from "@automovie/interface";

/** Verify every captured primitive dimension or require the same mesh. */
export function matchesAssemblyContactKernel(
  a: IAutoMovieGeometry,
  b: IAutoMovieGeometry,
): boolean {
  if (a.type !== "primitive" || b.type !== "primitive") return a === b;
  const { shape: x } = a;
  const { shape: y } = b;
  if (x.type !== y.type) return false;
  switch (x.type) {
    case "box":
      return y.type === "box" &&
        x.width === y.width &&
        x.height === y.height &&
        x.depth === y.depth;
    case "sphere":
      return y.type === "sphere" && x.radius === y.radius;
    case "capsule":
    case "cylinder":
    case "cone":
      return "radius" in y &&
        "height" in y &&
        x.radius === y.radius &&
        x.height === y.height;
    case "plane":
      return false;
  }
}
