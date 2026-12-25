import type { IBaseRead } from "../frame-moving/IBaseRead";

/** The same part of the errors of speeds that `fineTolerance` leaves to a curve of the error of a place. */
export function fineSpeeds(
  { linear, angular }: IBaseRead.ISpeeds,
): IBaseRead.ISpeeds {
  return {
    ...(linear === undefined ? {} : { linear: linear / 16 }),
    ...(angular === undefined ? {} : { angular: angular / 16 }),
  };
}
