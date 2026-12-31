import {
  AutoMovieGeometryDependency,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { sayMoment } from "../moment-times/sayMoment";
import type { IHeldUse } from "./IHeldUse";
import type { IReading } from "./IReading";
import type { IReadingChoice } from "./IReadingChoice";
import type { IReadingEntry } from "./IReadingEntry";
import { findMoment } from "./findMoment";
import { framePlacers } from "./framePlacers";
import { isLateChoice } from "./isLateChoice";
import { leastDistances } from "./leastDistances";
import { listAtoms } from "./listAtoms";
import { listHeldUses } from "./listHeldUses";
import { partsOfStatement } from "./partsOfStatement";
import { prepareSources } from "./prepareSources";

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
  const choiceTrie: IChoicePathTrie | null = buildChoiceTrie(chosen);
  const statementBodies: Map<IAutoMovieResolvedStatement, IStatementBodies> = new Map();
  const joined: readonly number[] = AutoMovieGeometryDependency.group(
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
  const distances: Map<IReading, {
    readonly run: ReturnType<typeof leastDistances.prepare>;
    readonly byFrom: Map<number, Float64Array>;
  }> = new Map();
  const sources: Map<IReading, ReturnType<typeof prepareSources>> = new Map();
  const partIndices: Map<IPart, IPartStatementIndex> = new Map();

  for (const part of parts) needMoments(part);
  for (const { entry, when } of choices) {
    const { needs } = nodes[chosen.get(entry)!]!;
    if (entry.node.type === "choice")
      needs.push(findMoment(reading, entry, entry.node.at, [...entry.segments, "at"]));
    for (const condition of when)
      if (condition !== null) needAnswers(parts[0]!, condition, needs);
  }
  const plan = AutoMovieGeometryDependency.prepare(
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
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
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
      collectChosen(statement, (node: number): void => {
        needs.push(node);
      });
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
      const own = number < statements.length ? statements : part.statements;
      const offset: number = own === statements ? 0 : statements.length;
      for (const at of partsOfStatement(own, number - offset)) {
        const { from, to } = own[at]!;
        needs.push(nodeOf(part, from), nodeOf(part, to));
      }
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
      const index: IPartStatementIndex = indexOfPart(part);
      const candidates: Set<IAutoMovieResolvedStatement> = new Set();
      for (let i: number = 0; i < use.bodies.length; ++i) {
        const list = index.byGroup.get(joined[use.bodies[i]!]!);
        if (list !== undefined)
          for (let j: number = 0; j < list.length; ++j) candidates.add(list[j]!);
      }
      for (let i: number = 0; i < use.bases.length; ++i) {
        const list = index.basesByBody.get(use.bases[i]!);
        if (list !== undefined)
          for (let j: number = 0; j < list.length; ++j) candidates.add(list[j]!);
      }
      for (const resolved of candidates) {
        const { address, from, to, cuts } = resolved;
        if (isLater(reader, use.moment, part, from)) continue;
        for (const source of sourcesOf(part.reading, from))
          needs.add(nodeOf(part, source));
        if (isLater(reader, use.moment, part, to) === false)
          for (const source of sourcesOf(part.reading, to))
            needs.add(nodeOf(part, source));
        for (let i: number = 0; i < cuts.length; ++i) {
          const moment: number = cuts[i]!;
          if (isLater(reader, use.moment, part, moment) === false)
            for (const source of sourcesOf(part.reading, moment))
              needs.add(nodeOf(part, source));
        }
        collectChosen(address, (node: number): void => {
          needs.add(node);
        });
      }
    }
    return Array.from(needs);
  }

  function indexOfPart(part: IPart): IPartStatementIndex {
    let cached: IPartStatementIndex | undefined = partIndices.get(part);
    if (cached !== undefined) return cached;
    const byGroup: Map<number, IAutoMovieResolvedStatement[]> = new Map();
    const basesByBody: Map<number, IAutoMovieResolvedStatement[]> = new Map();
    for (let i: number = 0; i < part.statements.length; ++i) {
      const resolved: IAutoMovieResolvedStatement = part.statements[i]!;
      const { type } = resolved.statement;
      if (type === "instant" || type === "condition" || type === "manner")
        continue;
      const { own, groups } = bodiesOfStatement(resolved);
      for (const group of groups) {
        let list = byGroup.get(group);
        if (list === undefined) {
          list = [];
          byGroup.set(group, list);
        }
        list.push(resolved);
      }
      if (type === "base") {
        for (const body of own) {
          let list = basesByBody.get(body);
          if (list === undefined) {
            list = [];
            basesByBody.set(body, list);
          }
          list.push(resolved);
        }
      }
    }
    cached = { byGroup, basesByBody };
    partIndices.set(part, cached);
    return cached;
  }

  function collectChosen(
    address: IAutoMovieStagingAddress | null,
    onNode: (node: number) => void,
  ): void {
    if (choiceTrie === null || address === null) return;
    const { path, passes } = address;
    let atPath: IChoicePathTrie | undefined = choiceTrie;
    for (let i: number = 0;; ++i) {
      if (atPath.passes !== null) {
        let atPass: IChoicePassTrie | undefined = atPath.passes;
        for (let j: number = 0;; ++j) {
          const { nodes: found } = atPass;
          for (let k: number = 0; k < found.length; ++k) onNode(found[k]!);
          if (j === passes.length) break;
          atPass = atPass.children.get(passes[j]!);
          if (atPass === undefined) break;
        }
      }
      if (i === path.length) break;
      atPath = atPath.children.get(path[i]!);
      if (atPath === undefined) break;
    }
  }

  function bodiesOfStatement(
    resolved: IAutoMovieResolvedStatement,
  ): IStatementBodies {
    let cached: IStatementBodies | undefined = statementBodies.get(resolved);
    if (cached === undefined) {
      const own: Set<number> = new Set();
      for (const frame of resolved.frames)
        for (const body of framePlacers(frame).bodies) own.add(body);
      for (const body of resolved.bodies) own.add(body);
      for (const coordinate of resolved.coordinates) own.add(coordinate.body);
      for (const set of resolved.sets)
        for (const part of set.parts) own.add(part.body);
      const groups: Set<number> = new Set();
      for (const body of own) groups.add(joined[body]!);
      cached = { own, groups };
      statementBodies.set(resolved, cached);
    }
    return cached;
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

  function sourcesOf(own: IReading, moment: number): ReadonlySet<number> {
    let known: ReturnType<typeof prepareSources> | undefined = sources.get(own);
    if (known === undefined) {
      known = prepareSources(own);
      sources.set(own, known);
    }
    return known(moment);
  }

  function distanceOf(own: IReading, from: number, to: number): number {
    let entry = distances.get(own);
    if (entry === undefined) {
      entry = {
        run: leastDistances.prepare(own.moments, own.durations),
        byFrom: new Map<number, Float64Array>(),
      };
      distances.set(own, entry);
    }
    let found: Float64Array | undefined = entry.byFrom.get(from);
    if (found === undefined) {
      found = entry.run(from);
      entry.byFrom.set(from, found);
    }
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
  readonly place: AutoMovieGeometryRigReadingOperations.ReadingPath | null;
}

interface IStatementBodies {
  readonly own: ReadonlySet<number>;
  readonly groups: ReadonlySet<number>;
}

interface IPartStatementIndex {
  readonly byGroup: ReadonlyMap<number, readonly IAutoMovieResolvedStatement[]>;
  readonly basesByBody: ReadonlyMap<number, readonly IAutoMovieResolvedStatement[]>;
}

interface IChoicePassTrie {
  readonly children: Map<number, IChoicePassTrie>;
  readonly nodes: number[];
}

interface IChoicePathTrie {
  readonly children: Map<string, IChoicePathTrie>;
  passes: IChoicePassTrie | null;
}

function buildChoiceTrie(
  chosen: ReadonlyMap<IReadingEntry, number>,
): IChoicePathTrie | null {
  if (chosen.size === 0) return null;
  const root: IChoicePathTrie = { children: new Map(), passes: null };
  for (const [entry, node] of chosen) {
    let atPath: IChoicePathTrie = root;
    const { path, passes } = entry.address;
    for (let i: number = 0; i < path.length; ++i) {
      const segment: string = path[i]!;
      let next: IChoicePathTrie | undefined = atPath.children.get(segment);
      if (next === undefined) {
        next = { children: new Map(), passes: null };
        atPath.children.set(segment, next);
      }
      atPath = next;
    }
    if (atPath.passes === null)
      atPath.passes = { children: new Map(), nodes: [] };
    let atPass: IChoicePassTrie = atPath.passes;
    for (let j: number = 0; j < passes.length; ++j) {
      const pass: number = passes[j]!;
      let next: IChoicePassTrie | undefined = atPass.children.get(pass);
      if (next === undefined) {
        next = { children: new Map(), nodes: [] };
        atPass.children.set(pass, next);
      }
      atPass = next;
    }
    atPass.nodes.push(node);
  }
  return root;
}
