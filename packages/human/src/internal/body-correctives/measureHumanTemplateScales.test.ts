import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { measureHumanTemplateScales } from "./measureHumanTemplateScales";

/** A root, a limb along -Y, its end and a joint that carries nothing. */
const JOINTS = [
  { carrier: "hips", parent: -1, position: [0, 1, 0], rotation: [0, 0, 0, 1] },
  { carrier: "leftUpperLeg", parent: 0, position: [0, 1, 0], rotation: [0, 0, 0, 1] },
  { carrier: "leftLowerLeg", parent: 1, position: [0, 0, 0], rotation: [0, 0, 0, 1] },
  { carrier: "leftFoot", parent: 2, position: [0, -1, 0], rotation: [0, 0, 0, 1] },
] as unknown as IHumanBodyWeightSource.IJoint[];

/** Two rings about the limb: the thigh's at y = 0.5 and the shin's at -0.5. */
const POSITIONS: number[] = [0.5, -0.5].flatMap((y: number): number[] =>
  [[1, 0], [0, 1], [-1, 0], [0, -1]].flatMap(([x, z]): number[] => [0.1 * x!, y, 0.1 * z!]),
);

/** The template laid on a body, each place moved as the body's joints are. */
function lay(
  move: (x: number, y: number, z: number) => number[],
): IHumanBodyTemplateRegistration {
  const moved: number[] = [];
  for (let i: number = 0; i < POSITIONS.length; i += 3)
    moved.push(...move(POSITIONS[i]!, POSITIONS[i + 1]!, POSITIONS[i + 2]!));
  return {
    template: {
      positions: POSITIONS,
      joints: {
        starts: [0, 1, 2, 3, 4, 5, 6, 7, 8],
        slots: [1, 1, 1, 1, 2, 2, 2, 2],
        weights: [1, 1, 1, 1, 1, 1, 1, 1],
      },
    },
    spline: { map: ([x, y, z]: number[]): number[] => move(x!, y!, z!) },
    positions: moved,
  } as unknown as IHumanBodyTemplateRegistration;
}

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((x: number, i: number): void =>
    assert.ok(Math.abs(x - expected[i]!) < 1e-12, `${actual}`),
  );
}

test("a part's correction grows with its thickness and not with its length", (): void => {
  close(measureHumanTemplateScales(JOINTS, lay((x, y, z) => [x, y, z])), [1, 1, 1, 1]);
  // A child: half the thickness and half the length.
  close(measureHumanTemplateScales(JOINTS, lay((x, y, z) => [x / 2, y / 2, z / 2])), [1, 0.5, 0.5, 1]);
  // A long body of the same thickness.
  close(measureHumanTemplateScales(JOINTS, lay((x, y, z) => [x, 3 * y, z])), [1, 1, 1, 1]);
  // A thick thigh over the template's shin.
  close(
    measureHumanTemplateScales(JOINTS, lay((x, y, z) => (y > 0 ? [2 * x, y, 2 * z] : [x, y, z]))),
    [1, 2, 1, 1],
  );
});
