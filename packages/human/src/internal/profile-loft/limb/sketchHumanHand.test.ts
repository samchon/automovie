import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Mean girth and standard deviation of the middle and the end joint of each finger, women then men, mm.
 *
 * @reference T. M. Greiner, "Hand anthropometry of U.S. Army personnel", NATICK/TR-92/011, 1991: digits 2 to 5 of 1,304 women and 1,003 men, whose hands have mean girths of 186.5 and 213.3 mm.
 */
const FINGERS = {
  index: { name: "Index", girths: [[[61.2, 2], [50.8, 1.6]], [[68.4, 1.8], [57.4, 1.6]]] },
  middle: { name: "Middle", girths: [[[61.3, 1.9], [50.9, 1.7]], [[69.6, 2], [57.8, 1.6]]] },
  ring: { name: "Ring", girths: [[[57.4, 1.9], [46.8, 1.6]], [[64.9, 1.9], [53.8, 1.3]]] },
  pinky: { name: "Little", girths: [[[50.6, 1.7], [42.5, 1.5]], [[57.8, 1.8], [49.2, 1.6]]] },
} as const;

/** Tape round a digit across the bones that meet in a joint. */
function tape({ rows }: IHumanSkinSketch, [from, joint, to]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]): number {
  const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joint, from))!, AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(to, joint))!))!;
  const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))!;
  const front: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(side, axis);
  const cut: [number, number][] = rows.slice(1).flatMap((row, i) => row.flatMap((b, j): [number, number][] => {
    const a: AutoMovieVector3Tuple = rows[i]![j]!;
    const [low, high]: [number, number] = [AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(a, joint), axis), AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(b, joint), axis)];
    if (low < 0 === high < 0) return [];
    const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), low / (low - high)));
    return [[AutoMovieGeometrySolidVector.dot(point, side), AutoMovieGeometrySolidVector.dot(point, front)]];
  }));
  return tapeHumanPoints(cut);
}

test.each(["averageWoman", "averageMan"] as const)(
  "the fingers of %s are as thick as those of the survey", (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const joints = humanCanonicalJointsOf(params);
    const body = humanBodyAnatomyResolve(params);
    const { digits } = sketchHumanHand(joints, body, []);
    const off: string[] = Object.entries(FINGERS).flatMap(([digit, { name: bone, girths }]) => {
      const [first, second, third]: AutoMovieVector3Tuple[] =
        ["Proximal", "Intermediate", "Distal"].map((joint) => joints[`left${bone}${joint}`]!);
      const tip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(third!, AutoMovieGeometrySolidVector.sub(third!, second!));
      return ([[first!, second!, third!], [second!, third!, tip]] as const).flatMap((way, i) => {
        const [mean, deviation]: readonly [number, number] = girths[body.sex === "female" ? 0 : 1][i]!;
        const drawn: number = tape(digits[digit]!, way);
        return Math.abs(drawn - mean) > deviation ? [`${digit} ${i ? "end" : "middle"} joint ${mean}, drawn ${drawn.toFixed(1)}`] : [];
      });
    });
    assert.deepEqual(off, []);
  },
);
