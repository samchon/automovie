import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IProvenMiss } from "./IProvenMiss";
import { proveSpan } from "./proveSpan";
import { proveValue } from "./proveValue";

const PLACES: readonly string[] = ["x", "y", "z"];

/**
 * Prove of missed wishes that no pose within the ranges can meet them.
 *
 * A place, or a distance of two frames, is compared with what the chains to both frames can
 * span at all. A value is compared with the ranges of its coordinates. Directions of a turn
 * and frames that a rule makes are not proven here, so their misses stay without a proof.
 */
export function proveMisses(
  problem: IPoseProblem,
  state: Pick<IPoseState, "pose" | "rows">,
): readonly IProvenMiss[] {
  const { props, ground, statements, additions, findings } = problem;
  const scene: IMeasuringScene = sweepScene(
    ground,
    state.pose,
    props.part.unknowns,
  );
  const found: IProvenMiss[] = [];
  const all: readonly IPoseRow[] = state.rows.flat().filter(
    ({ pair }) => pair < 0,
  );
  for (const statement of [...statements, ...additions]) {
    const own: readonly IPoseRow[] = all.filter(
      (row: IPoseRow): boolean => row.statement === statement,
    );
    const missed: readonly IPoseRow[] = own.filter(
      ({ lower, upper }) => lower > 1 || upper < -1,
    );
    const asks = ground.asks.get(statement)!;
    const [ask] = asks;
    if (missed.length === 0 || ask === undefined || asks.length > 1) continue;
    if (ask.type === "values")
      for (const { use, asked } of ask.values) {
        const proof = proveValue(problem, state, missed, use, asked);
        if (proof !== null) found.push({ statement, ...proof });
      }
    else if (ask.type === "measure" && ask.reader.type === "coordinate") {
      const proof = proveValue(
        problem,
        state,
        missed,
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
      if (proof !== null) found.push({ statement, parts: [null], ...proof });
    } else if (
      ask.type === "place" ||
      (ask.type === "hold" &&
      ask.surfaces === null)
    ) {
      const places: readonly IPoseRow[] = own.filter(
        ({ part }) => part !== null && PLACES.includes(part),
      );
      const lacking: IPoseRow | undefined = places.find(
        (row: IPoseRow): boolean => missed.includes(row),
      );
      if (lacking === undefined) continue;
      const [a, b] = ask.type === "place"
        ? [ask.in, ask.frame]
        : [ask.a, ask.b];
      const proof = takeStaged(
        proveSpan(problem, scene, a, b, places, lacking.tolerance),
        findings,
      );
      if (proof !== null)
        found.push({ statement, parts: places.map((
        { part },
      ) => part), ...proof });
    }
  }
  return found;
}
