import type { IAutoMovieDirectionOpen, IAutoMovieMotionInterval, IAutoMovieRig, IAutoMovieStagingAddition } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { stepsToRaise } from "./stepsToRaise";

/** The hold lasts longer than the shake, or it begins in the middle of it. */
test.each([
  { from: "begin", joined: true },
  { from: "middle", joined: false },
] as const)("a led tip waits for the tool that is held to it from the $from on: $joined", ({ from, joined }): void => {
  const open: IAutoMovieDirectionOpen = { type: "open" };
  function lift(id: string, body: string, part: string): IAutoMovieStagingAddition {
    return {
      type: "addition", id, during: spanOf(atMoment("begin"), atMoment("finish")), ramp: 0,
      law: { type: "wave", period: 4, sines: [{ amplitude: 0.02, phase: 0 }] },
      on: [{ type: "frame", frame: onBody(body, part), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 } }],
    };
  }
  function tool(id: string): IAutoMovieRig {
    // Three hinges let the follower meet the guide by itself, so each of both has a step of its own.
    const rig: IAutoMovieRig = createReachRig(id, ["y", "x", "x"], 0.5, -30);
    return { ...rig, sites: [...(rig.sites ?? []), { id: "elbow", surface: { type: "point" }, on: { type: "link", id: "h0Link", frame: TRIAL_ORIGIN } }] };
  }
  withTimed({
    ...TRIAL_SETTING, id: "paired", end: atMoment("finish"),
    bodies: ["guide", "follower", "apart"].map((id) => placeBody(id, tool(id), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("middle", 2), momentAt("finish", 4),
      meetAt("clasp", spanOf(atMoment(from), atMoment("finish")), onBody("guide", "tip"), onBody("follower", "tip"), {
        hold: { turnX: open, turnY: open, turnZ: open }, lead: 1,
      }),
      lift("shake", "guide", "tip"), lift("nod", "guide", "elbow"), lift("alone", "apart", "tip"),
    ],
  }, (timed): void => {
    const interval: IAutoMovieMotionInterval = { start: 0, end: 4 };
    const ids: readonly string[] = ["shake", "nod", "alone"];
    const raises: ReturnType<typeof stepsToRaise> = stepsToRaise(timed, [], ids.map((id) => ({
      addition: timed.staging.statements.findIndex(({ statement }) => statement.id === id), target: 0,
      move: standCurve("place", [0, 0, 0], interval), turn: standCurve("place", [0, 0, 0], interval),
    })));
    function stepsOf(...bodies: readonly number[]): readonly number[] {
      return timed.steps.flatMap(({ stretches }, index) => (stretches.some(({ body }) => bodies.includes(body)) ? [index] : []));
    }
    function told(id: string): readonly number[] {
      const addition: number = timed.staging.statements.findIndex(({ statement }) => statement.id === id);
      return [...new Set(raises.filter(({ frame }) => frame.addition === addition).flatMap(({ steps }) => steps))];
    }
    const evidence: string = JSON.stringify({ steps: timed.steps.map(({ stretches }) => stretches), raises: raises.map(({ frame, steps }) => [frame.addition, steps]) });
    const guide: readonly number[] = joined ? stepsOf(0, 1) : stepsOf(0);
    assert.ok(stepsOf(1).some((one) => !stepsOf(0).includes(one)), evidence);
    assert.deepEqual(told("shake"), guide, evidence);
    // The elbow is held by nothing. It moves the same body, so both are led by one pose.
    assert.deepEqual(told("nod"), guide, evidence);
    assert.deepEqual(told("alone"), stepsOf(2), evidence);
  });
});
