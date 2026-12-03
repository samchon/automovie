import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Each hand starts level, with its fingers pointing across to the other role. */
export function humanMeetingClaspForward(
  normal: IAutoMovieVector3,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const sign: number = side === "right" ? 1 : -1;
  return { x: -sign * normal.z, y: 0, z: sign * normal.x };
}
