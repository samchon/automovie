import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { pushedBodies } from "../least-work/pushedBodies";
import { additionSides } from "../solve-order/additionSides";

/**
 * List the bodies whose movement a statement states, moves or pushes, each once and rising.
 *
 * What it only reads is not among them: the target of a goal, what the law of an addition
 * follows, and everything that a condition or an event asks about.
 */
export function listChanged(
  staging: IAutoMovieResolvedStaging,
  statement: number,
  { ends, may, unknowns }: Pick<IAutoMovieResolvedReads.IStatement, "ends" | "may" | "unknowns">,
): Int32Array {
  return Int32Array.from(new Set<number>(list())).sort(
    (a: number, b: number): number => a - b,
  );

  function list(): readonly number[] {
    const one: IAutoMovieResolvedStatement = staging.statements[statement]!;
    switch (one.statement.type) {
      case "condition":
      case "instant":
        return [];
      case "influence":
        return pushedBodies(one);
      case "addition":
        return additionSides(staging, statement)!.changed;
      case "cut":
      case "manner":
      case "release":
      case "replace":
      case "shape":
        return Array.from(one.bodies);
      case "base":
      case "coupling":
      case "goal":
      case "keys":
      case "lock":
      case "meeting":
      case "path":
      case "relation":
        if (may.length > 0) return may.map(({ body }): number => body);
        return unknowns.map(({ body }): number => body)
          .filter((body: number): boolean => ends.some((end): boolean => end.target && end.body === body) === false);
    }
  }
}
