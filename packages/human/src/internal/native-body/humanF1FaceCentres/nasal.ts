import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sub } from "./sub";
import { dot } from "./dot";
import { cross } from "./cross";
import { unit } from "./unit";

export function nasal(nasion: AutoMovieVector3Tuple, subnasale: AutoMovieVector3Tuple, alarBase: AutoMovieVector3Tuple): (p: AutoMovieVector3Tuple) => number {
  const axis: AutoMovieVector3Tuple = unit(sub(nasion, subnasale));
  const length: number = dot(sub(nasion, subnasale), axis);
  const raw: AutoMovieVector3Tuple = unit(cross(axis, [0, 0, 1]));

  // The plane's normal faces subnasale, which stands ahead of the alar bases.
  const front: AutoMovieVector3Tuple = dot(sub(subnasale, alarBase), raw) > 0
    ? raw
    : [-raw[0], -raw[1], -raw[2]];
  return (p: AutoMovieVector3Tuple): number => {
    const t: number = dot(sub(p, subnasale), axis);
    return Math.max(-dot(sub(p, alarBase), front), t - length, -t);
  };
}
