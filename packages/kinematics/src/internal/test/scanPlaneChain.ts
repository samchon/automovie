/** Radians between two tried values of the first turn. */
const STEP: number = Math.PI / 3600;

/** Radians over which the bend of the cost is read. */
const BEND: number = 1e-3;

/** Half of the range of every hinge, radians. */
const RANGE: number = (170 * Math.PI) / 180;

/**
 * Find by trial the turns of a plane chain of three hinges that bring its tip to a place with
 * the least departure from a base.
 *
 * A place leaves one turn free. So the first turn is tried in steps of 0.05 degrees over its
 * whole range, the other two follow in closed form on both sides, and the best one is refined.
 * The first link points along the first axis at 0, and turns go from the first axis to the
 * second one.
 *
 * @returns The turns in degrees and how firm they are: the bend of the cost along the free
 *   turn over the one that it would have if the turns were straight lines of it.
 */
export function scanPlaneChain({ lengths: [a, b, c], base, costs, place: [y, z] }: scanPlaneChain.IProps): scanPlaneChain.IFound {
  const start: readonly number[] = base.map((value) => (value * Math.PI) / 180);
  const wrap = (angle: number): number => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));
  const turns = (first: number, side: number): readonly number[] | null => {
    const [dy, dz] = [y - a * Math.cos(first), z - a * Math.sin(first)];
    const cosine: number = (dy * dy + dz * dz - b * b - c * c) / (2 * b * c);
    if (Math.abs(cosine) > 1) return null;
    const last: number = side * Math.acos(cosine);
    const second: number = wrap(Math.atan2(dz, dy) - Math.atan2(c * Math.sin(last), b + c * Math.cos(last)) - first);
    return [first, second, last].every((turn) => Math.abs(turn) <= RANGE) ? [first, second, last] : null;
  };
  const costOf = (first: number, side: number): number =>
    turns(first, side)?.reduce((sum, turn, index) => sum + costs[index]! * (turn - start[index]!) ** 2, 0) ?? Infinity;

  let [best, elbow, least]: [number, number, number] = [0, 1, Infinity];
  for (const side of [1, -1])
    for (let first: number = -RANGE; first <= RANGE; first += STEP) {
      const cost: number = costOf(first, side);
      if (cost < least) [best, elbow, least] = [first, side, cost];
    }
  let [low, high]: [number, number] = [best - STEP, best + STEP];
  for (let round: number = 0; round < 80; ++round) {
    const [one, other] = [low + (high - low) / 3, high - (high - low) / 3];
    if (costOf(one, elbow) <= costOf(other, elbow)) high = other;
    else low = one;
  }
  const first: number = (low + high) / 2;
  const [behind, here, ahead] = [first - BEND, first, first + BEND].map((one) => turns(one, elbow));
  if (!here) throw new Error("No turn of the chain brings its tip to the place.");
  const bend: number = (costOf(first - BEND, elbow) - 2 * costOf(first, elbow) + costOf(first + BEND, elbow)) / BEND ** 2;
  const plain: number = behind && ahead ? here.reduce((sum, _, index) => sum + 2 * costs[index]! * ((ahead[index]! - behind[index]!) / (2 * BEND)) ** 2, 0) : NaN;
  return { values: here.map((turn) => (turn * 180) / Math.PI), firm: bend / plain, cost: costOf(first, elbow) };
}
export namespace scanPlaneChain {
  /** One question. */
  export interface IProps {
    /** Metres of the three links. */
    readonly lengths: readonly [first: number, second: number, third: number];

    /** The turns from which the departure counts, degrees. */
    readonly base: readonly number[];

    /** Cost of the squared radian of each turn. */
    readonly costs: readonly number[];

    /** Where the tip shall be, metres along both axes. */
    readonly place: readonly [first: number, second: number];
  }

  /** The answer. */
  export interface IFound {
    /** The three turns, degrees. */
    readonly values: readonly number[];

    /** 1 where the base serves already, 0 where this answer ceases to exist. */
    readonly firm: number;

    /** What the departure costs. */
    readonly cost: number;
  }
}
