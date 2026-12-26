import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanTrunk } from "./IHumanTrunk";
import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanTrunk } from "./layHumanTrunk";
import { layHumanTrunkWay } from "./layHumanTrunkWay";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { readHumanHip } from "./readHumanHip";
import { sketchHumanBody } from "./sketchHumanBody";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

const JOINTS: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(F1_PARAMETERS);

/** A round tube of level sketches in place of the head. */
const HEAD: ISketch = {
  detail: 5, start: [0, 1420, -10], end: [0, 1700, 10],
  rows: [1430, 1530, 1630].map((height) => Array.from({ length: 24 }, (_, i): AutoMovieVector3Tuple => {
    const turn: number = 2 * Math.PI * i / 24;
    return [52 * Math.cos(turn), height, 52 * Math.sin(turn)];
  })),
};

describe.each(Object.entries({ F1: F1_PARAMETERS, "average woman": F_AVERAGE_PARAMETERS, "average man": M_AVERAGE_PARAMETERS }))(
  "the sketches of %s", (_, parameters): void => {
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(parameters);
    const sketches: Readonly<Record<string, ISketch>> = sketchHumanBody(JOINTS, body, layHumanTrunk(JOINTS, body), HEAD);
    const { trunk, arm, leg, head } = sketches as Readonly<Record<"trunk" | "arm" | "leg" | "head", ISketch>>;

    test("lie close together", (): void => {
      // Bare sketches lie 13 mm apart at most. A join and a dive may each add as much again.
      for (const { rows } of [trunk, arm, leg])
        rows.slice(1).forEach((row, i): void => row.forEach((point, k) =>
          assert.ok(V.norm(V.sub(point, rows[i]![k]!)) < 39, `row ${i + 1}, point ${k}`)));
    });

    test("have the hip that was asked for", (): void => {
      const level: number = frameHumanLimb([
        ...layHumanTrunkWay(JOINTS.hips!, JOINTS.neck!), placeHumanNeckMiddle(JOINTS.neck!, JOINTS.atlas!),
      ], [0, 0, 1])(
        HUMAN_TRUNK_FORM.swellings.buttock!.place).origin[1];
      const read: number = readHumanHip(level, [trunk.rows, leg.rows])[0];
      assert.ok(Math.abs(read - body.hipCircumference) < 0.5, `${read} is not ${body.hipCircumference}`);
    });

    test("reflect the left side of the trunk on the right", (): void => {
      for (const row of trunk.rows)
        row.forEach(([x, y, z], i): void => {
          const [mx, my, mz] = row[(row.length - i) % row.length]!;
          assert.ok(Math.abs(x + mx) + Math.abs(y - my) + Math.abs(z - mz) < 1e-9);
        });
    });

    test("hold the joints of the hand and the foot within the skin's bounds", (): void => {
      const held: Readonly<Record<string, string>> = {
        arm: "leftHand", thumb: "leftThumbDistal", pinky: "leftLittleDistal",
        foot: "leftFoot", bigtoe: "leftHalluxDistal", littletoe: "leftToe5Intermediate",
      };
      for (const [part, name] of Object.entries(held)) for (const axis of [0, 2] as const) {
        const places: number[] = sketches[part]!.rows.flat().map((point) => point[axis]);
        assert.ok(Math.min(...places) < JOINTS[name]![axis] && JOINTS[name]![axis] < Math.max(...places), `${name} in ${part}`);
      }
    });

    test("give every digit a nail and stand on the floor", (): void => {
      for (const name of ["thumb", "index", "middle", "ring", "pinky", "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"])
        assert.ok(sketches[name] && sketches[`${name}Nail`], name);
      const sole: number = Math.min(...sketches.foot!.rows.flat().map(([, up]) => up));
      assert.ok(Math.abs(sole) < 8, `The sole lies at ${sole}`);
    });

    test("pass into the head", (): void => {
      // The head above the skull's joint stays, and its root moves onto the neck.
      assert.deepEqual(head.rows[2], HEAD.rows[2]);
      assert.notDeepEqual(head.rows[0], HEAD.rows[0]);
    });
  },
);

test("a right limb of its own is drawn from its own joints", (): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const LIFT: number = 6;
  const raised: Record<string, AutoMovieVector3Tuple> = Object.fromEntries(Object.entries(JOINTS).map(([name, [x, y, z]]) =>
    [name, name === "rightHand" ? [x, y + LIFT, z] : [x, y, z]]));
  const laid: IHumanTrunk = layHumanTrunk(JOINTS, body);
  const [same, own]: Readonly<Record<string, ISketch>>[] = [JOINTS, raised].map((joints) => sketchHumanBody(joints, body, laid, HEAD));
  assert.ok(Object.keys(same!).every((name) => !name.endsWith(".right")));
  assert.deepEqual(own!.arm, same!.arm);
  const top = ({ rows }: ISketch): number => Math.max(...rows.flat().filter(([x]) => x > JOINTS.leftHand![0] - 20).map(([, y]) => y));
  assert.ok(top(own!["arm.right"]!) > top(same!.arm!) + LIFT / 2);
  // The legs keep their joints, so the trunk stays the same.
  assert.deepEqual(own!.trunk, same!.trunk);
});

test("a ring finger with a girth of its own is drawn on its own hand alone", (): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const laid: IHumanTrunk = layHumanTrunk(JOINTS, body);
  const [even, uneven, both]: Readonly<Record<string, ISketch>>[] = [
    { left: {}, right: {} }, { left: {}, right: { ringFingerGirth: 62 } }, { left: { ringFingerGirth: 62 }, right: { ringFingerGirth: 62 } },
  ].map((fingers) => sketchHumanBody(JOINTS, body, laid, HEAD, [], fingers));
  assert.deepEqual(uneven!.ring, even!.ring);
  assert.deepEqual(uneven!["index.right"], even!.index);
  assert.notDeepEqual(uneven!["ring.right"], even!.ring);
  // Equal hands need one drawing.
  assert.ok(Object.keys(both!).every((name) => !name.endsWith(".right")));
  assert.deepEqual(both!.ring, uneven!["ring.right"]);
});

test("a missing joint is refused", (): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const laid: IHumanTrunk = layHumanTrunk(JOINTS, body);
  for (const name of ["leftLowerArm", "leftRingDistal", "leftToe4Proximal"]) {
    const { [name]: _, ...rest } = JOINTS;
    assert.throws(() => sketchHumanBody(rest, body, laid, HEAD), new RegExp(name, "u"));
  }
});
