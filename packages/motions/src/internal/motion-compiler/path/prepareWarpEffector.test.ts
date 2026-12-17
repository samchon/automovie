import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartWarpEffector,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { goalAtEntry } from "../../reach/goalAtEntry";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareWarpEffector } from "./prepareWarpEffector";

type Instant = "start" | "lead" | "move" | "hold" | "end";
type Props = IAutoMovieMotionHumanPartWarpEffector<Instant>["props"];

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** The warp opens at `OPEN` and lands at `LAND` on a clock of one second. */
const OPEN: number = 0.25;
const LAND: number = 0.75;

describe("prepareWarpEffector", () => {
  test("the wrist leaves its path at the opening, lands on the target and stays", async () => {
    const context = raised(await BODY);
    const from: IAutoMovieVector3 = wrist(context, undefined, OPEN);
    const to: IAutoMovieVector3 = AutoMovieCoreVector3.add(from, {
      x: 0.06, y: 0.05, z: 0.08,
    });
    const part = requireMotionValue(
      prepareWarpEffector(context, clock(context), aimedAt(to), "operands[0]"),
    );
    near(wrist(context, part, OPEN), from, 1e-4);
    near(wrist(context, part, LAND), to, 1e-4);
    near(wrist(context, part, 0.9), to, 1e-3);
    // Between them the wrist only ever approaches the target.
    let left: number = Infinity;
    for (let t: number = OPEN; t <= LAND; t += 0.05) {
      const rest: number = AutoMovieCoreVector3.distance(
        wrist(context, part, t), to,
      );
      assert.ok(rest <= left + 1e-3, `the wrist turns back at ${t} s`);
      left = rest;
    }
  });

  test("a masked axis keeps its authored height", async () => {
    const context = raised(await BODY);
    const from: IAutoMovieVector3 = wrist(context, undefined, OPEN);
    const part = requireMotionValue(prepareWarpEffector(context, clock(context), {
      ...aimedAt(AutoMovieCoreVector3.add(from, { x: 0.05, y: 0.1, z: 0.05 })),
      mask: { translation: { x: 1, y: 0, z: 1 } },
    }, "operands[0]"));
    near(
      wrist(context, part, LAND),
      AutoMovieCoreVector3.add(from, { x: 0.05, y: 0, z: 0.05 }),
      1e-4,
    );
  });

  test("a target beyond the arm is refused on the target", async () => {
    const context = raised(await BODY);
    const finding = readMotionFinding(prepareWarpEffector(
      context,
      clock(context),
      aimedAt({ x: 0, y: 1.2, z: 3 }),
      "operands[0]",
    ));
    assert.equal(finding.kind, "reach");
  });

  test("a landing no later than the opening is refused", async () => {
    const context = raised(await BODY);
    const finding = readMotionFinding(prepareWarpEffector(
      context,
      clock(context),
      { ...aimedAt({ x: 0, y: 1, z: 0.3 }), start: "hold", time: "move" },
      "operands[0]",
    ));
    assert.equal(finding.axis, "operands[0].props.time");
  });

  test("a weight outside none to all of the warp is refused where it stands", async () => {
    const context = raised(await BODY);
    for (const y of [-0.1, 1.5, NaN])
      assert.equal(readMotionFinding(prepareWarpEffector(context, clock(context), {
        ...aimedAt({ x: 0, y: 1, z: 0.3 }),
        mask: { translation: { x: 1, y, z: 1 } },
      }, "operands[0]")).axis, "operands[0].props.mask.translation.y");
  });

  test("the landing wrist and the track beneath share one delayed sample", async () => {
    type SiteReader = ReturnType<
      NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>
    >;
    const context = motionActionContext(await BODY, {}, { offset: 2 });
    const goal: IHumanLimbKey["goal"] = goalAtEntry(context, "rightArm", "right");
    const warning: IAutoMovieMotionError = toHumanMotionError({
      kind: "reach", axis: "rail", value: 2.625,
      reason: "the handle approaches the rail stop", fix: "shorten the stroke",
    }, 2.625, undefined, "warning");
    const samples: number[] = [];
    const reader: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "panel", frame: ORIGIN, points: {} },
      frame: (): IAutoMovieRigidTransform => ORIGIN,
      prepareSite: (): SiteReader => (film: number): ReturnType<SiteReader> => {
        samples.push(film);
        return {
          success: true,
          value: ORIGIN,
          ...(film === 2.625 ? { warnings: [warning] } : {}),
        };
      },
    };
    const result = prepareWarpEffector({
      ...context,
      prop: (): IAutoMovieMotionHumanPropReader => reader,
      beneath: [prepareHumanPart({
        tracks: [held(context, goal, { input: "rail", frame: ORIGIN })],
        inputs: [{
          name: "rail", delay: 0.125,
          target: { type: "site", entity: "panel", site: "handle" },
        }],
      })],
    }, clock(context), aimedAt(goal.point), "operands[0]");
    assert.equal(result.success, true);
    assert.deepEqual(result.warnings, [warning]);
    assert.equal(
      samples.filter((film: number): boolean => film === 2.625).length, 1,
    );
  });
});

/** The right wrist held in the world before the chest, where it can move. */
function raised(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanActionContext {
  const context = motionActionContext(body, {});
  const goal: IHumanLimbKey["goal"] = goalAtEntry(context, "rightArm", "right");
  return {
    ...context,
    beneath: [prepareHumanPart({ tracks: [held(context, {
      ...goal,
      point: AutoMovieCoreVector3.add(goal.point, { x: 0, y: 0.2, z: 0.2 }),
    })] })],
  };
}

/** One arm held at a goal for the whole second. */
function held(
  context: IAutoMovieMotionHumanActionContext,
  goal: IHumanLimbKey["goal"],
  on: { input?: string; frame?: IAutoMovieRigidTransform } = {},
): IAutoMovieMotionHumanPreparedLimb {
  return requireMotionValue(prepareHumanLimbTrackResult({
    start: 0, end: 1, body: context.body, limb: "rightArm", command: "warpEffector",
    ...(on.input === undefined ? {} : { input: on.input }),
    keys: [0, 1].map((time: number): IHumanLimbKey => ({
      type: "stop", time, goal, pose: context.entry.pose,
      ...(on.frame === undefined ? {} : { frame: on.frame }),
    })),
  }));
}

function aimedAt(position: IAutoMovieVector3): Props {
  return {
    start: "move",
    time: "hold",
    effector: { type: "hand", side: "right", surface: "wrist" },
    target: {
      type: "world",
      transform: { position, rotation: ORIGIN.rotation },
    },
  };
}

function clock(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPhases<Instant> {
  return requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
    phases: [
      { name: "lead", length: OPEN, fixed: true },
      { name: "move", length: LAND - OPEN, fixed: true },
      { name: "hold", length: 1 - LAND, fixed: true },
    ],
  }));
}

/** Where the right wrist is displayed, with the warp laid when given. */
function wrist(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart | undefined,
  time: number,
): IAutoMovieVector3 {
  const posture = requireMotionValue(prepareHumanBeneathObservation({
    ...context,
    beneath: [...(context.beneath ?? []), ...(part === undefined ? [] : [part])],
  })(time));
  const bones: IAutoMovieResolvedBones = context.body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(context.body)(posture),
  );
  return bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
}

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  tolerance: number,
): void {
  const miss: number = AutoMovieCoreVector3.distance(actual, expected);
  assert.ok(miss <= tolerance, `the wrist is ${miss} m off`);
}
