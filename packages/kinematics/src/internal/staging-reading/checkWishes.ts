import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingApproach,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { PlainStatement } from "./PlainStatement";
import { approachKeys } from "./approachKeys";
import { listAtoms } from "./listAtoms";
import { numberUnknowns } from "./numberUnknowns";
import { prepareSolidOwners } from "./prepareSolidOwners";
import { prepareWays } from "./prepareWays";
import { prepareWishes } from "./prepareWishes";
import { readStatementUnknowns } from "./readStatementUnknowns";

/** The directions of a place, without those of an attitude. */
const PLACES = ["x", "y", "z"] as const;

/** The directions of an attitude. */
const TURNS = ["turnX", "turnY", "turnZ"] as const;

/**
 * Test the wishes for one moment against each other, once the staging is known.
 *
 * - The approach of the strongest wish that states one counts for a coordinate. Two of one
 *   rank that state unlike ones contradict each other.
 * - A direction that is not stated is wanted at 0. So a wish that states an attitude alone
 *   wants a place too. While a stronger one wants another place of the same body, that is
 *   probably no intention, and a warning tells it.
 */
export function checkWishes(
  { report, entries }: IReading,
  staging: IAutoMovieResolvedStaging,
): void {
  const segments: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] = entries.filter((
    { number },
  ): boolean => number >= 0).map(
    (entry): AutoMovieGeometryRigReadingOperations.ReadingPath => entry.segments,
  );
  const together: Map<number, number[]> = new Map<number, number[]>();
  staging.statements.forEach(({ from, rank }, statement: number): void => {
    if (rank === null) return;
    const list = together.get(from);
    if (list === undefined) together.set(from, [statement]);
    else list.push(statement);
  });
  /** What a wish lets move. Only two that state an approach for one moment are asked. */
  let read: ((wish: number) => IAutoMovieResolvedReads.IStatement) | undefined;
  for (const all of together.values()) {
    const wishes: readonly number[] = all.sort(
      (a: number, b: number): number => staging.statements[a]!.rank! - staging.statements[b]!.rank! || a - b,
    );
    compareApproaches(wishes);
    const first = new Map<number, number>();
    for (const wish of wishes) {
      const { statement, frames } = staging.statements[wish]!;
      if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
      const body = bodyOf(frames[1]!);
      if (body < 0) continue;
      const stronger = first.get(body);
      if (stronger !== undefined) findUnopened(wish, body, stronger);
      else {
        const { hold } = statement.aim;
        if (PLACES.some((name) => hold?.[name]?.type !== "open"))
          first.set(body, wish);
      }
    }
  }

  function compareApproaches(wishes: readonly number[]): void {
    const stated: readonly number[] = wishes.filter(
      (wish: number): boolean => approachOf(staging.statements[wish]!.statement) !== undefined,
    );
    if (stated.length < 2) return;
    if (read === undefined) {
      const roots: Int32Array = numberUnknowns(staging);
      const ways: ReturnType<typeof prepareWays> = prepareWays(
        staging,
        roots,
        [],
      );
      const wished = prepareWishes(staging);
      const ownersOf = prepareSolidOwners();
      read =
        (wish) => readStatementUnknowns(staging, roots, ways, wish, wished, ownersOf);
    }
    /** The first wish that states an approach for each coordinate, and what it states. */
    const first: Map<string, { readonly wish: number; readonly key: string }> = new Map<string, { readonly wish: number; readonly key: string }>();
    const told: Set<string> = new Set<string>();
    for (const wish of stated) {
      const resolved: IAutoMovieResolvedStatement = staging.statements[wish]!;
      const field: AutoMovieGeometryRigReadingOperations.ReadingPath = resolved.statement.type === "goal"
        ? ["approach"]
        : ["begin", "approach"];
      const keyOf: (body: number, coordinate: number) => string = approachKeys(
        approachOf(resolved.statement)!,
        field,
        listAtoms(resolved),
      );
      const { may }: IAutoMovieResolvedReads.IStatement = read(wish);
      for (const { body, coordinates } of may) for (
        const coordinate of
        coordinates
      ) {
        const name: string = `${body} ${coordinate}`;
        const key: string = keyOf(body, coordinate);
        const stronger: { readonly wish: number; readonly key: string } | undefined = first.get(
          name,
        );
        if (stronger === undefined) first.set(name, { wish, key });
        else if (
          stronger.key !== key &&
          staging.statements[stronger.wish]!.rank === resolved.rank &&
          told.has(`${stronger.wish} ${wish}`) === false
        ) {
          told.add(`${stronger.wish} ${wish}`);
          const { id, rig }: IAutoMovieResolvedStaging["bodies"][number] = staging.bodies[body]!;
          const { link, of } = rig.coordinates[coordinate]!;
          const part: string = link < 0 ? of : rig.links[link]!.id;
          AutoMovieGeometryRigReadingOperations.addFinding(report, {
            told: true,
            kind: "conflict",
            segments: [...segments[wish]!, ...field],
            value: resolved.rank,
            expected: "The same approach, or another rank",
            reason: `"${nameOf(stronger.wish)}" and "${nameOf(wish)}" have the rank ${resolved.rank} and state unlike approaches for one moment, and both move "${part}" of "${id}". That of the first counts.`,
            fix: "State one approach for both, or let one of them be stronger.",
          });
        }
      }
    }
  }

  function findUnopened(wish: number, body: number, other: number): void {
    const { statement } = staging.statements[wish]!;
    if (statement.type !== "goal" || statement.aim.type !== "frame") return;
    const { hold } = statement.aim;
    if (
      hold === undefined ||
      PLACES.some((name): boolean => hold[name] !== undefined)
    )
      return;
    if (TURNS.every((name): boolean => (hold[name]?.type ?? "open") === "open"))
      return;
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      warning: true,
      kind: "conflict",
      segments: [...segments[wish]!, "aim", "hold"],
      value: "x, y, z",
      expected: "x, y and z stated, open when only the attitude is wanted",
      reason: `"${nameOf(wish)}" states an attitude and says nothing of x, y and z, which are then wanted at 0, while "${nameOf(other)}" is stronger and places "${staging.bodies[body]!.id}" at the same moment.`,
      fix: `State x, y and z as { type: "open" }, or as held if the place is wanted.`,
    });
  }

  function nameOf(statement: number): string {
    return staging.statements[statement]!.address.path.join("/");
  }
}

/** The approach that a wish or the begin of a relation states. */
function approachOf(
  statement: PlainStatement,
): AutoMovieResolvedNumbers<IAutoMovieStagingApproach> | undefined {
  if (statement.type === "goal") return statement.approach;
  return statement.type === "relation" ? statement.begin?.approach : undefined;
}

/** The body whose link carries a frame, or -1. */
function bodyOf(frame: IAutoMovieResolvedFrame): number {
  return frame.type === "derived" ? -1 : frame.body;
}
