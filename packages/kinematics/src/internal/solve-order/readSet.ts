import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IAdditionSides } from "./IAdditionSides";
import type { ISetReadings } from "./ISetReadings";
import { additionSides } from "./additionSides";
import type { prepareOrder } from "./prepareOrder";

/**
 * Tell which bodies need each other while some statements hold together.
 *
 * Bodies in one part, or in a ring of parts, or under one common mass are solved together.
 * An addition lies over what the others decide, so it couples nothing. The bodies that it moves need
 * those that it reads.
 *
 * @param order Orders the statements of this staging.
 * @param open Everything that may move.
 * @param active Numbers of the statements that hold.
 */
export function readSet(
  staging: IAutoMovieResolvedStaging,
  reads: IAutoMovieResolvedReads,
  order: ReturnType<typeof prepareOrder>,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  active: Int32Array,
): ISetReadings {
  const found: readonly Set<number>[] = staging.bodies.map(
    (): Set<number> => new Set<number>(),
  );
  const movers: Map<number, readonly number[]> = new Map<number, readonly number[]>();
  const { parts, carried, given, masses }: IAutoMovieResolvedOrder = order({
    open,
    rows: new Int32Array(),
    active: active.filter(
      (one: number): boolean => staging.statements[one]!.statement.type !== "addition",
    ),
  });
  const solved: readonly (readonly number[])[] = parts.map(
    ({ unknowns }): readonly number[] =>
      unknowns.map(({ body }): number => body),
  );
  parts.forEach(({ statements, after }, part: number): void => {
    read(solved[part]!, solved[part]!);
    for (const before of after) read(solved[part]!, solved[before]!);
    for (const statement of statements)
      move(statement, solved[part]!, bodiesOf(statement));
  });
  for (const { body, statement } of carried)
    move(statement, [body], bodiesOf(statement));
  for (const statement of active) {
    const sides: IAdditionSides | null = additionSides(staging, statement);
    if (sides !== null) move(statement, sides.changed, sides.read);
  }
  for (const statement of given) {
    const targets: readonly number[] = reads.statements[statement]!.ends.filter((
      { target },
    ): boolean => target).map(
      ({ body }): number => body,
    );
    move(
      statement,
      bodiesOf(statement).filter(
        (body: number): boolean => targets.includes(body) === false,
      ),
      targets,
    );
  }
  for (const bodies of masses) read(Array.from(bodies), Array.from(bodies));
  return {
    reads: found,
    labels: Dependency.couple(
      found.map((others): readonly number[] => Array.from(others)),
    ),
    movers,
  };

  function bodiesOf(statement: number): readonly number[] {
    return reads.statements[statement]!.unknowns.map(
      ({ body }): number => body,
    );
  }

  function move(
    statement: number,
    bodies: readonly number[],
    others: readonly number[],
  ): void {
    movers.set(statement, bodies);
    read(bodies, others);
  }

  function read(bodies: readonly number[], others: readonly number[]): void {
    for (const body of bodies)
      for (const other of others) if (other !== body) found[body]!.add(other);
  }
}
