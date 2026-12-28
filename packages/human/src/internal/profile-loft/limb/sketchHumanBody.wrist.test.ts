import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { humanApproximation as within } from "../../test/skin-rig/humanApproximation";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Way between two tapes, in millimetres. */
const STEP: number = 2;
/** Half a millimetre of tape is what the rows of a loft leave between them. */
const ROWS: number = 0.5;
/** Own: a tape that turns by more than this over one step meets an edge round the wrist, millimetres. */
const EDGE: number = 2;

test.each(["averageWoman", "averageMan", "heavyMan", "smallWoman", "child"] as const)(
  "the arm of %s narrows to its wrist once and widens into the hand without an edge", (name): void => {
    const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
    const { point, normal } = HUMAN_MEASURE_PLANES.handCircumference({ joints });
    const knuckles = sketches.arm!.rows.find((row) => row.every((p) => Math.abs(V.dot(V.sub(p, point), normal)) < 1e-8));
    assert.ok(knuckles, "missing row on the hand tape");
    assert.equal(knuckles.length, 42);
    const axis = V.unit(V.sub(joints.leftIndexProximal!, joints.leftLittleProximal!))!;
    const back = V.cross(axis, normal);
    const tape = tapeHumanPoints(knuckles.map((p) => [V.dot(p, axis), V.dot(p, back)]));
    assert.ok(within.size(tape, body.handCircumference), `${tape} for ${body.handCircumference}`);
    const wrist: AutoMovieVector3Tuple = joints.leftHand!;
    const along: AutoMovieVector3Tuple = V.unit(V.sub(wrist, joints.leftLowerArm!))!;
    const side: AutoMovieVector3Tuple = V.unit(V.cross(along, [0, 0, 1]))!;
    const front: AutoMovieVector3Tuple = V.cross(side, along);
    const { rows } = sketches.arm!;
    const girths: number[] = Array.from({ length: 24 }, (_, i) => {
      const height: number = STEP * (i - 22);
      return tapeHumanPoints(rows.slice(1).flatMap((row, r) => row.flatMap((b, k): [number, number][] => {
        const a: AutoMovieVector3Tuple = rows[r]![k]!;
        const [low, high]: [number, number] = [V.dot(V.sub(a, wrist), along) - height, V.dot(V.sub(b, wrist), along) - height];
        if (low < 0 === high < 0) return [];
        const point: AutoMovieVector3Tuple = V.add(a, V.scale(V.sub(b, a), low / (low - high)));
        return [[V.dot(point, side), V.dot(point, front)]];
      })));
    });
    const told: string = girths.map((girth, i) => `${STEP * (i - 22)}: ${girth.toFixed(1)}`).join(", ");
    const least: number = girths.indexOf(Math.min(...girths));
    assert.ok(within.size(girths[least]!, body.wristCircumference), `${body.wristCircumference} for ${told}`);
    girths.slice(1).forEach((girth, i) => assert.ok((i < least ? girths[i]! - girth : girth - girths[i]!) > -ROWS, told));
    girths.slice(2).forEach((girth, i) => assert.ok(Math.abs(girth - 2 * girths[i + 1]! + girths[i]!) < EDGE, told));
  },
);
