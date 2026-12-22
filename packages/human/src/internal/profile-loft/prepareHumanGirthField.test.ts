import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanGirth } from "./IHumanGirth";
import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanLoftPart } from "./placeHumanLoftPart";
import { prepareHumanGirthField } from "./prepareHumanGirthField";

const joints: IHumanLoftPreset["joints"] = { hips: [0, 900, 0], leg: [90, 800, 0] };
const landmarks = { menton: [0, 1300, 60], tragion: [70, 1400, 0] } as unknown as IHumanLoftPreset["landmarks"];
const LEVELS: readonly number[] = [-300, -200, -100, 0, 100, 200, 300];

/** Level ellipses round an upright line. */
function tube(joint: string, wide: number, deep: number, symmetric?: "around"): IHumanLoftPart {
  const count: number = symmetric ? 33 : 64;
  return {
    path: [{ joint }], front: [0, 0, 1], detail: 5, ...(symmetric && { symmetric }),
    profiles: LEVELS.map((level) => ({
      plane: { type: "placed", origin: [0, level, 0], side: [1, 0, 0], front: [0, 0, 1] },
      points: Array.from({ length: count }, (_, i): readonly [number, number] => {
        const turn: number = Math.PI * i / 32;
        return symmetric ? [wide * Math.sin(turn), deep * Math.cos(turn)] : [wide * Math.cos(turn), deep * Math.sin(turn)];
      }),
    })),
  };
}

const parts: IHumanLoftPreset["parts"] = { trunk: tube("hips", 160, 110, "around"), leg: tube("leg", 70, 70), toe: tube("leg", 10, 10) };
const placed = (part: string, sketch: number): readonly AutoMovieVector3Tuple[] => placeHumanLoftPart(parts[part]!, joints).rows[sketch]!;
const around = (row: readonly AutoMovieVector3Tuple[]): number =>
  row.reduce((sum, p, i) => sum + Math.hypot(...p.map((value, axis) => value - row[(i + 1) % row.length]![axis]!)), 0);
const span = (row: readonly AutoMovieVector3Tuple[], axis: 0 | 2): number =>
  Math.max(...row.map((p) => p[axis])) - Math.min(...row.map((p) => p[axis]));
const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} is not ${expected}`);
const measures = (own: Partial<IAutoMovieHumanBodyMeasures>): IAutoMovieHumanBodyMeasures => own as IAutoMovieHumanBodyMeasures;

const [waist, thigh] = [around(placed("trunk", 3)), around(placed("leg", 2))];
const girths: readonly IHumanGirth[] = [
  { type: "tape", part: "trunk", sketch: 3, measure: "waistCircumference", girth: waist, sides: ["waistBreadth", "waistDepth"] },
  { type: "tape", part: "leg", sketch: 2, measure: "thighCircumference", girth: thigh, still: [-1, 0, 0] },
  { type: "follow", part: "toe", sketch: 0, tape: 1 },
];
const preset = { parts, girths, joints, landmarks };

test("a person of the drawn girths keeps every point, and so does a preset without girths", (): void => {
  const own = prepareHumanGirthField(
    preset, { measures: measures({ waistCircumference: waist, thighCircumference: thigh }), given: {} });
  for (const p of [...placed("trunk", 1), ...placed("leg", 5)])
    own(p).forEach((value, axis) => near(value, p[axis]!, 1e-6));
  const none = prepareHumanGirthField({ parts, joints, landmarks }, { measures: measures({}), given: {} });
  assert.deepEqual(none([1, 2, 3]), [1, 2, 3]);
});

test("each tape reads the person's girth on the carried skin", (): void => {
  const carry = prepareHumanGirthField(
    preset, { measures: measures({ waistCircumference: 1.12 * waist, thighCircumference: 0.9 * thigh }), given: {} });
  const [belt, leg] = [placed("trunk", 3).map(carry), placed("leg", 2).map(carry)];
  near(around(belt), 1.12 * waist, 0.05);
  near(around(leg), 0.9 * thigh, 0.05);
  // An unstated breadth keeps the drawn shape, and the thigh keeps its distance to the other one.
  near(span(belt, 0) / span(belt, 2), 160 / 110, 0.001);
  near(Math.min(...leg.map((p) => p[0])), 20, 0.05);
  // A toe is stretched like its foot.
  const toe = placed("toe", 0).map(carry);
  near(span(toe, 0), 18, 0.05);
  near(span(toe, 2), 18, 0.05);
  // Both sides of the body stay reflections of each other.
  const [left, right] = [carry([70, 640, 30]), carry([-70, 640, 30])];
  near(left[0] + right[0], 0, 1e-6);
  near(left[2] - right[2], 0, 1e-6);
});

test("a stated breadth or depth shapes its level at the same girth", (): void => {
  const person: IAutoMovieHumanBodyMeasures = measures({
    waistCircumference: waist, waistBreadth: 300, waistDepth: 240, thighCircumference: thigh,
  });
  const belt = placed("trunk", 3).map(prepareHumanGirthField(preset, { measures: person, given: { waistBreadth: 300 } }));
  near(around(belt), waist, 0.05);
  near(span(belt, 0) / span(belt, 2), 300 / 240, 0.001);
});

test("a skin that was moved first still ends at the person's girths and landmarks", (): void => {
  const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [1.1 * x, y - 15, z + 8];
  const carry = prepareHumanGirthField(preset, {
    measures: measures({ waistCircumference: 1.05 * waist, thighCircumference: thigh }), given: {},
    places: { menton: [0, 1290, 70], tragion: [74, 1392, 5] },
  }, move);
  const own = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => carry(move(point));
  near(around(placed("trunk", 3).map(own)), 1.05 * waist, 0.05);
  // The side that stays keeps its drawn place, whatever moved the skin before.
  near(Math.min(...placed("leg", 2).map((p) => own(p)[0])), 20, 0.05);
  own(landmarks.menton).forEach((value, axis) => near(value, [0, 1290, 70][axis]!, 1e-6));
  own(landmarks.tragion).forEach((value, axis) => near(value, [74, 1392, 5][axis]!, 1e-6));
  own([-70, 1400, 0]).forEach((value, axis) => near(value, [-74, 1392, 5][axis]!, 1e-6));
});

test("a girth on a part that the preset does not have is refused", (): void => {
  const lost: readonly IHumanGirth[] = [{ type: "follow", part: "tail", sketch: 0, tape: 0 }];
  assert.throws(() => prepareHumanGirthField({ ...preset, girths: lost }, { measures: measures({}), given: {} }), /tail/u);
});
