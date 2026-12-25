import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ResolvedAtom } from "../staging-reading/ResolvedAtom";
import { listAtoms } from "../staging-reading/listAtoms";
import type { IAdditionSides } from "./IAdditionSides";
import { frameBodies } from "./frameBodies";

/**
 * Tell which bodies an addition changes and which it reads, or `null` for another statement.
 *
 * It changes what stands in `on`. It reads what its law trails, what scales it, and the axes
 * in which a frame of `on` is moved. A target with a delay below 0 is ahead of the law, so
 * the bodies that are read have to be finished further than the addition lasts.
 */
export function additionSides(
  { statements }: IAutoMovieResolvedStaging,
  number: number,
): IAdditionSides | null {
  const { statement } = statements[number]!;
  if (statement.type !== "addition") return null;
  const atoms: readonly ResolvedAtom[] = listAtoms(statements[number]!);
  const isChanged = ({ path }: ResolvedAtom): boolean => path[0] === "on" &&
    path[2] !== "in";
  const isRead = (atom: ResolvedAtom): boolean => atom.path[0] === "law" ||
    atom.path[0] === "follows" ||
    (atom.path[0] === "on" &&
    isChanged(atom) === false);
  return {
    changed: rising(atoms.filter(isChanged).flatMap(bodiesOf)),
    read: rising(atoms.filter(isRead).flatMap(bodiesOf)),
    ahead: Math.max(0, ...statement.on.map(({ delay = 0 }): number => -delay)),
  };

  function bodiesOf(atom: ResolvedAtom): readonly number[] {
    switch (atom.type) {
      case "frame":
        return frameBodies(atom.frame);
      case "coordinate":
        return [atom.use.body];
      case "set":
        return atom.set.parts.map(({ body }): number => body);
      case "body":
        return [atom.body];
      case "statement":
        return statements[atom.statement]!.frames.flatMap(frameBodies);
      case "moment":
        return [];
    }
  }
}

function rising(bodies: readonly number[]): readonly number[] {
  return Array.from(new Set<number>(bodies)).sort(
    (a: number, b: number): number => a - b,
  );
}
