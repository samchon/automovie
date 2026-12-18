import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartWarpRoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanRootTrack } from "../../prepared-tracks/prepareHumanRootTrack";
import { goalAtEntry } from "../../reach/goalAtEntry";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { readHumanPostureRootFrame } from "../../reference-frames/readHumanPostureRootFrame";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareWarpRoot } from "./prepareWarpRoot";

type Instant = "start" | "lead" | "move" | "hold" | "end";
type Props = IAutoMovieMotionHumanPartWarpRoot<Instant>["props"];

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** The warp opens at `OPEN` and lands at `LAND` on a clock of one second. */
const OPEN: number = 0.25;
const LAND: number = 0.75;

describe("prepareWarpRoot", () => {
  test("a moving body lands on the target in place and heading", async () => {
    const context = gliding(await BODY);
    const before = root(context, undefined, OPEN);
    const landing = root(context, undefined, LAND);
    const to: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      landing.position, { x: 0.3, y: 0, z: 0.2 },
    );
    const part = requireMotionValue(
      prepareWarpRoot(context, clock(context), landingOn(to, 40), "operands[0]"),
    );
    near(root(context, part, OPEN).position, before.position, 1e-4);
    const landed = root(context, part, LAND);
    near(landed.position, to, 1e-4);
    const facing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      landed.rotation, { x: 0, y: 0, z: 1 },
    );
    near(facing, {
      x: Math.sin((40 * Math.PI) / 180), y: 0, z: Math.cos((40 * Math.PI) / 180),
    }, 1e-4);
    // After the landing the authored motion goes on from the new place.
    near(
      AutoMovieCoreVector3.subtract(root(context, part, 0.9).position, to),
      AutoMovieCoreVector3.subtract(
        root(context, undefined, 0.9).position, landing.position,
      ),
      2e-3,
    );
  });

  test("a named point of the body lands on the target", async () => {
    const context = gliding(await BODY);
    const head = bone(context, undefined, LAND, "head");
    const to: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      head.worldPosition, { x: 0.2, y: 0, z: 0.1 },
    );
    const part = requireMotionValue(prepareWarpRoot(context, clock(context), {
      ...landingOn(to, 0),
      point: { type: "link", entity: context.subject, link: "head" },
      mask: { rotation: 0 },
    }, "operands[0]"));
    near(bone(context, part, LAND, "head").worldPosition, to, 1e-3);
  });

  test("a hand held in the world moves with the body", async () => {
    const context = holding(gliding(await BODY));
    const still = bone(context, undefined, LAND, "rightHand").worldPosition;
    const landing = root(context, undefined, LAND).position;
    const shift: IAutoMovieVector3 = { x: 0.3, y: 0, z: 0.2 };
    const part = requireMotionValue(prepareWarpRoot(context, clock(context), {
      ...landingOn(AutoMovieCoreVector3.add(landing, shift), 0),
      mask: { rotation: 0 },
    }, "operands[0]"));
    near(
      bone(context, part, LAND, "rightHand").worldPosition,
      AutoMovieCoreVector3.add(still, shift),
      1e-3,
    );
  });

  test("a hand that bears as the window opens keeps its place", async () => {
    const open = holding(gliding(await BODY));
    const context: IAutoMovieMotionHumanActionContext = {
      ...open,
      beneath: [...open.beneath!, prepareHumanPart({
        tracks: [],
        contacts: [{
          part: "rightHand", kind: "bear", start: 0, end: 1,
          support: { kind: "ground" },
        }],
      })],
    };
    const still = bone(context, undefined, LAND, "rightHand").worldPosition;
    const landing = root(context, undefined, LAND).position;
    const part = requireMotionValue(prepareWarpRoot(context, clock(context), {
      ...landingOn(
        AutoMovieCoreVector3.add(landing, { x: 0.02, y: 0, z: 0.02 }), 0,
      ),
      mask: { rotation: 0 },
    }, "operands[0]"));
    near(bone(context, part, LAND, "rightHand").worldPosition, still, 1e-3);
  });

  test("a turn slower than the travel it lands with is refused", async () => {
    const context = gliding(await BODY);
    for (const rotationRate of [0.5, NaN, Infinity])
      assert.equal(readMotionFinding(prepareWarpRoot(context, clock(context), {
        ...landingOn({ x: 0, y: 1, z: 0.3 }, 0),
        mask: { rotationRate },
      }, "operands[0]")).axis, "operands[0].props.mask.rotationRate");
  });

  test("a skewed body waits where the authored body waits", async () => {
    const context = gliding(await BODY, 0.5);
    const landing = root(context, undefined, LAND);
    const part = requireMotionValue(prepareWarpRoot(context, clock(context), {
      ...landingOn(
        AutoMovieCoreVector3.add(landing.position, { x: 0.2, y: 0, z: 0 }), 0,
      ),
      mode: "skew",
      mask: { rotation: 0 },
    }, "operands[0]"));
    // Every metre of the way is gone by 0.5 s, so the correction is too.
    near(
      root(context, part, 0.6).position, root(context, part, LAND).position, 1e-3,
    );
  });
});

