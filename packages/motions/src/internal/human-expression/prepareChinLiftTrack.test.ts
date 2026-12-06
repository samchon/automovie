import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { motionClock } from "../phase-clock/motionClock";
import { readAuthoredHumanPhases } from "../phase-clock/readAuthoredHumanPhases";
import { prepareChinLiftTrack } from "./prepareChinLiftTrack";

function gesturePhases(
  prepare: number,
  strokeStart: number,
  retract: number,
  end: number,
): IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant> {
  return readAuthoredHumanPhases(
    motionClock(end, [
      { name: "prepare", time: prepare },
      { name: "ready", time: prepare },
      { name: "strokeStart", time: strokeStart },
      { name: "stroke", time: (strokeStart + retract) / 2 },
      { name: "strokeEnd", time: retract },
      { name: "retract", time: retract },
      { name: "relax", time: retract },
    ]),
    { aliases: [], silent: [], uses: [] },
  );
}

describe("prepareChinLiftTrack", () => {
  test("builds an additive head extension track that holds from strokeStart to retract, scales linearly with extent, and returns to zero", () => {
    const phases = gesturePhases(0.2, 0.6, 1.1, 1.5);
    const half: IAutoMovieMotionHumanPreparedJoint | undefined = prepareChinLiftTrack(
      phases,
      0.5,
    );
    const full: IAutoMovieMotionHumanPreparedJoint | undefined = prepareChinLiftTrack(
      phases,
      1.0,
    );
    assert.ok(half !== undefined && full !== undefined);
    assert.equal(full.bone, "head");
    assert.equal(full.blend, "add");
    assert.equal(full.start, 0.2);
    assert.equal(full.end, 1.5);

    const evalHalf = AutoMovieEngineMotionKeyCurve.prepareEvaluate(half.angles);
    const evalFull = AutoMovieEngineMotionKeyCurve.prepareEvaluate(full.angles);

    assert.ok(Math.abs(evalFull(0.2)[0]!) <= 1e-12);
    assert.ok(Math.abs(evalFull(1.5)[0]!) <= 1e-12);
    // Head extension is negative on the flexion/extension axis and scales linearly with extent.
    const peakFull: number = evalFull(0.6)[0]!;
    const heldFull: number = evalFull(1.1)[0]!;
    const peakHalf: number = evalHalf(0.6)[0]!;
    assert.ok(peakFull < -10);
    assert.ok(Math.abs(peakFull - heldFull) <= 1e-12);
    assert.ok(Math.abs(peakFull - 2 * peakHalf) <= 1e-12);
    assert.ok(Math.abs(evalFull(0.85)[1]!) <= 1e-12);
    assert.ok(Math.abs(evalFull(0.85)[2]!) <= 1e-12);
  });

  test("returns undefined when instants are disordered or the return window collapses below 1e-12 s", () => {
    const disordered = {
      end: 1,
      time: (instant: IAutoMovieMotionHumanGesture.Instant): number =>
        instant === "prepare" ? 0.8 : instant === "strokeStart" ? 0.4 : 0.9,
    } as IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>;
    assert.equal(prepareChinLiftTrack(disordered, 1), undefined);

    const subPicosecondReturn = gesturePhases(0.1, 0.4, 1 - 1e-13, 1);
    assert.equal(prepareChinLiftTrack(subPicosecondReturn, 1), undefined);
  });
});
