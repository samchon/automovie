import type { prepareLoftCurves } from "./prepareLoftCurves";

/**
 * Read how fast a sketch is passed at both ends of a piece, over the even rate.
 *
 * The common phase runs along the chords of a sketch by a monotone cubic. An even passage has the
 * rate of one, and any rate lies between zero and three.
 */
export function readLoftPassageRates(
  { own, passage }: Pick<NonNullable<ReturnType<ReturnType<typeof prepareLoftCurves>["prepareRow"]>>, "own" | "passage">,
  phases: readonly number[],
  j: number,
): [leave: number, reach: number] {
  const even: number = (own[j + 1]! - own[j]!) / (phases[j + 1]! - phases[j]!);
  return [passage.at(phases[j]!, true) / even, passage.at(phases[j + 1]!, true) / even];
}
