import type {
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IStagedAct } from "../../playground/structures/IStagedAct";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import { findStatement } from "./findStatement";

/**
 * Lay the acts of a staging out on the clock of its motion.
 *
 * An act lasts from its moment `begin` to its moment `end`. Where it states none, or one that
 * never came, it lasts from the first to the last thing that happens below it. An act inside
 * cycles has a span for each pass, and the cycles inside an act make no further ones. An act
 * for which no second is known did not happen and is listed as missing.
 *
 * The lanes are the bodies that the composition gives the act, because an event also names
 * whoever is only touched.
 */
export function takeTimeline(
  { acts, statements, motion }: {
    readonly acts: readonly IStagedAct[];
    readonly statements: readonly IAutoMovieStagingStatement[];
    readonly motion: Pick<IAutoMovieStagedMotion, "interval" | "bodies" | "events" | "instants">;
  },
): IPlaygroundTimeline {
  const spans = new Map<string, Omit<IPlaygroundTimeline.ISpan, "overlay">[]>();
  const missing: string[] = [];
  for (const { name, path, bodies } of acts) {
    const cycles: number = findStatement(statements, path)?.cycles ?? 0;
    const passes = new Map<string, readonly number[]>();
    for (const { statement } of [...motion.instants, ...motion.events])
      if (isBelow(statement, path)) {
        const pass: readonly number[] = statement.passes.slice(0, cycles);
        passes.set(pass.join("."), pass);
      }
    let count: number = 0;
    for (const pass of passes.values()) {
      const span: ISpan | null = spanOf(path, pass);
      if (span === null) continue;
      ++count;
      const id: string = path.at(-1)! + (pass.length > 0 ? `#${pass.join(".")}` : "");
      for (const body of bodies) {
        if (!spans.has(body)) spans.set(body, []);
        spans.get(body)!.push({ name, id, ...span });
      }
    }
    if (count === 0) missing.push(path.join("/"));
  }
  return {
    duration: motion.interval.end,
    tracks: motion.bodies.filter(({ id }) => spans.has(id)).map(({ id: subject }) => {
      let covered: number = -Infinity;
      return {
        subject,
        spans: spans.get(subject)!.sort((a, b) => a.from - b.from).map((span) => {
          const overlay: boolean = span.from < covered;
          covered = Math.max(covered, span.to);
          return { ...span, overlay };
        }),
      };
    }),
    ...(missing.length > 0 ? { missing } : {}),
  };

  function spanOf(path: readonly string[], pass: readonly number[]): ISpan | null {
    const isMine = ({ statement }: { readonly statement: IAutoMovieStagingAddress }): boolean =>
      isBelow(statement, path) && pass.every((number, level) => statement.passes[level] === number);
    const instants = motion.instants.flatMap(({ statement, second }) =>
      second !== null && isMine({ statement })
        ? [{ name: statement.path.slice(path.length).join("/"), seconds: second }] : []);
    const events: readonly IAutoMovieStagedEvent[] = motion.events.filter(isMine);
    const stated = (name: string): number | undefined =>
      instants.find((instant) => instant.name === name)?.seconds;
    const first: number = stated("begin") ?? Math.min(
      ...instants.map(({ seconds }) => seconds),
      ...events.filter(({ kind }) => kind === "begin" || kind === "impact").map(({ second }) => second),
    );
    const last: number = stated("end") ?? Math.max(
      ...instants.map(({ seconds }) => seconds),
      ...events.filter(({ kind, statement }) =>
        kind === "impact" || (kind === "end" && !isOpen(statement))).map(({ second }) => second),
    );
    return Number.isFinite(first) && Number.isFinite(last)
      ? { from: first, to: last, events: instants.sort((a, b) => a.seconds - b.seconds) }
      : null;
  }

  /** Whether a statement goes on to the end of the staging, whatever its act does. */
  function isOpen({ path }: IAutoMovieStagingAddress): boolean {
    const written = findStatement(statements, path);
    return written !== null && Object.values(written.statement).some((value: unknown) =>
      typeof value === "object" && value !== null && "type" in value && "to" in value &&
      value.type === "interval" && value.to === null);
  }
}

type ISpan = Pick<IPlaygroundTimeline.ISpan, "from" | "to" | "events">;

function isBelow({ path }: IAutoMovieStagingAddress, act: readonly string[]): boolean {
  return path.length > act.length && act.every((id, level) => path[level] === id);
}
