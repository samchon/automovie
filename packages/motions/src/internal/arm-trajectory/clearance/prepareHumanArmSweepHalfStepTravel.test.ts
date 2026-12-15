import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { prepareHumanArmSweepHalfStepPoint } from "./prepareHumanArmSweepHalfStepPoint";
import { prepareHumanArmSweepHalfStepTravel } from "./prepareHumanArmSweepHalfStepTravel";

test("takes the farthest displacement of the current link through intermediate frames", (): void => {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    fixture.setup(motionHumanBody("m-average"), "right");
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, [0, 1 / 8]);
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = [frame, frame, frame];
  const travel: ReturnType<typeof prepareHumanArmSweepHalfStepTravel> =
    prepareHumanArmSweepHalfStepTravel(
      frames, 0, [1, 2], frames.map(prepareHumanArmSweepHalfStepPoint),
    );
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const first: number = HUMAN_ARM_SURFACE_PROBE;
  function placed(wrist: number, reversed: boolean): IAutoMovieMotionHumanArmGeometry.IPlaced {
    const point: IAutoMovieVector3 = fixture.point(wrist);
    const probes: [IAutoMovieVector3, number][] = Array.from(
      { length: first },
      (): [IAutoMovieVector3, number] => [point, 0],
    );
    Object.defineProperty(probes, 0, {
      get(): never { throw new Error("A surface link read an axis probe"); },
    });
    if (!reversed) probes.push([point, 0], [fixture.point(wrist + 1 / 8), 0]);
    return {
      probes, wrist: point, shoulder: point, elbow: point,
      upper: identity, lower: identity,
      hand: reversed ? { ...identity, y: 1, w: 0 } : identity,
    };
  }
  // The middle frame omits the surface probes. Reconstructing them from
  // the hand's half turn puts the second at -3/8, half a metre from 1/8.
  const arm: IAutoMovieMotionHumanArmGeometry.IPlaced[] =
    [placed(0, false), placed(-1 / 4, true), placed(1 / 8, false)];
  assert.equal(travel.probes(arm, [first]), 1 / 4);
  assert.equal(travel.probes(arm, [first, first + 1]), 1 / 2);
  assert.equal(travel.probes(arm, []), 0);
});
