import type {
  IAutoMovieResolvedPart,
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
 * follows, and everything that a condition or an event asks about. Neither is a fixed body on
 * which it only holds another one, because that leads and stays where it is.
 *
 * @param loose Numbers of the bodies whose loose parts it reads. These move also on a fixed body.
 */
export function listChanged(
  staging: IAutoMovieResolvedStaging,
  statement: number,
  { ends, may, unknowns }: Pick<IAutoMovieResolvedReads.IStatement, "ends" | "may" | "unknowns">,
  loose: ReadonlySet<number>,
): Int32Array {
  return Int32Array.from(new Set<number>(list())).sort(
    (a: number, b: number): number => a - b,
  );

  function list(): readonly number[] {
    const one: IAutoMovieResolvedStatement = staging.statements[statement]!;
    switch (one.statement.type) {
      case "condition":
      case "instant":
      case "set":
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
        return led(one, may.length > 0 ? may : unknowns.filter(
          ({ body }): boolean => ends.some((end): boolean => end.target && end.body === body) === false,
        )).map(({ body }): number => body);
    }
  }

  /** Without those that stay, unless it says itself who leads or nothing else is there to give way. */
  function led(
    { statement: { type }, statement: own }: IAutoMovieResolvedStatement,
    all: readonly IAutoMovieResolvedPart.IUnknown[],
  ): readonly IAutoMovieResolvedPart.IUnknown[] {
    if (
      (type !== "relation" &&
      type !== "meeting") ||
      ("lead" in own &&
      own.lead !== undefined)
    )
      return all;
    const moving: readonly IAutoMovieResolvedPart.IUnknown[] = all.filter((
      { body, coordinates },
    ): boolean => {
      const { fixed, rig } = staging.bodies[body]!;
      return !fixed || loose.has(body) || coordinates.some((
        number: number,
      ): boolean => {
        const { least, most } = rig.coordinates[number]!;
        return least !== most;
      });
    });
    return moving.length > 0 ? moving : all;
  }
}
