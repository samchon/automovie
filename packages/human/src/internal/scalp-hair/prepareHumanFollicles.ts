import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpHair,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

import { HUMAN_HAIR_SOURCE_HEIGHT } from "./HUMAN_HAIR_SOURCE_HEIGHT";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import { followHumanHairline } from "./followHumanHairline";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairline } from "./prepareHumanHairline";

/** Keep one planting per immutable rest head across edits to the cut. */
export function prepareHumanFollicles(
  skin: IHumanHairlineSkin,
  centre: AutoMovieVector3Tuple,
  height: number,
): IHumanHairPreparedSurface["plant"] {
  let last: {
    readonly line: IAutoMovieHumanScalpHair["hairline"];
    readonly raised: number;
    readonly density: number;
    readonly seed: number;
    readonly roots: IHumanHairRoots;
  } | undefined;
  return (line, raised, density, seed): IHumanHairRoots => {
    if (last !== undefined && Object.is(seed, last.seed) &&
        Object.is(density, last.density) && Object.is(raised, last.raised) &&
        sameLine(last.line, line))
      return last.roots;
    const snapshot: typeof line = typeof line === "string" ? line :
      line.map(({ bearing, elevation }): IAutoMovieHumanScalpPoint => ({ bearing, elevation }));
    const distance: (point: AutoMovieVector3Tuple) => number = typeof snapshot === "string"
      ? prepareHumanHairline(skin, snapshot, centre[1], raised)
      : followHumanHairline(snapshot, centre, raised);
    const roots: IHumanHairRoots = plantHumanHairRoots(
      skin,
      (point: AutoMovieVector3Tuple): number => distance(point) + waver(point, centre, height),
      density,
      seed,
    );
    last = { line: snapshot, raised, density, seed, roots };
    return roots;
  };
}

function sameLine(
  previous: IAutoMovieHumanScalpHair["hairline"],
  line: IAutoMovieHumanScalpHair["hairline"],
): boolean {
  if (typeof previous === "string" || typeof line === "string") return previous === line;
  return previous.length === line.length && previous.every(
    ({ bearing, elevation }, i: number): boolean =>
      Object.is(bearing, line[i]!.bearing) && Object.is(elevation, line[i]!.elevation),
  );
}

/**
 * Organic multi-frequency waver of the hairline, metres, scaled proportionally to head height:
 * macro (~2.4 mm) and mid (~1.2 mm) undulations plus fine (~0.9 mm) follicle-cluster irregularity
 * so the frontal edge never reads as a ruler-straight line.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the waver of its
 *   hairline, extended with head-scaled multi-frequency micro-irregularity
 */
function waver(
  point: AutoMovieVector3Tuple,
  centre: AutoMovieVector3Tuple,
  height: number,
): number {
  const scale: number = height / HUMAN_HAIR_SOURCE_HEIGHT;
  const invScale: number = 1000 / scale;
  const x: number = (point[2] - centre[2]) * invScale;
  const y: number = (point[1] - centre[1]) * invScale;
  const z: number = (point[0] - centre[0]) * invScale;
  const anterior: number = 0.35 +
    0.65 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.02 * scale, 0.03 * scale, point[0] - centre[0]);
  return scale * anterior * (
    0.0024 * AutoMovieGeometryMath.sin(0.11 * x + 0.08 * z) +
    0.0012 * AutoMovieGeometryMath.sin(0.31 * x - 0.27 * y + 0.19 * z) +
    0.0009 * AutoMovieGeometryMath.sin(0.73 * x + 0.59 * y - 0.52 * z)
  );
}
