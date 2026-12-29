import type {
  IAutoMovieRigRelation,
  IAutoMovieStagingReportPair,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { askRigRelations } from "../rig-asking/askRigRelations";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IPairFinding } from "./IPairFinding";
import { collectPairFindings } from "./collectPairFindings";
import { joinPairs } from "./joinPairs";

/**
 * Tell which bodies came too near to each other, which touch as they are stated to, which could
 * not be decided and of which nobody looked at the distance.
 *
 * Every two bodies that exist at one time are a pair, and each body with itself. Two that both
 * never move are left out, because nothing in the staging changes them. What a pair has to
 * keep changes with time, so the time is cut wherever that can change, and each part is read
 * for itself. Declared rig relations that do not vary across time (constant or stationary
 * `apart`/`inside`/`covered` relations) are read once per rig rather than per second.
 *
 * What the last check has read of a pair is taken from there. A stated touch is read here,
 * because the check does not keep when it begins and ends.
 *
 * @param near Whether pairs are told that came near and kept their distance all the same.
 *   Then every pair is read here, up to that distance.
 * @param measured What the last check read of the same movement.
 * @param clearanceFindings Optional collector receiving typed clearance proof/read findings.
 */
export function reportPairs(
  context: IMeasureContext,
  near: boolean,
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
  clearanceFindings?: StagedFinding[],
): readonly IAutoMovieStagingReportPair[] {
  const { motion, staging } = context;
  const { time } = staging.staging.tolerance;
  const collected = collectPairFindings(
    context,
    near,
    measured,
    clearanceFindings,
  );
  const { findings, passages } = collected;
  const rigFindings: IPairFinding[] = [];
  let bodyMoves: readonly boolean[] | undefined;
  for (let body: number = 0; body < staging.bodies.length; ++body) {
    const rig = staging.bodies[body]!.rig;
    const declared: readonly IAutoMovieRigRelation[] | undefined = rig.rig.relations;
    if (!declared || declared.length === 0) continue;
    const exists = motion.bodies[body]!.exists;
    if (exists.length === 0) continue;
    const hasNonCovered: boolean = declared.some((relation) => relation.type !== "covered");
    const isMoving: boolean = hasNonCovered ? (bodyMoves ??= collected.moves)[body] === true : false;
    const checked: readonly IAutoMovieRigRelation[] = isMoving
      ? declared.filter((relation) => relation.type === "covered")
      : declared;
    if (checked.length === 0) continue;
    const asked = askRigRelations(rig, 1024, {
      relations: checked,
      pose: motion.bodies[body]!.still,
    });
    if (!asked.success && clearanceFindings !== undefined) {
      for (const error of asked.errors) clearanceFindings.push(error);
    }
    for (const answer of asked.value) {
      if (answer.passed) continue;
      for (const interval of exists) {
        rigFindings.push({
          a: body,
          b: body,
          statement: -1,
          part: answer.id,
          interval,
          least: answer.missing === null ? -answer.miss : null,
          worst: answer.missing === null ? interval.start : null,
          outcome:
            answer.missing !== null
              ? { type: "untested", missing: answer.missing }
              : {
                  type: "nearest",
                  remains: { value: answer.miss, unit: "m" },
                  against: [],
                },
        });
      }
    }
  }
  return joinPairs([...findings, ...passages, ...rigFindings], time).map(
    ({ a, b, interval, least, outcome, part, statement, worst }) => ({
      a: staging.bodies[a]!.id,
      b: staging.bodies[b]!.id,
      meeting: statement < 0 ? null : staging.statements[statement]!.address,
      least: least === null ? null : { value: least, unit: "m" },
      answer: { interval, part, outcome, worst },
    }),
  );
}
