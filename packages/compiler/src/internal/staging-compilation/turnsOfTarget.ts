import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieResolvedRig, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMissingTurns } from "./IMissingTurns";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITarget } from "./ITarget";
import type { ITimed } from "./ITimed";
import { answerWith } from "./answerWith";
import { findingsOf } from "./findingsOf";
import { isInFlight } from "./isInFlight";
import { missingTurns } from "./missingTurns";
import { placeFinding } from "./placeFinding";
import { stagingFinding } from "./stagingFinding";

/** Part of a turn that rounding takes from the room of a coordinate. */
const ROUNDING: number = 1e-9;

/**
 * Put the whole turns that the goals of a target state into its pose.
 *
 * Only the numbers of coordinates change, each by full circles, so every frame stays where it is.
 * They go into the coordinate with the most room for them, and what it cannot take into the next one.
 * A coordinate that a coupling joins to others keeps its value, because the others would have to turn
 * with it. The goal of the strongest rank is served first, and no later one changes its coordinates.
 *
 * What no coordinate can take is told with its count. In a flight the root takes it, which
 * `turnsOfFlight` reads, and nothing is told.
 *
 * @param movement The movement so far, for frames that no single pose tells.
 * @param from The pose from which the turns count: the last one at which something held the frame.
 * @param pose The pose that was solved for the target.
 */
export function turnsOfTarget(
  timed: ITimed,
  movement: Pick<IMovement, "pieces">,
  { second, statements, open }: Pick<ITarget, "second" | "statements" | "open">,
  from: IAutoMovieResolvedPose,
  pose: IAutoMovieResolvedPose,
): IAutoMovieStagingResult<IAutoMovieResolvedPose, IAutoMovieResolvedPose> {
  const { staging } = timed;
  const findings: IPasses.IFinding[] = [];
  const settled: Set<string> = new Set();
  let turned: IAutoMovieResolvedPose = pose;
  const goals: readonly number[] = [...statements].sort(
    (a, b) => (staging.statements[a]!.rank ?? 0) - (staging.statements[b]!.rank ?? 0) || a - b,
  );
  for (const number of goals) {
    const { statement, frames } = staging.statements[number]!;
    if (statement.type !== "goal" || statement.aim.type !== "frame" || statement.aim.turns === undefined) continue;
    const { turns } = statement.aim;
    const asked: IAutoMovieStagingResult<IMissingTurns> = missingTurns(timed, movement, number, second, from, turned, turns);
    if (!asked.success) {
      findings.push(...findingsOf(asked).map((finding) => placeFinding(staging, number, { ...finding, segments: ["aim", "turns"] })));
      continue;
    }
    const { count, givers } = asked.value;
    const way: 1 | -1 = count < 0 ? -1 : 1;
    let left: number = Math.abs(count);
    const free = givers
      .filter(
        ({ body, coordinate }) =>
          !settled.has(`${body}/${coordinate}`) &&
          open.some((one) => one.body === body && one.coordinates.includes(coordinate)) &&
          !isCoupled(staging.bodies[body]!.rig, coordinate),
      )
      .map((giver) => {
        const { rig } = staging.bodies[giver.body]!;
        const { values } = turned.bodies.find(({ body }) => body === giver.body)!;
        const { least, most } = AutoMovieGeometryRigRoomOperations.roomOf(rig, giver.coordinate, values);
        const value: number = values[giver.coordinate]!;
        const room: number = giver.sign === way ? most - value : value - least;
        return { ...giver, room: Math.max(0, Math.floor(room / 360 + ROUNDING)) };
      })
      .sort((a, b) => (a.room === b.room ? 0 : b.room - a.room));
    for (const { body, coordinate, sign, room } of free) {
      const taken: number = Math.min(left, room);
      if (taken === 0) continue;
      left -= taken;
      turned = {
        bodies: turned.bodies.map((one): IAutoMovieResolvedPose.IBody => {
          if (one.body !== body) return one;
          const values: Float64Array = one.values.slice();
          values[coordinate] = values[coordinate]! + 360 * sign * way * taken;
          return { ...one, values };
        }),
      };
    }
    for (const { body, coordinate } of givers) settled.add(`${body}/${coordinate}`);
    const own = frames[1];
    if (left === 0 || (own?.type === "fixed" && own.body !== -1 && isInFlight(timed, own.body, second))) continue;
    findings.push(
      placeFinding(staging, number, stagingFinding({
        kind: "missed",
        segments: ["aim", "turns", "count"],
        value: way * left,
        expected: `${turns.count} whole turns that the joints can make`,
        reason: `${left} of the turns are missing, because no joint that turns the frame about this axis can go so far. The frame arrives without them.`,
        fix: "Ask for fewer turns, or give the joint that shall make them the range for it.",
      })),
    );
  }
  return answerWith(turned, findings);
}

/** Whether a coordinate and others give each other their values. */
function isCoupled({ couplings }: IAutoMovieResolvedRig, coordinate: number): boolean {
  return couplings.some((coupling): boolean => {
    switch (coupling.type) {
      case "sum":
        return coupling.coordinates.includes(coordinate);
      case "table":
        return coupling.leader === coordinate || coupling.follower === coordinate;
      case "latch":
        return coupling.by === coordinate;
      // Its frames are where they were after a whole turn.
      case "loop":
        return false;
    }
  });
}
