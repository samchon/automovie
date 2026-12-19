import assert from "node:assert/strict";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieMotionHumanWater,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanSwimming,
  AutoMovieMotionHumanVerdicts,
} from "../../../index";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareImmersed } from "./prepareImmersed";

function immersivePosture(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanSwimImmersed,
): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 1, y: 0.4, z: 3 },
    yaw: 90,
    pitch: params.stroke === undefined ? -90 : 90,
    roll: 0,
    joints: body.relaxed,
    limbs: {},
  };
}

async function outcome(
  params: IAutoMovieMotionHumanSwimImmersed,
  changes: Partial<motionActionContext.IOptions> = {},
): Promise<{
  body: IAutoMovieMotionHumanBody;
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>;
  result: IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  >;
}> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, params, {
    posture: immersivePosture(body, params),
    base: { kind: "immersed" },
    supports: [],
    ...changes,
  });
  return {
    body,
    context,
    result: AutoMovieMotionHumanSwimming.immersed(context),
  };
}

async function immersed(
  params: IAutoMovieMotionHumanSwimImmersed,
  changes: Partial<motionActionContext.IOptions> = {},
): Promise<{
  body: IAutoMovieMotionHumanBody;
  motion: IAutoMovieMotionHumanPrepared;
  read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead>;
}> {
  const { body, result } = await outcome(params, changes);
  const motion = requireMotionValue(result);
  return {
    body,
    motion,
    read: AutoMovieMotionHumanEvaluator.prepareRead(body, motion),
  };
}

describe("prepareImmersed", () => {
  test("floats a still body at its buoyant trim and ends immersed", async () => {
    const { motion, read } = await immersed({
      water: { surface: 0.6 },
      duration: 1,
    });
    const origin = read(0, []).root;
    assert.deepEqual(read(1, []).root, origin);
    assert.equal(motion.ends?.kind, "immersed");
  });

  test("coasts head first under drag and inherits the entry velocity when speed is absent", async () => {
    const speed = 1.2;
    const fast = await immersed({
      water: { surface: 0.6 },
      duration: 1,
      speed,
    });
    const fastStart = fast.read(0, []).root;
    const fastEnd = fast.read(1, []).root;
    assert.ok(fastEnd.x < fastStart.x - 1e-3);
    const inherited = await immersed(
      { water: { surface: 0.6 }, duration: 1 },
      { velocity: { x: -speed, y: 0, z: 0 } },
    );
    assert.deepEqual(inherited.read(1, []).root, fastEnd);
    const slower = await immersed({
      water: { surface: 0.6 },
      duration: 1,
      speed: speed / 2,
    });
    assert.ok(slower.read(1, []).root.x > fastEnd.x);
  });

  test("drives a self-clear breaststroke from rest at fixed trim", async () => {
    const { body, read } = await immersed({
      water: { surface: 0.6 },
      duration: 1,
      stroke: "breaststroke",
    });
    const first = read(0, []);
    const last = read(1, []);
    assert.ok(Math.abs(last.root.x - first.root.x) > 1e-3);
    assert.equal(last.root.y, first.root.y);
    assert.equal(last.root.z, first.root.z);
    const tangle = AutoMovieMotionHumanVerdicts.prepareTangle(body);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    for (const time of [0, 0.13, 0.25, 0.5, 0.75, 1]) {
      const posed = read(time, []);
      const bones = body.poseResolution.resolveMap(display(posed));
      for (const pair of tangle(bones))
        assert.ok(
          pair.depth <= AutoMovieCoreFilmTolerance.SELF,
          `${pair.a} in ${pair.b} by ${pair.depth} at ${time} s`,
        );
    }
  });

  test("refuses occupied hands, invalid speed, duration and water density", async () => {
    const hand = readMotionFinding(
      (await outcome(
        { water: { surface: 0.6 }, duration: 1 },
        { holds: { right: "cup" } },
      )).result,
    );
    assert.deepEqual([hand.kind, hand.axis], ["affordance", "rightHand"]);
    const support = readMotionFinding(
      (await outcome(
        { water: { surface: 0.6 }, duration: 1 },
        {
          supports: [{
            part: "rightHand",
            kind: "plant",
            support: { kind: "ground" },
          }],
        },
      )).result,
    );
    assert.deepEqual([support.kind, support.axis], ["affordance", "rightHand"]);
    for (const [params, axis] of [
      [{ water: { surface: 0.6 }, duration: 1, speed: -1 }, "speed"],
      [{ water: { surface: 0.6 }, duration: 1, speed: 0.5, stroke: "breaststroke" }, "speed"],
      [{ water: { surface: 0.6, density: 0 }, duration: 1 }, "water.density"],
    ] as const) {
      const finding = readMotionFinding((await outcome(params)).result);
      assert.equal(finding.axis, axis);
    }
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const direct = prepareImmersed(
      motionActionContext(body, {}, { base: { kind: "immersed" }, supports: [] }),
      { end: 1, time: () => 1 },
      { water: { surface: 0.6 }, start: "start", end: "end" },
    );
    const duration = readMotionFinding(direct);
    assert.deepEqual([duration.kind, duration.axis], ["parameter", "duration"]);
  });

  test("brakes an entering body uniformly to rest under stop", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {}, {
      posture: {
        root: { x: 0, y: 2, z: 0 },
        yaw: 0,
        pitch: 180,
        roll: 0,
        joints: body.relaxed,
        limbs: {},
      },
      base: { kind: "standing" },
      supports: [],
      velocity: { x: 0, y: -8, z: 0 },
    });
    const phases = {
      end: 1,
      time: (instant: "start" | "end"): number => (instant === "end" ? 1 : 0),
    };
    const props: IAutoMovieMotionHumanWater.IImmersed<"start" | "end"> = {
      water: { surface: 0 },
      start: "start",
      end: "end",
      stop: true,
    };
    const part = requireMotionValue(prepareImmersed(context, phases, props));
    const track = part.tracks.find(
      (entry): entry is IAutoMovieMotionHumanPreparedPosture =>
        entry.type === "posture",
    );
    assert.ok(track !== undefined);
    const root = (t: number) => track.read(t).root;
    assert.equal(root(0).y, 2);
    // x(t) = 2 - 8 t (1 - 0.5 t): at 0.5 s, 2 - 3 = -1; at 1 s, 2 - 4 = -2.
    assert.ok(Math.abs(root(0.5).y - -1) < 1e-12);
    assert.ok(Math.abs(root(1).y - -2) < 1e-12);
    assert.equal(part.ends?.kind, "immersed");
  });
});
