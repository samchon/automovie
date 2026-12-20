import type {
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
} from "@automovie/interface";

export function swivelReadingRig(
  range: IAutoMovieAngleRange,
  frame: IAutoMovieAxisFrame | undefined,
): [number, number] {
  const sign: number = frame?.sign ?? 1;
  const neutral: number = frame?.neutral ?? 0;
  const ends: number[] = [
    (range.min - neutral) * sign,
    (range.max - neutral) * sign,
  ];
  return [Math.min(...ends), Math.max(...ends)];
}