/** A body carried 0.1 m ahead over the clock's second, or until it waits. */
function gliding(
  body: IAutoMovieMotionHumanBody,
  wait: number = 1,
): IAutoMovieMotionHumanActionContext {
  const context = motionActionContext(body, {});
  const { position, rotation } = readHumanPostureRootFrame(context.entry.posture);
  return {
    ...context,
    beneath: [prepareHumanPart({ tracks: [prepareHumanRootTrack({
      start: 0,
      end: 1,
      position: [...new Set([0, wait, 1])].map((time: number) => ({
        type: "stop" as const,
        time,
        value: AutoMovieCoreVector3.add(position, {
          x: 0, y: 0, z: 0.1 * Math.min(1, time / wait),
        }),
      })),
      rotation: [{ type: "stop", time: 0, value: rotation }],
    })] })],
  };
}

/** The same body with its right wrist held at one place of the world. */
function holding(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanActionContext {
  const goal: IHumanLimbKey["goal"] = goalAtEntry(context, "rightArm", "right");
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(
    prepareHumanLimbTrackResult({
      start: 0, end: 1, body: context.body, limb: "rightArm", command: "warpRoot",
      keys: [0, 1].map((time: number): IHumanLimbKey => ({
        type: "stop",
        time,
        goal: {
          ...goal,
          point: AutoMovieCoreVector3.add(goal.point, { x: 0, y: 0.2, z: 0.2 }),
        },
        pose: context.entry.pose,
      })),
    }),
  );
  return {
    ...context,
    beneath: [...context.beneath!, prepareHumanPart({ tracks: [track] })],
  };
}

function landingOn(position: IAutoMovieVector3, yaw: number): Props {
  return {
    start: "move",
    time: "hold",
    target: {
      type: "world",
      transform: {
        position,
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle(
          { x: 0, y: 1, z: 0 },
        )(yaw),
      },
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

/** The posture displayed at a second, with the warp laid when given. */
function shown(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart | undefined,
  time: number,
): IAutoMovieMotionHumanPosture {
  return requireMotionValue(prepareHumanBeneathObservation({
    ...context,
    beneath: [...(context.beneath ?? []), ...(part === undefined ? [] : [part])],
  })(time));
}

function root(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart | undefined,
  time: number,
): ReturnType<typeof readHumanPostureRootFrame> {
  return readHumanPostureRootFrame(shown(context, part, time));
}

function bone(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart | undefined,
  time: number,
  name: AutoMovieHumanoidBone,
): IAutoMovieResolvedBone {
  return context.body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(context.body)(
      shown(context, part, time),
    ),
  )[AutoMovieCoreBoneIndex[name]]!;
}

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  tolerance: number,
): void {
  const miss: number = AutoMovieCoreVector3.distance(actual, expected);
  assert.ok(miss <= tolerance, `it is ${miss} m off`);
}
