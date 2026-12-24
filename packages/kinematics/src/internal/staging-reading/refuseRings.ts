import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { sayMoment } from "../moment-times/sayMoment";
import type { IHeldUse } from "./IHeldUse";
import type { IReading } from "./IReading";
import type { IReadingChoice } from "./IReadingChoice";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { findMoment } from "./findMoment";
import { findSources } from "./findSources";
import { framePlacers } from "./framePlacers";
import { isInside } from "./isInside";
import { isLateChoice } from "./isLateChoice";
import { leastDistances } from "./leastDistances";
import { listAtoms } from "./listAtoms";
import { listHeldUses } from "./listHeldUses";

/**
 * Refuse a moment or a choice that needs itself.
 *
 * An event needs what its question names: the times of statements, the moment from which a way
 * counts, and frames where they were at another moment. Such a frame needs every event and every choice that can move it before
 * that moment. What a choice causes needs the choice. A moment at which something is only
 * called off is no such need, because the event reads what lies before it.
 *
 * Which statement can move a frame is told by the bodies alone, together with those that a
 * relation joins to them. So this can refuse too much and never too little.
 */
export function refuseRings(
  reading: IReading,
  statements: readonly IAutoMovieResolvedStatement[],
  choices: readonly IReadingChoice[],
): void {
  const listed: number = reading.moments.length;
  const parts: IPart[] = [{ reading, statements, choice: null, offset: 0 }];
  const nodes: INode[] = reading.moments.map(
    (_, moment: number): INode => ({
      needs: [],
      name: sayMoment(reading.moments, moment),
      place: null,
    }),
  );
  for (const { entry, trials } of choices)
    for (const trial of trials) {
      parts.push({ ...trial, choice: entry, offset: nodes.length - listed });
      for (
        let moment: number = listed;
        moment < trial.reading.moments.length;
        ++moment
      )
        nodes.push({ needs: [], name: sayMoment(trial.reading.moments, moment), place: null });
    }
  const late: readonly IReadingEntry[] = reading.entries.filter(
    ({ node }): boolean => node.type === "choice" && isLateChoice(node),
  );
  const chosen: ReadonlyMap<IReadingEntry, number> = new Map(
    late.map((entry) => [
      entry,
      nodes.push({ needs: [], name: `the choice ${sayAddress(entry.address)}`, place: [...entry.segments, "groups"] }) - 1,
    ]),
  );
  const joined: readonly number[] = Dependency.group(
    reading.staging.bodies.length,
    parts.flatMap((part) => part.statements).flatMap(
      ({ statement, frames }) => {
        const bodies: readonly number[] = statement.type === "relation"
          ? frames.flatMap((frame) => framePlacers(frame).bodies)
          : [];
        return bodies.slice(1).map((body) => [bodies[0]!, body] as const);
      },
    ),
  );
  const distances: Map<IReading, Map<number, Float64Array>> = new Map();

  for (const part of parts) needMoments(part);
  for (const { entry, when } of choices) {
    const { needs } = nodes[chosen.get(entry)!]!;
    if (entry.node.type === "choice")
      needs.push(findMoment(reading, entry, entry.node.at, [...entry.segments, "at"]));
    for (const condition of when)
      if (condition !== null) needAnswers(parts[0]!, condition, needs);
  }
  const plan = Dependency.prepare(
    nodes.map(({ needs }): readonly number[] => needs),
  );
  if (plan.success) return;
  for (const { witness } of plan.errors) {
    const members: readonly INode[] = witness.slice(1).map(
      (node: number): INode => nodes[node]!,
    );
    const names: readonly string[] = Array.from(
      new Set(
        members.flatMap(({ name }): readonly string[] => (name === null
          ? []
          : [name])),
      ),
    );
    addFinding(reading.report, {
      kind: "cycle",
      segments: members.find(({ place }): boolean => place !== null)?.place ?? ["statements"],
      value: names.length,
      expected: "A moment that does not depend on itself",
      reason: `Each of these has to be known before the other: ${names.join(", ")}.`,
      fix: "Ask about something that this moment does not change, or bound the moments so that what is read lies before it.",
    });
  }

  function nodeOf({ offset }: IPart, moment: number): number {
    return moment < listed ? moment : moment + offset;
  }

  /** Write what each moment of a part was made from, and what its events ask. */
  function needMoments(part: IPart): void {
    const { reading: own, choice } = part;
    for (
      let moment: number = choice === null ? 0 : listed;
      moment < own.moments.length;
      ++moment
    ) {
      const { between, statement } = own.moments[moment]!;
      const { needs } = nodes[nodeOf(part, moment)]!;
      for (
        const source of
        [own.bases.get(moment), own.named.get(moment), between?.from, between?.to]
      )
        if (
        source !==
        undefined
      )
        needs.push(nodeOf(part, source));
      for (const [entry, node] of chosen)
        if (
        isInside(statement, entry.address)
      )
        needs.push(node);
    }
    for (
      const entry of
      own.entries.slice(choice === null ? 0 : reading.entries.length)
    ) {
      const { node, number, moment, segments } = entry;
      if (node.type !== "instant" || node.at?.type !== "event") continue;
      const event: number = nodeOf(part, moment);
      nodes[event] = { ...nodes[event]!, place: [...segments, "at"] };
      const { needs } = nodes[event]!;
      if (node.at.after !== undefined)
        needs.push(nodeOf(part, findMoment(own, entry, node.at.after, [...segments, "at", "after"])));
      needAnswers(part, statementOf(part, number), needs);
    }
  }

  function statementOf(
    { statements: own }: IPart,
    number: number,
  ): IAutoMovieResolvedStatement {
    return number < statements.length
      ? statements[number]!
      : own[number - statements.length]!;
  }

  /** Write what has to be known before a question can be answered. */
  function needAnswers(
    part: IPart,
    question: IAutoMovieResolvedStatement,
    needs: number[],
  ): void {
    question.statements.forEach((number: number): void => {
      const { from, to } = statementOf(part, number);
      needs.push(nodeOf(part, from), nodeOf(part, to));
    });
    for (const atom of listAtoms(question))
      if (atom.type === "moment" && atom.owner["type"] === "travel")
        needs.push(nodeOf(part, atom.moment));
    for (const use of question.frames.flatMap(listHeldUses))
      needs.push(nodes.push({ needs: listNeeds(part, use), name: null, place: null }) - 1);
  }

  /** What decides where a frame was at a moment. */
  function listNeeds(reader: IPart, use: IHeldUse): number[] {
    const needs: Set<number> = new Set([nodeOf(reader, use.moment)]);
    for (const part of parts) {
      // Two groups of one choice never happen together.
      if (
        part !== reader &&
        part.choice !== null &&
        part.choice === reader.choice
      )
        continue;
      for (
        const { statement, address, from, to, cuts, ...names } of
        part.statements
      ) {
        if (
          statement.type === "instant" ||
          statement.type === "condition" ||
          statement.type === "manner"
        )
          continue;
        if (
          isLater(reader, use.moment, part, from) ||
          canMove(statement.type, names, use) === false
        )
          continue;
        for (const moment of [from, to, ...Array.from(cuts)])
          if (
            moment === from ||
            isLater(reader, use.moment, part, moment) === false
          )
            for (const source of findSources(part.reading, moment))
              needs.add(nodeOf(part, source));
        for (const [entry, node] of chosen)
          if (
          isInside(address, entry.address)
        )
          needs.add(node);
      }
    }
    return Array.from(needs);
  }

  function canMove(
    type: IAutoMovieResolvedStatement["statement"]["type"],
    { frames, bodies, coordinates, sets }: Pick<IAutoMovieResolvedStatement, "frames" | "bodies" | "coordinates" | "sets">,
    use: IHeldUse,
  ): boolean {
    const own: ReadonlySet<number> = new Set([
      ...frames.flatMap((frame) => framePlacers(frame).bodies),
      ...Array.from(bodies),
      ...coordinates.map(({ body }): number => body),
      ...sets.flatMap((set): readonly number[] => set.parts.map((
        { body },
      ): number => body)),
    ]);
    const groups: ReadonlySet<number> = new Set(
      Array.from(own).map((body: number): number => joined[body]!),
    );
    return use.bodies.some((body: number): boolean => groups.has(joined[body]!)) ||
      (type === "base" &&
      use.bases.some((
      body: number,
    ): boolean => own.has(body)));
  }

  /** Whether the bounds prove that a moment of one part is not before a moment that another part reads. */
  function isLater(
    reader: IPart,
    moment: number,
    part: IPart,
    other: number,
  ): boolean {
    const known: IPart | null = moment < listed
      ? part
      : other < listed || part === reader
        ? reader
        : null;
    if (known !== null && distanceOf(known.reading, moment, other) >= 0)
      return true;
    // What a group causes does not begin before the choice.
    if (
      part.choice === null ||
      part.choice.node.type !== "choice" ||
      moment >= listed
    )
      return false;
    return distanceOf(reading, moment, findMoment(reading, part.choice, part.choice.node.at, [...part.choice.segments, "at"])) >=
      0;
  }

  function distanceOf(own: IReading, from: number, to: number): number {
    const known: Map<number, Float64Array> = distances.get(own) ??
      new Map<number, Float64Array>();
    distances.set(own, known);
    const found: Float64Array = known.get(from) ??
      leastDistances(own.moments, own.durations, from);
    known.set(from, found);
    return found[to]!;
  }
}

/** The staging without its open choices, or one group of such a choice. */
interface IPart {
  /** The reading in which its moments are known. */
  readonly reading: IReading;

  /** Its statements. */
  readonly statements: readonly IAutoMovieResolvedStatement[];

  /** The choice to which the group belongs, or `null`. */
  readonly choice: IReadingEntry | null;

  /** What makes the number of a moment that only this part has the number of a node. */
  readonly offset: number;
}

/** One thing that needs others before it is known. */
interface INode {
  /** Numbers of the nodes that it needs. */
  readonly needs: number[];

  /** Its name in a finding, or `null` for what is read of a frame at a moment. */
  readonly name: string | null;

  /** Where the author wrote what makes it depend on others, or `null`. */
  readonly place: ReadingPath | null;
}
