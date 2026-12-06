import type { AutoMovieVector3Tuple, IAutoMovieHumanChainRings, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralHip } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnBody } from "../neutral-turn/humanNeutralTurnBody";
import { humanNeutralHipDerive } from "./humanNeutralHipDerive";

const TOLERANCE: number = 1e-12;
const HIP: AutoMovieVector3Tuple = [0, 900, 100];

describe("humanNeutralHipDerive", () => {
  test("hangs the thigh plumb with no resting abduction without the leg's skin", () => {
    const body = humanNeutralTurnBody([thigh("leftUpperLeg", 20, 1)]);
    const out: IAutoMovieHumanNeutralHip.IOutput = humanNeutralHipDerive(body, [], "left");
    assert.equal(out.resting, 0);
    near(humanSkeletonMathRotate(out.turn, along(20, 1)), [0, -1, 0]);
  });

  test("abducts the thigh to the first scan step whose inner skin clears the median plane", () => {
    // The thigh is bound 20 degrees out from a hip 100 mm off the midline. Its inner skin,
    // 150 mm from its axis from 200 mm down, crosses the median plane until
    // 100 + 200 sin(a) - 150 cos(a) >= 0, at a = 36.87 - 23.58 = 13.29 degrees: the scan's
    // quarter-degree steps first clear at 13.5.
    const body = humanNeutralTurnBody([thigh("leftUpperLeg", 20, 1)]);
    const out: IAutoMovieHumanNeutralHip.IOutput = humanNeutralHipDerive(body, [leg("left", 20, 1)], "left");
    assert.equal(out.resting, 13.5);
    near(humanSkeletonMathRotate(out.turn, along(20, 1)), along(13.5, 1));
  });

  test("mirrors the scan for the right leg", () => {
    const body = humanNeutralTurnBody([thigh("rightUpperLeg", 20, -1)]);
    const out: IAutoMovieHumanNeutralHip.IOutput = humanNeutralHipDerive(body, [leg("right", 20, -1)], "right");
    assert.equal(out.resting, 13.5);
    near(humanSkeletonMathRotate(out.turn, along(20, -1)), along(13.5, -1));
  });
});

/** The thigh's direction abducted by degrees, toward s z. */
function along(degrees: number, s: number): AutoMovieVector3Tuple {
  const a: number = (degrees * Math.PI) / 180;
  return [0, -Math.cos(a), s * Math.sin(a)];
}

function thigh(bone: string, degrees: number, s: number): IAutoMovieHumanJointCentres.IJoint {
  const d: AutoMovieVector3Tuple = along(degrees, s);
  return {
    bone,
    parent: null,
    position: [HIP[0], HIP[1], s * HIP[2]],
    toward: [d[0] * 400, HIP[1] + d[1] * 400, s * HIP[2] + d[2] * 400],
    tip: null,
    radius: 80,
  };
}

/**
 * Rings at 200 and 400 mm down the bound thigh, then the top ring at the hip: four points each,
 * outer and inner 150 mm off the axis in the frontal plane, front and back 150 mm along x.
 */
function leg(side: "left" | "right", degrees: number, s: number): IAutoMovieHumanChainRings {
  const d: AutoMovieVector3Tuple = along(degrees, s);
  const a: number = (degrees * Math.PI) / 180;
  const outer: AutoMovieVector3Tuple = [0, 150 * Math.sin(a), 150 * s * Math.cos(a)];
  const offsets: AutoMovieVector3Tuple[] = [outer, [150, 0, 0], [0, -outer[1], -outer[2]], [-150, 0, 0]];
  const hip: AutoMovieVector3Tuple = [HIP[0], HIP[1], s * HIP[2]];
  const points: number[] = [];
  for (const t of [200, 400, 0])
    for (const offset of offsets) points.push(hip[0] + d[0] * t + offset[0], hip[1] + d[1] * t + offset[1], hip[2] + d[2] * t + offset[2]);
  return { chain: `leg.${side}`, phases: 4, stations: [1, 2, 3], points };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
