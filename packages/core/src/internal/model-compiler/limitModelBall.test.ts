import { nclose } from "@automovie/config";
import type {
  IAutoMovieAngleRange,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { axisAngle } from "../rotation/quaternion/axisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { angleBetween } from "../vectors/vector3/angleBetween";
import { limitModelBall } from "./limitModelBall";

const LATERAL: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** A bone's direction, degrees from straight down toward the front. */
function bone(degrees: number): IAutoMovieVector3 {
  const angle: number = (degrees * Math.PI) / 180;
  return { x: 0, y: -Math.cos(angle), z: Math.sin(angle) };
}

function flex(direction: IAutoMovieVector3, degrees: number): IAutoMovieVector3 {
  return rotateVector(axisAngle(LATERAL, degrees), direction);
}

/** The angle between a bone and the one above it, 180 degrees when straight. */
function included(upper: IAutoMovieVector3, lower: IAutoMovieVector3): number {
  return 180 - (angleBetween(upper, lower) * 180) / Math.PI;
}

function expectRange(
  { min, max }: IAutoMovieAngleRange,
  least: number,
  greatest: number,
): void {
  assert.ok(nclose(min, least, 1e-9), `${min} is not ${least}`);
  assert.ok(nclose(max, greatest, 1e-9), `${max} is not ${greatest}`);
}

describe("limitModelBall", () => {
  it("closes the bones to the measured angles on either side", () => {
    for (const [side, upper, lower] of [
      ["caudal", bone(20), bone(-15)],
      ["cranial", bone(-15), bone(30)],
    ] as const) {
      const { min, max } = limitModelBall(
        { type: "included", side, flexion: 40, extension: 160 },
        LATERAL,
        lower,
        upper,
      );
      const [closed, straight] = side === "caudal" ? [max, min] : [min, max];
      assert.ok(nclose(included(upper, flex(lower, closed)), 40, 1e-9));
      assert.ok(nclose(included(upper, flex(lower, straight)), 160, 1e-9));
      // Flexion carries the bone's end to the side that closes.
      assert.equal(flex(lower, closed).z < lower.z, side === "caudal");
    }
  });

  it("leaves an extension nobody measured open", () => {
    expectRange(
      limitModelBall(
        { type: "included", side: "caudal", flexion: 35 },
        LATERAL,
        bone(0),
        bone(0),
      ),
      -180,
      145,
    );
  });

  it("stops a bone where the other rig stops it", () => {
    const own: number = 25;
    const range: IAutoMovieAngleRange = { min: -30, max: 50 };
    const here = limitModelBall(
      { type: "rig", range, bone: -10 },
      LATERAL,
      bone(own),
      null,
    );
    const stops = (degrees: number): number =>
      angleBetween(flex(bone(-10), degrees), flex(bone(own), degrees + 35));
    expectRange(here, -180, 85);
    assert.ok(nclose(stops(50), 0, 1e-7));
  });

  it("moves with the bend between two bones and not with both at once", () => {
    const rig = (upper: number, lower: number): IAutoMovieAngleRange =>
      limitModelBall(
        {
          type: "rig",
          range: { min: -15, max: 100 },
          bone: { ahead: 0.02, down: 0.02 },
          parent: 20,
        },
        LATERAL,
        bone(lower),
        bone(upper),
      );
    expectRange(rig(20, 45), -15, 100);
    expectRange(rig(-30, -5), -15, 100);
    expectRange(rig(20, 35), -25, 90);
  });

  it("opens a side that ends before the rest", () => {
    expectRange(
      limitModelBall(
        { type: "rig", range: { min: -20, max: 10 }, bone: 30 },
        LATERAL,
        bone(0),
        null,
      ),
      -50,
      180,
    );
  });

  it("refuses a limit between bones without a bone above, and a tilted view", () => {
    const limit = { type: "included", side: "caudal", flexion: 30 } as const;
    assert.throws(
      () => limitModelBall(limit, LATERAL, bone(0), null),
      /rides no ball joint/,
    );
    assert.throws(
      () => limitModelBall(limit, { x: 1, y: 0.1, z: 0 }, bone(0), bone(0)),
      /must be level/,
    );
  });
});
