import type { IAutoMovieRigFreedom } from "@automovie/interface";

/** The same turn as an angle, degrees, that lies in the range where one does, else nearest to the rest. */
export function nearTurn(
  { range, rest }: Pick<IAutoMovieRigFreedom, "range" | "rest">,
  degrees: number,
): number {
  const angle: number = degrees - 360 * Math.round((degrees - rest) / 360);
  if (!range || (angle >= range.least && angle <= range.most)) return angle;
  return (
    [angle - 360, angle + 360].find((one) => one >= range.least && one <= range.most) ?? angle
  );
}
