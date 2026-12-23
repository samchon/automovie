import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { sketchHumanBody } from "./sketchHumanBody";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

const JOINTS: Readonly<Record<string, AutoMovieVector3Tuple>> = {
  hips: [0, 900, 0], spine: [0, 1010, 10], chest: [0, 1140, -10], neck: [0, 1390, -10], atlas: [0, 1490, 20],
  leftShoulder: [20, 1410, 0], leftUpperArm: [160, 1360, -20], leftLowerArm: [290, 1130, -20], leftHand: [380, 920, 30],
  leftUpperLeg: [85, 880, 0], leftLowerLeg: [90, 480, 0], leftFoot: [90, 80, -20],
};

/** A round tube of level sketches between two heights. */
function round([x, y, z]: AutoMovieVector3Tuple, top: number, radius: number): ISketch {
  return {
    detail: 5, end: [x, y + 1.3 * top, z],
    rows: [0, 0.5, 1].map((share) => Array.from({ length: 24 }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / 24;
      return [x + radius * Math.cos(turn), y + share * top, z + radius * Math.sin(turn)];
    })),
  };
}

const TABLES: Readonly<Record<"head" | "hand" | "foot", ISketch>> = {
  head: round([0, 1400, 0], 200, 52), hand: round([385, 905, 34], -80, 25), foot: round([90, 70, -20], -40, 35),
};

describe.each(Object.entries({ F1: F1_PARAMETERS, "average woman": F_AVERAGE_PARAMETERS, "average man": M_AVERAGE_PARAMETERS }))(
  "the sketches of %s", (_, parameters): void => {
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(parameters);
    const { trunk, arm, leg, head } = sketchHumanBody(JOINTS, body, TABLES);

    test("lie close together", (): void => {
      // The last rows of a limb belong to the given hand or foot. Bare sketches lie 13 mm apart at most. A join and a dive may each add as much again.
      for (const rows of [trunk.rows, arm.rows.slice(0, -3), leg.rows.slice(0, -3)])
        rows.slice(1).forEach((row, i): void => row.forEach((point, k) =>
          assert.ok(V.norm(V.sub(point, rows[i]![k]!)) < 39, `row ${i + 1}, point ${k}`)));
    });

    test("reflect the left side of the trunk on the right", (): void => {
      for (const row of trunk.rows)
        row.forEach(([x, y, z], i): void => {
          const [mx, my, mz] = row[(row.length - i) % row.length]!;
          assert.ok(Math.abs(x + mx) + Math.abs(y - my) + Math.abs(z - mz) < 1e-9);
        });
    });

    test("go on into the hand, the foot and the head", (): void => {
      assert.deepEqual(arm.rows.slice(-3), TABLES.hand.rows);
      assert.deepEqual(leg.rows.slice(-3), TABLES.foot.rows);
      assert.deepEqual([arm.end, leg.end], [TABLES.hand.end, TABLES.foot.end]);
      // The head above the skull's joint stays, and its root moves onto the neck.
      assert.deepEqual(head.rows[2], TABLES.head.rows[2]);
      assert.notDeepEqual(head.rows[0], TABLES.head.rows[0]);
    });
  },
);

test("a missing joint is refused", (): void => {
  const { leftLowerArm: _, ...rest } = JOINTS;
  assert.throws(() => sketchHumanBody(rest, humanBodyAnatomyResolve(F1_PARAMETERS), TABLES), /leftLowerArm/);
});
