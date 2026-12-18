import assert from "node:assert/strict";
import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../index";
import { AutoMovieMotionHumanAerial } from "../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { prepareReadHumanEntry } from "../human-performance-reading/prepareReadHumanEntry";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

test("a jump lands on its feet, so the landing enters the root the push released", async (): Promise<void> => {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const state: HumanPerformanceState = new HumanPerformanceState({
    seed: "aerial-jump",
    performers: [performer],
    props: [],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "jump",
      template: AutoMovieMotionHumanAerial.jump,
      params: { apex: 0.3, push: 0.5 },
    }).play({
      name: "land",
      template: AutoMovieMotionHumanAerial.land,
      params: { recover: 0.6 },
    }).node,
  });
  const jump: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  const takeoff: number = jump.offset + jump.motion.events.find((event) => event.name === "takeoff")!.time;
  const touchdown: number = jump.offset + jump.motion.end;
  const root = (t: number): number => jump.composed.read(t, undefined, undefined, t).posture.root.y;
  // A push with the heels raised releases the root above standing; feet that
  // land as they left bring it down to that height again.
  assert.ok(root(takeoff) > 0.01, `the push releases the root at ${root(takeoff)} m`);
  assert.ok(
    Math.abs(root(touchdown) - root(takeoff)) < 1e-6,
    `the root lands at ${root(touchdown)} m, released at ${root(takeoff)} m`,
  );
  assert.ok(root((takeoff + touchdown) / 2) > root(takeoff), "the flight does not rise");
  const entry: IAutoMovieMotionHumanEntryState = prepareReadHumanEntry(state.people[0]!, jump)(touchdown);
  assert.ok(
    Math.abs(entry.pose.root!.translation.y - entry.posture.root.y) < 1e-6,
    `the landing enters a pose at ${entry.pose.root!.translation.y} m and a posture at ${entry.posture.root.y} m`,
  );
});
