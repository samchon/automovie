import { takeStaged } from "../staged-answers/takeStaged";
import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IProvenMiss } from "./IProvenMiss";
import { placeOfAsk } from "./placeOfAsk";
import { proveHeights } from "./proveHeights";
import { provePlace } from "./provePlace";
import { proveSpan } from "./proveSpan";
import { proveValue } from "./proveValue";

/**
 * Prove of missed wishes that no pose within the ranges can meet them.
 *
 * A place, also that of a surface over a plane, or a distance of two frames, is compared with what
 * the chains to both frames can span at all. A value is compared with the ranges of its coordinates.
 * Directions of a turn and frames that a rule makes are not proven here, so their misses stay without
 * a proof.
 *
 * @param scope During search an individual proof may change how that statement is solved.
 *   A joint contradiction applies only to the whole request, never to one participating wish.
 */
export function proveMisses(
  problem: IPoseProblem,
  state: Pick<IPoseState, "pose" | "scene" | "rows">,
  scope: "individual" | "together" = "together",
): readonly IProvenMiss[] {
  const { ground, statements, additions, findings } = problem;
  const { scene } = state;
  const found: IProvenMiss[] = [];
  const byStatement = new Map<number, IPoseRow[]>();
  let hasTilt = false;
  for (const rank of state.rows)
    for (const row of rank) {
      if (row.pair >= 0) continue;
      if (scope === "together" && row.part === "turnX") hasTilt = true;
      const { statement } = row;
      const group = byStatement.get(statement);
      if (group) group.push(row);
      else byStatement.set(statement, [row]);
    }
  for (const statement of [...statements, ...additions]) {
    const own = byStatement.get(statement);
    if (own === undefined) continue;
    const missed: readonly IPoseRow[] = own.filter(
      ({ lower, upper }) => lower > 1 || upper < -1,
    );
    if (!missed.length) continue;
    // What only stays although nobody asks for it is no wish.
    const asks = ground.asks.get(statement)!.filter(
      (one) => one.type !== "place" || one.kept !== true,
    );
    const [ask] = asks;
    if (ask === undefined || asks.length > 1) continue;
    if (ask.type === "values")
      for (const row of missed) {
        if (row.ask !== ask || row.key === undefined) continue;
        const proof = proveValue(
          problem,
          state,
          row,
          row.key.use,
          row.key.asked,
        );
        if (proof !== null) found.push({ statement, ...proof });
      }
    else if (ask.type === "measure" && ask.reader.type === "coordinate") {
      const proof = proveValue(
        problem,
        state,
        missed[0]!,
        ask.reader.use,
        ask.asked,
      );
      if (proof !== null) found.push({ statement, ...proof });
    } else if (
      ask.type === "measure" &&
      ask.reader.type === "distance" &&
      ask.reader.along === null
    ) {
      const proof = takeStaged(
        proveSpan(
          problem,
          scene,
          ask.reader.from,
          ask.reader.to,
          ask.asked,
          missed[0]!.tolerance,
        ),
        findings,
      );
      if (proof !== null)
        found.push({ statement, rows: [missed[0]!], ...proof });
    } else {
      const placed: IAskedPlace | null = placeOfAsk(ask);
      if (placed === null) continue;
      const proof = takeStaged(
        provePlace(problem, scene, placed, own),
        findings,
      );
      if (proof !== null) found.push({ statement, ...proof });
    }
  }
  if (hasTilt && byStatement.size > 1) {
    const pairs = proveHeights(problem, byStatement);
    for (const proof of pairs) found.push(proof);
  }
  return found;
}
