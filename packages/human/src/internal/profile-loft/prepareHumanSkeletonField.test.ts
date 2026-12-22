import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { prepareHumanSkeletonField } from "./prepareHumanSkeletonField";

const joints: IHumanLoftPreset["joints"] = { hip: [90, 900, 0], knee: [90, 480, 0], ankle: [90, 80, 0] };

/** Round sections across a line of rig points. */
function limb(path: IHumanLoftPart["path"], radius: number): IHumanLoftPart {
  return {
    path, front: [0, 0, 1], detail: 5,
    profiles: path.slice(1).flatMap((_, segment) => [0.05, 0.35, 0.65, 0.95].map((fraction) => ({
      plane: { type: "across" as const, segment, fraction },
      points: Array.from({ length: 16 }, (__, i): readonly [number, number] =>
        [radius * Math.cos(Math.PI * i / 8), radius * Math.sin(Math.PI * i / 8)]),
    }))),
  };
}
const nail: IHumanLoftPart = {
  path: [{ joint: "ankle" }], front: [0, 0, 1], detail: 1,
  profiles: [0, 1, 2].map((z) => ({
    plane: { type: "placed", origin: [0, 0, z], side: [1, 0, 0], front: [0, 1, 0] },
    points: [[1, 0], [0, 1], [-1, 0], [0, -1]],
  })),
};
const parts: IHumanLoftPreset["parts"] = { leg: limb([{ joint: "hip" }, { joint: "knee" }, { joint: "ankle" }], 50), nail };
const near = (actual: readonly number[], expected: readonly number[], tolerance: number): void =>
  actual.forEach((value, axis) => assert.ok(Math.abs(value - expected[axis]!) < tolerance, `${actual} is not ${expected}`));

test("the drawn skeleton keeps every point and a moved one takes all of them along", (): void => {
  const own = prepareHumanSkeletonField({ parts, joints }, joints);
  const moved = prepareHumanSkeletonField({ parts, joints }, Object.fromEntries(
    Object.entries(joints).map(([name, [x, y, z]]) => [name, [x, y + 30, z - 12]])));
  for (const point of [[140, 700, 0], [90, 200, 50], [0, 900, 40], [-60, 300, 10]] as AutoMovieVector3Tuple[]) {
    near(own(point), point, 1e-9);
    near(moved(point), [point[0], point[1] + 30, point[2] - 12], 1e-9);
  }
});

test("a longer bone stretches its own skin along the bone alone", (): void => {
  const carry = prepareHumanSkeletonField({ parts, joints }, { ...joints, ankle: [90, 40, 0] });
  // 220 of the 440 millimetres of the longer shin.
  near(carry([140, 280, 0]), [140, 260, 0], 1);
  near(carry([90, 700, 50]), [90, 700, 50], 1);
});

test("a turned bone turns its skin with it, and the right side reflects the left one", (): void => {
  const carry = prepareHumanSkeletonField({ parts, joints }, { hip: [90, 900, 0], knee: [90, 480, 0], ankle: [90, 480, 400] });
  // A shin that points forward has its back below it.
  near(carry([90, 280, -50]), [90, 430, 200], 3);
  for (const point of [[140, 700, 5], [70, 300, -45], [90, 480, 60]] as AutoMovieVector3Tuple[]) {
    const [x, y, z] = carry(point);
    near(carry([-point[0], point[1], point[2]]), [-x, y, z], 1e-9);
  }
});

test("the tip beyond the last joint goes on like the bone before it", (): void => {
  const digit: IHumanLoftPreset["parts"] = {
    toe: limb([{ joint: "hip" }, { joint: "knee" }, { joint: "knee", offset: [0, -40, 0] }], 10),
  };
  const carry = prepareHumanSkeletonField({ parts: digit, joints }, { ...joints, knee: [90, 900, 420] });
  near(carry([90, 442, 0]), [90, 900, 458], 1);
});

test("parts about single joints move with the first of them", (): void => {
  const carry = prepareHumanSkeletonField({ parts: { nail }, joints }, { ...joints, ankle: [93, 76, 5] });
  near(carry([10, 20, 30]), [13, 16, 35], 1e-9);
});
