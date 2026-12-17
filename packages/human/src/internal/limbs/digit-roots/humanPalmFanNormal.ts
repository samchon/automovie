import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
} from "@automovie/interface";

/**
 * Oriented palm normal from the wrist and the two outer knuckles.
 * Preserve the cross product's magnitude for the valley plane reader.
 */
export function humanPalmFanNormal(
  fan: readonly IAutoMovieHumanConicLoft.IFamily[],
  wrist: readonly number[],
): AutoMovieVector3Tuple {
  if (fan.length < 2) throw new Error("palm fan needs two outer rays");
  const first: AutoMovieVector3Tuple = fan[0]!.centres[0]!;
  const last: AutoMovieVector3Tuple = fan.at(-1)!.centres[0]!;
  const a: AutoMovieVector3Tuple = [
    first[0] - wrist[0]!,
    first[1] - wrist[1]!,
    first[2] - wrist[2]!,
  ];
  const b: AutoMovieVector3Tuple = [
    last[0] - wrist[0]!,
    last[1] - wrist[1]!,
    last[2] - wrist[2]!,
  ];
  const normal: AutoMovieVector3Tuple = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const area: number = Math.hypot(...normal);
  if (!Number.isFinite(area) || area === 0)
    throw new Error("wrist and outer knuckles must span a finite palm plane");
  return normal;
}
