import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedSet,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { carriedThrough } from "../frame-reading/carriedThrough";
import type { ITimed } from "../leg-solving/ITimed";
import { setLinks } from "../motion-measuring/setLinks";
import { prepareRelations } from "./prepareRelations";

/**
 * Prepare explicit distances once per selection, retaining the link numbers of the pose.
 *
 * @param rows The relation rows in order when the caller has already identified them.
 */
export function prepareGoalPairs(
  { staging, schedule }: ITimed,
  { bodies, first }: AutoMovieKinematicsClearanceMeasuring.IPrepared,
  rows?: ITimed["staging"]["statements"],
): (
  statement: number,
  second: number,
  side: AutoMovieCompilerSide,
) => readonly Pair[] {
  const known = new Map<number, Map<string, readonly Pair[]>>();
  const holders = rows === undefined ? staging : { ...staging, statements: rows };
  let holding: ReturnType<typeof prepareRelations> | undefined;
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  return (statement, second, side) => {
    const { sets, statement: node, rank } = staging.statements[statement]!;
    const inside = node.type === "goal" &&
      node.aim.type === "measure" &&
      node.aim.measure.type === "inside";
    const a = sets[0]!;
    const b = sets[1]!;
    const relations = (a.carried || b.carried) && holders.statements.length > 0
      ? (holding ??= prepareRelations(holders, schedule.seconds))(second, side)
      : [];
    const carried = (set: IAutoMovieResolvedSet) => set.carried
      ? [...carriedThrough(relations, set.parts.map((part) => part.body), (
        body,
      ) => staging.bodies[body]!.fixed)]
      : [];
    const left = carried(a);
    const right = carried(b);
    const key = left.join() + "|" + right.join();
    let choices = known.get(statement);
    if (!choices) known.set(statement, choices = new Map());
    const cached = choices.get(key);
    if (cached) return cached;
    const links = (set: IAutoMovieResolvedSet, extra: readonly number[]) =>
      setLinks({ staging }, set, extra).map(({ body, link, solids }) => {
        const index = first[body]! + link;
        const selected = bodies.links[index]!.solids.length === solids.length
          ? undefined
          : select({ links: [{ parent: -1, line: null, solids }] }).value;
        return { index, selected };
      });
    const ones = links(a, left);
    const others = links(b, right);
    const pairs: Pair[] = [];
    for (const one of ones)
      for (const other of others) {
        if (one.index === other.index) continue;
        pairs.push({
          statement, rank: rank ?? 0,
          pair: { type: inside ? "inside" : "apart", a: one.index, b: other.index, gap: 0 },
          ...(one.selected || other.selected
            ? { selected: { a: one.selected, b: other.selected } }
            : {}),
        });
      }
    choices.set(key, pairs);
    return pairs;
  };
}

type Pair = AutoMovieKinematicsStatementMeasuring.ISolidPair;
