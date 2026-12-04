import type { AutoMovieVector3Tuple, IAutoMovieHumanArmBones } from "@automovie/interface";

import { RADIALE } from "./RADIALE";
import { STYLION_WRIST } from "./STYLION_WRIST";

export function place(
  shoulder: AutoMovieVector3Tuple,
  upper: AutoMovieVector3Tuple,
  lower: AutoMovieVector3Tuple,
  acromionRadiale: number,
  radialeStylion: number,
  acromionProjection: number,
): IAutoMovieHumanArmBones.IBones {
  if (acromionRadiale <= 0 || radialeStylion <= 0)
    throw new Error(
      "An arm needs positive acromion-radiale and radiale-stylion lengths",
    );
  const humerus: number =
    acromionRadiale - acromionProjection - RADIALE * acromionRadiale;
  if (humerus <= 0)
    throw new Error(
      "The actual GH projection leaves no positive humerus in the public AR caliper",
    );
  const elbow: AutoMovieVector3Tuple = plus(shoulder, scale(upper, humerus));
  const radiale: AutoMovieVector3Tuple = plus(
    elbow,
    scale(lower, RADIALE * acromionRadiale),
  );
  const stylion: AutoMovieVector3Tuple = plus(
    radiale,
    scale(lower, radialeStylion),
  );
  const wrist: AutoMovieVector3Tuple = plus(
    stylion,
    scale(lower, STYLION_WRIST),
  );
  return {
    shoulder,
    elbow,
    radiale,
    stylion,
    wrist,
    upper,
    lower,
    humerus,
    forearm: RADIALE * acromionRadiale + radialeStylion + STYLION_WRIST,
    acromionRadiale,
    acromionProjection,
  };
}

function plus(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(a: AutoMovieVector3Tuple, s: number): AutoMovieVector3Tuple {
  return [a[0] * s, a[1] * s, a[2] * s];
}
