import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "@automovie/motions";

import { assert, test } from "../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { preparePaceHumanMotion } from "../action-placement/preparePaceHumanMotion";
import { prepareFrame as prepareHandFrame } from "../hand-placement/human-hand/prepareFrame";
import { WAVE_TRANSPORT_SPEED } from "../human-gesture/human-gesture-stroke/WAVE_TRANSPORT_SPEED";
import { gesturePrepareStroke } from "./gesturePrepareStroke";

/** A gesture's stroke bound at its natural phases and the bones it displays at a second. */
async function stroke(params: IAutoMovieMotionHumanGesture.IParams): Promise<{
  body: IAutoMovieMotionHumanBody;
  motion: IAutoMovieMotionHumanPrepared;
  event: (name: string) => number;
  bones: (seconds: number) => IAutoMovieResolvedBones;
}> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, params);
  const { motion } = preparePaceHumanMotion((paced) => {
    const prepared: IAutoMovieMotionHumanGesture.IPreparedStroke = gesturePrepareStroke(paced, params);
    return AutoMovieMotionHumanAuthoring.prepare(paced, {
      phases: { ...prepared.phases, events: () => [] },
      base: prepared.bind(prepared.phases).part,
      parts: [],
    });
  })(context);
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = motionActionContext.prepareDisplay(body);
  return {
    body,
    motion,
    event: (name: string): number => motion.events.find((event) => event.name === name)!.time,
    bones: (seconds: number): IAutoMovieResolvedBones =>
      display(read(seconds, [], undefined, context.entry.posture)).bones,
  };
}

/** The fastest a bone travels between successive samples over a span, m/s. */
function peak(bones: (seconds: number) => IAutoMovieResolvedBones, bone: number, from: number, to: number): number {
  const step: number = 1 / 240;
  let fastest: number = 0;
  let before: IAutoMovieVector3 = bones(from)[bone]!.worldPosition;
  for (let k: number = 1; from + k * step <= to + 1e-9; ++k) {
    const after: IAutoMovieVector3 = bones(from + k * step)[bone]!.worldPosition;
    fastest = Math.max(fastest, AutoMovieEngineVector3.distance(before, after) / step);
    before = after;
  }
  return fastest;
}

for (const side of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[])
  test(`carries the ${side} hand to and from its wave within the transport rate around a 1.2 s stroke`, async () => {
    const { motion, event, bones } = await stroke({
      kind: "wave",
      hand: side,
      ...(side === "left" ? { manner: { variation: 0.75, consistency: 0.25 } } : {}),
    });
    const start: number = event("strokeStart");
    assert.ok(Math.abs(event("strokeEnd") - start - 1.2) <= 1e-9);
    for (const bone of [`${side}LowerArm`, `${side}Hand`] as const) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      assert.ok(peak(bones, index, 0, start) <= WAVE_TRANSPORT_SPEED, `${bone} rising`);
      assert.ok(peak(bones, index, event("retract"), motion.end) <= WAVE_TRANSPORT_SPEED, `${bone} returning`);
    }
  });

for (const side of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[])
  test(`holds the ${side} stop palm forward at the displayed shoulder's height`, async () => {
    const { body, event, bones } = await stroke({ kind: "stopPalm", hand: side });
    // Three quarters through the stroke, the palm is placed.
    const shown: IAutoMovieResolvedBones = bones(event("strokeStart") + 0.75 * (event("strokeEnd") - event("strokeStart")));
    const palm = prepareHandFrame(body, side, "palm", "flat")(shown);
    const shoulder: IAutoMovieVector3 = shown[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
    assert.ok(Math.abs(palm.point.y - shoulder.y) <= 0.01, `${palm.point.y} against ${shoulder.y}`);
    assert.ok(palm.normal.z > 0.98, `${palm.normal.z}`);
  });
