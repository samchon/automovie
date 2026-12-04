import type { AutoMovieVector3Tuple, IAutoMovieHumanShoulderJoint } from "@automovie/interface";

export function of(
  acromion: readonly number[],
  neck: readonly number[],
  scale: number,
  side: 1 | -1 = 1,
): IAutoMovieHumanShoulderJoint.IPlacement {
  if (
    acromion.length !== 3 ||
    neck.length !== 3 ||
    scale <= 0
  )
    throw new Error(
      "Shoulder generic transfer needs three-coordinate points and positive calibration scale",
    );
  const a: AutoMovieVector3Tuple = [
    acromion[0]!,
    acromion[1]!,
    -side * acromion[2]!,
  ];
  const n: AutoMovieVector3Tuple = [neck[0]!, neck[1]!, -side * neck[2]!];
  const dy: number = a[1] - n[1];
  const dz: number = a[2] - n[2];
  const length: number = Math.hypot(dy, dz);
  if (dz >= 0 || length <= 0)
    throw new Error(
      "Shoulder frontal chord must point outward from the internal neck overlap",
    );
  const x: AutoMovieVector3Tuple = [1, 0, 0];
  const y: AutoMovieVector3Tuple = [0, -dz / length, dy / length];
  const z: AutoMovieVector3Tuple = [0, -y[2], y[1]];
  const right: AutoMovieVector3Tuple = a.map(
    (value: number, c: number): number =>
      value + scale * (12 * x[c]! - 49 * y[c]! + 6 * z[c]!),
  ) as AutoMovieVector3Tuple;
  const centre: AutoMovieVector3Tuple = [
    right[0],
    right[1],
    -side * right[2],
  ];
  return { centre, axes: [x, y, z], projection: acromion[1]! - centre[1] };
}
