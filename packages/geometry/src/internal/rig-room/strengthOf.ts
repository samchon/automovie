import type {
  IAutoMovieRigFactor,
  IAutoMovieRigStrength,
} from "@automovie/interface";

/**
 * The greatest moment or force of a coordinate at a value and a speed.
 *
 * The speed counts in the direction of the effort, so whoever works against the motion has a
 * negative one. What is stated for braking bounds it there.
 *
 * @param raises Whether it works toward greater values.
 */
export function strengthOf(
  strength: IAutoMovieRigStrength,
  value: number,
  speed: number,
  raises: boolean,
): number {
  const along: number = raises ? speed : -speed;
  const { most, byValue, bySpeed, braking }: IAutoMovieRigStrength.IDirection = raises
    ? strength.raising
    : strength.lowering;
  const whole: number = most *
    readFactor(byValue, value) *
    readFactor(bySpeed, along);
  return along < 0 && braking !== undefined ? Math.min(whole, braking) : whole;
}

/** Read a table that is straight between its rows and constant beyond them. An absent one is 1. */
function readFactor(
  rows: readonly IAutoMovieRigFactor[] | undefined,
  at: number,
): number {
  if (!rows || rows.length === 0) return 1;
  const next: number = rows.findIndex((row) => row.at > at);
  if (next === 0) return rows[0]!.factor;
  if (next < 0) return rows.at(-1)!.factor;
  const [one, other] = [rows[next - 1]!, rows[next]!];
  const share: number = (at - one.at) / (other.at - one.at);
  return one.factor + (other.factor - one.factor) * share;
}
