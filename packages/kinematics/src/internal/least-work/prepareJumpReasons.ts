import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { joltedBodies } from "../staged-motion/joltedBodies";
import { namedBodies } from "../staged-motion/namedBodies";
import { stopsBlow } from "../staged-motion/stopsBlow";
import { pushedBodies } from "./pushedBodies";
import { relationEnds } from "./relationEnds";
import { statementInterval } from "./statementInterval";

/**
 * Tell for any second the bodies whose speed something that is stated for it can change at once.
 *
 * Two bodies that meet or part, a blow and a change of a body can. Only a blow goes on to what hangs
 * together with its bodies, by `joltedBodies`. Every coordinate of every body asks, so the bodies of a
 * second are worked out once. Where a movement brings blows of its own, that second is worked out with them.
 */
export function prepareJumpReasons(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  edgeSeconds?: Set<number>,
): (
  second: number,
  blows?: AutoMovieKinematicsBaseChecking.IProps["blows"],
) => ReadonlySet<number> {
  const { bodies, statements } = staging;
  const edges = new Map<number, { met: number[]; struck: number[] }>();
  const relations: { time: IAutoMovieMotionInterval; ends: readonly number[] }[] = [];
  for (const one of statements) {
    const { statement } = one;
    if (statement.type !== "relation" && statement.type !== "cut" && statement.type !== "lock" &&
      statement.type !== "release" && statement.type !== "replace" && statement.type !== "shape" &&
      !(statement.type === "influence" && statement.law.type === "impulse")) continue;
    const time = statementInterval(one, schedule);
    if (time === null) continue;
    const ends = statement.type === "relation" ? relationEnds(one) : undefined;
    if (ends !== undefined) relations.push({ time, ends });
    for (const [second, begins] of [[time.start, true], [time.end, false]] as const) {
      const affected = ends ?? jumpingBodies(one, begins);
      if (affected.length === 0) continue;
      let edge = edges.get(second);
      if (!edge) {
        edges.set(second, edge = { met: [], struck: [] });
        edgeSeconds?.add(second);
      }
      (isBlow(one, begins) ? edge.struck : edge.met).push(...affected);
    }
  }
  const known: Map<number, ReadonlySet<number>> = new Map();
  const none: ReadonlySet<number> = new Set();
  let lastBlows: AutoMovieKinematicsBaseChecking.IProps["blows"] | undefined;
  let blowsBySecond: Map<number, number[]> | undefined;
  let blowKnown: Map<number, ReadonlySet<number>> | undefined;
  return (second, blows) => {
    let hit: readonly number[] | undefined;
    if (blows !== undefined && blows.length > 0) {
      if (blows !== lastBlows) {
        lastBlows = blows;
        blowsBySecond = new Map();
        blowKnown = new Map();
        for (let i: number = 0; i < blows.length; ++i) {
          const one = blows[i]!;
          let list: number[] | undefined = blowsBySecond.get(one.second);
          if (list === undefined) {
            list = [];
            blowsBySecond.set(one.second, list);
          }
          for (let j: number = 0; j < one.bodies.length; ++j)
            list.push(one.bodies[j]!);
        }
      }
      hit = blowsBySecond!.get(second);
    }
    if (hit !== undefined && hit.length > 0) {
      let cached: ReadonlySet<number> | undefined = blowKnown!.get(second);
      if (cached === undefined) {
        cached = strike(second, hit);
        blowKnown!.set(second, cached);
      }
      return cached;
    }
    // Whatever else strikes does it at an edge of its time.
    if (!edges.has(second)) return none;
    let struck: ReadonlySet<number> | undefined = known.get(second);
    if (struck === undefined) {
      struck = strike(second, []);
      known.set(second, struck);
    }
    return struck;
  };

  function strike(second: number, hit: readonly number[]): ReadonlySet<number> {
    const edge = edges.get(second);
    const met = edge?.met ?? [];
    const struck = [...hit, ...(edge?.struck ?? [])];
    if (!struck.length) return new Set(met);
    // Only a blow propagates. Both the ending and starting relation
    // carry it at a handover, including a relation of zero duration.
    const joined = relations.filter(({ time }) => time.start <= second && second <= time.end)
      .map(({ ends }) => ends);
    return new Set([
      ...met,
      ...joltedBodies(struck, joined, (body) => stopsBlow(bodies[body]!)),
    ]);
  }
}

/** Whether an edge of a statement gives momentum: a push, or a contact that states the speed of its touch or release. */
function isBlow(
  { statement }: IAutoMovieResolvedStatement,
  begins: boolean,
): boolean {
  if (statement.type === "influence")
    return begins &&
    statement.law.type === "impulse";
  return statement.type === "relation" &&
    ((begins ? statement.begin : statement.end)?.speed ??
    0) > 0;
}

/** The bodies whose speed an edge of a statement can change at once. */
function jumpingBodies(
  one: IAutoMovieResolvedStatement,
  begins: boolean,
): readonly number[] {
  switch (one.statement.type) {
    case "relation":
      return relationEnds(one);
    case "influence":
      return begins && one.statement.law.type === "impulse"
        ? pushedBodies(one)
        : [];
    case "cut":
    case "lock":
    case "release":
    case "replace":
    case "shape":
      return Array.from(namedBodies(one));
    case "addition":
    case "base":
    case "condition":
    case "coupling":
    case "goal":
    case "instant":
    case "keys":
    case "manner":
    case "meeting":
    case "path":
    case "set":
      return [];
  }
}
