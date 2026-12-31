import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * Keep the position proofs and replace only answers to the same speeds.
 *
 * The later solve sees one side of the contact. A statement already in
 * the original order can take its speed answer there when both solves
 * agree on whether the answer is proven.
 */
export function withContactRates(
  target: ISolvedKnot,
  rated: ISolvedKnot,
): ISolvedKnot {
  const knot: ISolvedKnot = {
    ...target,
    pose: rated.pose,
    ...(rated.yields && { yields: rated.yields }),
  };
  const isSpeed = ({ outcome }: AutoMovieKinematicsPoseSolve.IAnswer): boolean =>
    "remains" in outcome &&
      (outcome.remains.unit === "m/s" ||
      outcome.remains.unit === "deg/s");
  if (!rated.parts.some(({ answers }) => answers.some(isSpeed))) return knot;

  const owners: Map<number, number> = new Map();
  for (const [index, part] of target.asked.entries())
    for (const number of part.statements) owners.set(number, index);
  const byPart: Map<number, AutoMovieKinematicsPoseSolve.IAnswer[]> = new Map();
  let separate: boolean = false;
  for (const { answers, stopped } of rated.parts)
    for (const answer of answers) {
      if (!isSpeed(answer)) continue;
      const owner: number | undefined = owners.get(answer.statement);
      if (owner === undefined || target.parts[owner]!.stopped !== stopped) {
        separate = true;
        break;
      }
      const group: AutoMovieKinematicsPoseSolve.IAnswer[] = byPart.get(owner) ?? [];
      group.push(answer);
      byPart.set(owner, group);
    }
  const sameWish = (old: AutoMovieKinematicsPoseSolve.IAnswer, speed: AutoMovieKinematicsPoseSolve.IAnswer): boolean =>
    old.statement === speed.statement && old.part === speed.part;
  if (!separate) {
    const parts: AutoMovieKinematicsPoseSolve.ISolved[] = target.parts.slice();
    for (const [owner, added] of byPart) {
      const part: AutoMovieKinematicsPoseSolve.ISolved = parts[owner]!;
      const answers: AutoMovieKinematicsPoseSolve.IAnswer[] = part.answers.slice();
      for (const speed of added) {
        const index: number = answers.findIndex(
          (old) => isSpeed(old) && sameWish(old, speed),
        );
        if (index === -1) answers.push(speed);
        else answers[index] = speed;
      }
      parts[owner] = { ...part, answers };
    }
    return { ...knot, parts };
  }

  // A new statement or a different stop needs its own dependency order.
  const rates: AutoMovieKinematicsPoseSolve.ISolved[] = rated.parts.map((part) => ({
    ...part,
    answers: part.answers.filter(isSpeed),
  }));
  const prior: AutoMovieKinematicsPoseSolve.ISolved[] = target.parts.map((part) => ({
    ...part,
    answers: part.answers.filter((old) => !isSpeed(old) || !rates.some((
      { answers },
    ) =>
      answers.some((one) => sameWish(old, one)))),
  }));
  return {
    ...knot,
    asked: [...target.asked, ...rated.asked.map((part) => ({
      ...part,
      after: part.after.map((index) => target.asked.length + index),
    }))],
    parts: [...prior, ...rates],
  };
}
