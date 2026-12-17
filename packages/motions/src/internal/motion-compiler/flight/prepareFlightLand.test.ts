import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareFlightLand } from "./prepareFlightLand";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const SPEED: number = 0.8;

describe("prepareFlightLand", () => {
  test("the body keeps its falling speed at the touch and sinks over both feet before it rests", async () => {
    const { context, phases } = await fixture();
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareFlightLand(context, phases, { time: "start", end: "end" }, "operands[0]"),
    );
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const read = (t: number): IAutoMovieVector3 => track.read(t).root;
    const step: number = 1e-4;
    assert.ok(Math.abs((read(step).y - read(0).y) / step + SPEED) < 0.002);
    assert.ok(read(0.1).y < read(0).y);
    assert.ok(Math.abs((read(1).y - read(1 - step).y) / step) < 0.002);
    assert.deepEqual(
      landed.contacts.map(({ part }) => part).sort(),
      ["leftFoot", "rightFoot"],
    );
    assert.equal(landed.ends?.kind, "standing");
    assert.equal(
      landed.events.find(({ name }): boolean => name === "touchdown")?.time,
      0,
    );
  });

  test("a drifting body lands on one foot without a jump in velocity and stops over it", async () => {
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(
      await BODY,
      {},
    ).entry.posture;
    const { context, phases } = await fixture({
      velocity: { x: 0, y: -SPEED, z: 0.4 },
      posture: {
        ...standing,
        joints: {
          ...standing.joints,
          rightUpperLeg: [40, 0, 0],
          rightLowerLeg: [80, 0, 0],
        },
        limbs: { leftLeg: standing.limbs.leftLeg! },
      },
    });
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareFlightLand(
        context,
        phases,
        { time: "start", end: "end", feet: "left" },
        "operands[0]",
      ),
    );
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const read = (t: number): IAutoMovieVector3 => track.read(t).root;
    const step: number = 1e-4;
    assert.ok(Math.abs((read(step).y - read(0).y) / step + SPEED) < 0.002);
    assert.ok(Math.abs((read(step).z - read(0).z) / step - 0.4) < 0.002);
    const sole: IAutoMovieVector3 = track.read(1).limbs.leftLeg!.point as IAutoMovieVector3;
    assert.ok(Math.abs(read(1).x - sole.x) < 0.02);
    assert.deepEqual(landed.contacts.map(({ part }) => part), ["leftFoot"]);
  });

  test("a landing that has no method refuses at its own field", async () => {
    const { context, phases } = await fixture();
    const refusals: (string | undefined)[] = [
      prepareFlightLand(
        context,
        phases,
        { time: "start", end: "end", feet: "leftFirst" },
        "operands[1]",
      ),
      prepareFlightLand(
        context,
        phases,
        {
          time: "start",
          end: "end",
          give: { type: "cushion", frequency: 2, travel: 0.3 },
        },
        "operands[1]",
      ),
    ].map((result) => readMotionFinding(result).axis);
    assert.deepEqual(refusals, [
      "operands[1].props.feet",
      "operands[1].props.give",
    ]);
  });

  test("a rest before the touchdown refuses", async () => {
    const { context, phases } = await fixture();
    const refused: ReturnType<typeof prepareFlightLand> = prepareFlightLand(
      context,
      phases,
      { time: "end", end: "start" },
      "operands[0]",
    );
    assert.equal(readMotionFinding(refused).axis, "operands[0].props.end");
  });
});

/** A body that falls upright onto the floor with one second to recover. */
async function fixture(
  entry: {
    readonly velocity: IAutoMovieVector3;
    readonly posture?: IAutoMovieMotionHumanPosture;
  } = { velocity: { x: 0, y: -SPEED, z: 0 } },
): Promise<{
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<"start" | "end" | "land">;
}> {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await BODY,
    {},
    { base: { kind: "airborne" }, ...entry },
  );
  return {
    context,
    phases: requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "land", length: 1, fixed: true, event: false }],
      }),
    ),
  };
}
