import type { IAutoMovieStagingAnswer } from "@automovie/interface";

import type { HeldCones } from "./HeldCones";
import type { IHeldModel } from "./IHeldModel";

/**
 * List what a joint movement leaves out of the balance of one group.
 *
 * @param rests Whether the group was asked to be able to stop behind its end.
 */
export function listHeldUntested(
  { groups }: IHeldModel,
  number: number,
  cones: HeldCones,
  rests: boolean,
): readonly IAutoMovieStagingAnswer[] {
  const { level: { phases, end, repeats }, pieces }: IHeldModel.IGroup = groups[number]!;
  const answers: IAutoMovieStagingAnswer[] = [];
  for (
    const [index, { source: { interval, phase, inner }, bears }] of
    phases.entries()
  ) {
    if (!bears) continue;
    const add = (part: string, missing: string): void => {
      answers.push({
        interval,
        part,
        outcome: { type: "untested", missing },
        worst: null,
      });
    };
    if (!inner)
      add("inner", `The angular momentum of the parts against each other in phase ${phase}. It counts as 0.`);
    const own = pieces.flatMap(
      (piece, order) => (piece.phase === index && !piece.rest
        ? [{ piece, order }]
        : []),
    );
    if (own.some(({ order }) => cones(number, order, null, 0, false).loose))
      add("twist", `What turns the bodies of phase ${phase} about the upright line. Nothing that bears them can give a moment about it.`);
    if (own.some(({ piece }) => piece.moving))
      add("contacts", `The balance of phase ${phase} at every second. What bears moves or turns, so it was read at the ends of each piece and at three seconds between.`);
  }
  if (!end && !repeats && !rests) {
    const { source: { interval, phase }, bears } = phases[phases.length - 1]!;
    if (bears)
      answers.push({ interval: { start: interval.end, end: interval.end }, part: "rest", outcome: { type: "untested", missing: `Whether the mass can come to rest after phase ${phase}. What bears it cannot stop a swing about a point or a line.` }, worst: null });
  }
  return answers;
}
