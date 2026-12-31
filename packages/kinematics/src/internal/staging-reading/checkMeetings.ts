import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import { prepareSolidOwners } from "./prepareSolidOwners";

/**
 * Tell the meetings of one rank that state unlike laws for the same two solids at one time.
 *
 * Which of them counts is decided all the same (`compareMeetings`), so this warns and refuses nothing. Two times are
 * apart where the author fixed seconds that show it. Otherwise they may hold together.
 */
export function checkMeetings(
  { report, entries }: IReading,
  { bodies, moments, statements }: IAutoMovieResolvedStaging,
): void {
  /** The ranked meetings read so far, by rank. */
  const ranked = new Map<number, number[]>();
  const ownersOf = prepareSolidOwners();
  let segments: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] | undefined;

  /** Whether two groups have a solid in common. */
  const share = (one: IAutoMovieResolvedSet, other: IAutoMovieResolvedSet): boolean =>
    one.parts.some((p) => other.parts.some((q) => {
      if (p.body !== q.body) return false;
      const { owners } = ownersOf(bodies[p.body]!.rig);
      return p.links.some((link) => q.links.includes(link)) ||
        p.solids.some((solid) => q.solids.includes(solid) || q.links.includes(owners[solid]!)) ||
        q.solids.some((solid) => p.links.includes(owners[solid]!));
    }));
  const apart = (one: IAutoMovieResolvedStatement, other: IAutoMovieResolvedStatement): boolean => {
    const end: number | null = moments[one.to]!.second;
    const begin: number | null = moments[other.from]!.second;
    return end !== null && begin !== null && end <= begin;
  };

  statements.forEach((later, number) => {
    const { statement } = later;
    if (statement.type !== "meeting" || statement.rank === undefined) return;
    const same: number[] = ranked.get(statement.rank) ?? [];
    ranked.set(statement.rank, same);
    for (const other of same) {
      const earlier: IAutoMovieResolvedStatement = statements[other]!;
      if (earlier.statement.type !== "meeting" || apart(earlier, later) || apart(later, earlier)) continue;
      const [a, b] = later.sets;
      const [c, d] = earlier.sets;
      const forward: boolean = share(a!, c!) && share(b!, d!);
      const crossed: boolean = !forward && share(a!, d!) && share(b!, c!);
      if (!forward && !crossed) continue;
      if (lawKey(statement.law, false) === lawKey(earlier.statement.law, crossed)) continue;
      segments ??= entries.filter((entry) => entry.number >= 0).map((entry) => entry.segments);
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        warning: true,
        told: true,
        kind: "conflict",
        segments: [...segments[number]!, "rank"],
        value: statement.rank,
        expected: "The same law, or another rank",
        reason: `"${earlier.address.path.join("/")}" and "${later.address.path.join("/")}" have the rank ${statement.rank} and state unlike laws for the same solids at one time. The one that restricts more counts, of two that restrict alike the later one.`,
        fix: "State one law for both, or let one of them have a smaller rank.",
      });
    }
    same.push(number);
  });
}

/** What a law states, with its sides named as the other statement names them where it is crossed. */
function lawKey(law: object, crossed: boolean): string {
  return JSON.stringify(
    Object.entries(law)
      .map(([name, value]) => [
        name,
        crossed && (name === "yields" || name === "moves") && (value === "a" || value === "b")
          ? value === "a" ? "b" : "a"
          : value,
      ])
      .sort(([x], [y]) => (x! < y! ? -1 : x! > y! ? 1 : 0)),
  );
}
