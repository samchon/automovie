import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_AVERAGE_PARAMETERS } from "../../parameter-resolution/HUMAN_AVERAGE_PARAMETERS";
import { HUMAN_TEST_LEGS as PEOPLE } from "../../test/skin-rig/HUMAN_TEST_LEGS";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanTestLeg } from "../../test/skin-rig/readHumanTestLeg";
import { standHumanTestLeg as legOf } from "../../test/skin-rig/standHumanTestLeg";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** How far the farthest skin of a section stands out from the straight line between two others. */
function bowOf(leg: IHumanLimbTube, middle: number, [from, to]: readonly [number, number], reach: (point: AutoMovieVector3Tuple) => number): number {
  const outAt = (place: number): number => Math.max(...Array.from({ length: 120 }, (_, i) => reach(leg.at(place, 3 * i))));
  const share: number = (middle - from) / (to - from);
  return outAt(middle) - (1 - share) * outAt(from) - share * outAt(to);
}

// Own limits, a tenth of a finger's breadth: a bow or a hollow of 5 mm showed as a band over the knee.
const EVEN: number = 2;

test.each(["woman", "man"] as const)("the thigh of a %s runs down to the kneecap in front without a ledge", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  const bows: readonly number[] = [0.85, 0.905, 0.95].map((middle) => bowOf(leg, middle, [0.8, 1.016], ([, , ahead]) => ahead));
  assert.ok(bows.every((bow) => Math.abs(bow) < EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});

test.each(["woman", "man"] as const)("the thigh of a %s widens from the upper border of the kneecap as surveyed ones do", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  const { stature, lowerThighCircumference }: (typeof PEOPLE)[typeof name] = PEOPLE[name];
  // Source: 377 (23), 409 (30) and 462 (29) mm at the border, 50 and 100 mm over it (Medicina 2024, 60:1860). The border lies 22 mm over the middle.
  for (const [over, more] of [[0, 0], [50, 32], [100, 85]] as const) {
    const place: number = 1.015 - (22 + over) / (0.251 * stature);
    const drawn: number = tapeHumanPoints(Array.from({ length: 120 }, (_, i) => {
      const [left, , ahead]: AutoMovieVector3Tuple = leg.at(place, 3 * i);
      return [left, ahead];
    }));
    // Half of the spread between people.
    assert.ok(Math.abs(drawn - lowerThighCircumference - more) < 15, `${drawn.toFixed(0)} for ${lowerThighCircumference + more} at ${over}`);
  }
});

test.each(["woman", "man"] as const)("the back of the thigh of a %s runs in to the hollow of the knee without a corner", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  // Over 40 mm on each side, below the way on which the skin still comes out of the hip. Own limit for a turn outwards, half of the 1.9 mm
  // at a corner that the picture showed. Inwards the back has to turn, for it comes down 35 mm over 150 and is level in the hollow.
  const bows: readonly number[] = [0.63, 0.66, 0.7, 0.75].map((middle) => bowOf(leg, middle, [middle - 0.1, middle + 0.1], ([, , ahead]) => -ahead));
  assert.ok(bows.every((bow) => bow < EVEN / 2 && bow > -EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});

test.each(["woman", "man"] as const)("behind the knee of a %s lies one hollow between the thigh and the calf", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  const back: readonly number[] = Array.from({ length: 51 }, (_, i) => Math.max(...Array.from({ length: 120 }, (__, k) => -leg.at(0.8 + i / 100, 3 * k)[2])));
  // A ridge stands out from the lowest skin before it and after it. One of 2 mm at the joint showed as a level line above it and one below.
  const ridges: number[] = back.map((one, i) => one - Math.max(Math.min(...back.slice(0, i + 1)), Math.min(...back.slice(i))));
  const most: number = Math.max(...ridges);
  assert.ok(most < 0.5, `${most.toFixed(1)} at ${(0.8 + ridges.indexOf(most) / 100).toFixed(2)}: ${back.filter((_, i) => i % 5 === 0).map((one) => one.toFixed(1)).join(" ")}`);
});

test.each(["female", "male"] as const)("behind the knee of a standing %s the joint does not divide the hollow", (sex): void => {
  const person = drawHumanTestBody(HUMAN_AVERAGE_PARAMETERS[sex], undefined, "leg");
  const { leftUpperLeg, leftLowerLeg, leftFoot } = person.joints;
  const knee: number = leftLowerLeg![1];
  const low: number = knee - 0.3 * (knee - leftFoot![1]);
  const high: number = knee + 0.2 * (leftUpperLeg![1] - knee);
  // Same span and half-millimetre prominence as on upright bones, now in the standing outline.
  let floor: number = Infinity;
  let crest: number = -Infinity;
  for (const { level, back } of readHumanTestLeg(person).sections) {
    if (level < low || level > high) continue;
    const out: number = -back;
    floor = Math.min(floor, out);
    if (out - floor >= 0.5) crest = Math.max(crest, out);
    assert.ok(crest - out < 0.5, `${crest - out} mm above the hollow at ${level}`);
  }
  assert.ok(Number.isFinite(floor));
});

test.each(["woman", "man"] as const)("the inner line of a %s runs from the thigh into the knee without a step", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  // The inner vastus fills this side down to the upper part of the kneecap. The picture showed 12 mm within 40 of height.
  const bows: readonly number[] = [0.65, 0.7, 0.75, 0.8, 0.85, 0.9].map((middle) => bowOf(leg, middle, [middle - 0.1, middle + 0.1], ([left]) => -left));
  assert.ok(bows.every((bow) => Math.abs(bow) < EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});

test.each([["woman", 0.31, 0.323], ["man", 0.304, 0.331]] as const)("the knee of a %s has the surveyed shares of its girth", (name, broad, deep): void => {
  const leg: IHumanLimbTube = legOf(name);
  const points: AutoMovieVector3Tuple[] = Array.from({ length: 120 }, (_, i) => leg.at(1.015, 3 * i));
  const girth: number = PEOPLE[name].kneeCircumference;
  const spans: number[] = [0, 2].map((axis) => Math.max(...points.map((point) => point[axis]!)) - Math.min(...points.map((point) => point[axis]!)));
  // The depth of the survey holds to 0.01 of the girth, and so may the breadth.
  assert.ok(Math.abs(spans[0]! / girth - broad) < 0.01 && Math.abs(spans[1]! / girth - deep) < 0.01, spans.map((span) => (span / girth).toFixed(3)).join(" "));
});

test.each(["woman", "man"] as const)("the outer line of a %s runs from the thigh over the knee to the calf", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  // Over 60 mm on each side, as the picture shows a step.
  const bows: readonly number[] = [0.85, 0.95, 1.05, 1.1, 1.15, 1.2].map((middle) => bowOf(leg, middle, [middle - 0.15, middle + 0.15], ([left]) => left));
  assert.ok(bows.every((bow) => Math.abs(bow) < EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});
