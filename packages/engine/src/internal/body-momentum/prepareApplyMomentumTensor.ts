import type { IAutoMovieVector3 } from "@automovie/interface";

export function prepareApplyMomentumTensor(
  tensor: readonly (readonly number[])[],
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  const x: readonly number[] = tensor[0]!;
  const y: readonly number[] = tensor[1]!;
  const z: readonly number[] = tensor[2]!;
  return (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: x[0]! * v.x + x[1]! * v.y + x[2]! * v.z,
    y: y[0]! * v.x + y[1]! * v.y + y[2]! * v.z,
    z: z[0]! * v.x + z[1]! * v.y + z[2]! * v.z,
  });
}
