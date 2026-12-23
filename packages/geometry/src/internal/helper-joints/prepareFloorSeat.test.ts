import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieHelperBone, IAutoMovieHelperPose, IAutoMovieJointAxes } from "@automovie/interface";

import { prepareFloorSeat } from "./prepareFloorSeat";

/** Flexion turns about +Z. */
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 1, y: 0, z: 0 },
  rotationOrder: "flexion-abduction-twist",
};

function helper(
  bone: IAutoMovieHelperBone["bone"], parent: IAutoMovieHelperBone["parent"], x: number,
): IAutoMovieHelperBone {
  return {
    bone, parent, axes: AXES,
    rest: { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    constraint: { flexion: { min: -90, max: 90 }, abduction: null, twist: null },
  };
}

const posed = (bone: IAutoMovieHelperPose["bone"], flexion: number, x: number): IAutoMovieHelperPose =>
  ({ bone, flexion, abduction: null, twist: null, translation: { x, y: 0, z: 0 } });
const jaw = (flexion: number) => ({ joints: [{ bone: "jaw" as const, flexion, abduction: null, twist: null }] });

/** Compare a seat with a turn about +Z in degrees and a slide. */
function near(seat: ReturnType<ReturnType<typeof prepareFloorSeat>>, degrees: number, x: number, y: number): void {
  const half: number = degrees * Math.PI / 360;
  const { rotation: r, translation: t } = seat;
  for (const [read, want] of [
    [r.x, 0], [r.y, 0], [r.z, Math.sin(half)], [r.w, Math.cos(half)], [t.x, x], [t.y, y], [t.z, 0],
  ] as const) assert.ok(Math.abs(read - want) <= 1e-12, `${read} instead of ${want}`);
}

describe("prepareFloorSeat", (): void => {
  test("turns a bone that carries the floor itself about its own origin", (): void => {
    const seat = prepareFloorSeat({ bones: [], helpers: [helper("tongueRoot", "jaw", 3)] }, "tongueRoot", { jaw: AXES });
    near(seat([], { joints: [] }), 0, 0, 0);
    near(seat([posed("tongueRoot", 40, 5)], jaw(30)), 30, 0, 0);
  });

  test("carries a helper round the bone by its arm and its slide", (): void => {
    const helpers = [helper("tongueBase", "jaw", 1), helper("tongueRoot", "tongueBase", 3)];
    const seat = prepareFloorSeat({ bones: [], helpers }, "tongueRoot", { jaw: AXES });
    near(seat([], { joints: [] }), 0, 0, 0);
    near(seat([posed("tongueBase", 0, 2)], { joints: [] }), 0, 2, 0);
    // The jaw turns the arm of 1 + 2 from +X to +Y. The joint rested at x = 1.
    near(seat([posed("tongueBase", 0, 2)], jaw(90)), 90, -1, 3);
    near(seat([posed("tongueBase", -20, 2)], jaw(90)), 70, -1, 3);
  });

  test("adds the way of every helper between the bone and the floor", (): void => {
    const helpers = [
      helper("tongueBase", "jaw", 1), helper("tongueRoot", "tongueBase", 3), helper("tongueBody", "tongueRoot", 1),
    ];
    const seat = prepareFloorSeat({ bones: [], helpers }, "tongueBody", { jaw: AXES });
    // The base stands at x = 3 and turns the arm of 3 upright. The joint rested at x = 4.
    near(seat([posed("tongueBase", 90, 2)], { joints: [] }), 90, -1, 3);
  });
});
