import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { HUMAN_AVERAGE_PARAMETERS } from "../../parameter-resolution/HUMAN_AVERAGE_PARAMETERS";
import { HUMAN_TEST_LEGS } from "../../test/skin-rig/HUMAN_TEST_LEGS";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanTestLeg } from "../../test/skin-rig/readHumanTestLeg";
import { standHumanTestLeg } from "../../test/skin-rig/standHumanTestLeg";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { measureHumanLimb } from "./measureHumanLimb";
import { placeHumanHeight } from "./placeHumanHeight";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { tapeHumanPoints } from "./tapeHumanPoints";

test.each([false, true])("the knee tape lets the sides descend to the hollow with reflection %s", (even): void => {
  // Isolate the knee landmark on circular sections. A half breadth
  // falling by 20 and recovering by 4 on equal spans has a natural
  // tangent of -8 at the tape. A breadth minimum there would be level.
  const knee: IHumanLimbForm.IStation | undefined = HUMAN_LEG_FORM.stations.find(({ girth }) => girth.kneeCircumference === 1);
  assert.ok(knee);
  const radii: number[] = [80, 60, 64];
  const draw = (marked: boolean): IHumanLimbSkin => {
    const stations: IHumanLimbForm.IStation[] = radii.map((_, place) => ({
      girth: {}, ...(place === 1 && marked && knee), place, ratio: 1, square: 0, side: 0, front: 0,
    }));
    return shapeHumanLimb({
      stations, swellings: {},
      reach: { from: 0, root: 0, to: 2, depth: 0, ...(even && { even: true as const }) },
    }, radii, {});
  };
  const joint: IHumanLimbSkin = draw(true);
  const plain: IHumanLimbSkin = draw(false);
  for (const turn of [0, 180]) {
    for (const [place, width] of radii.entries())
      assert.ok(Math.abs(joint.radius(place, turn) - width) < 1e-9);
    assert.ok(plain.radius(1.25, turn) > 60);
    assert.ok(joint.radius(1.25, turn) < 60);
    if (!even) {
      // The cubic on the second span has no curvature at its far end.
      // Its departure of -8 and change of +4 give 60 - 8t + 18t² - 6t³.
      assert.ok(Math.abs(joint.radius(1.25, turn) - 59.03125) < 1e-9);
    }
  }
});

test.each(["woman", "man"] as const)("signed leg response at fixed knee and calf planes of a synthetic %s", (name) => {
  const body = HUMAN_TEST_LEGS[name];
  // Stature and the upright bones are fixed. Never follow the maximum
  // as the edited section moves up or down relative to the tape.
  const read = (leg: IHumanLimbTube, place: number) => tapeHumanPoints(
    Array.from({ length: 360 }, (_, degree) => {
      const [left, , ahead] = leg.at(place, degree);
      return [left, ahead];
    }),
  );
  const levels = { kneeCircumference: 1.015, calfCircumference: 1.311 };
  const baseline = standHumanTestLeg(body);
  for (const measure of ["kneeCircumference", "calfCircumference"] as const) {
    const distant = measure === "kneeCircumference" ? "calfCircumference" : "kneeCircumference";
    const here = read(baseline, levels[measure]);
    const there = read(baseline, levels[distant]);
    for (const delta of [-4, 4, -2, 2, -1, 1, 0]) {
      const leg = standHumanTestLeg({ ...body, [measure]: body[measure] + delta });
      const change = read(leg, levels[measure]) - here;
      const elsewhere = read(leg, levels[distant]) - there;
      // Each of the two independent reads has a 0.01 mm tape budget.
      assert.ok(Math.abs(change - delta) <= 0.02, `${measure} ${delta} drew ${change}`);
      assert.ok(Math.abs(elsewhere) <= 0.02, `${distant} changed by ${elsewhere}`);
      if (!delta) assert.deepEqual([change, elsewhere], [0, 0]);
    }
  }
});

const legs = new Map<keyof typeof HUMAN_TEST_LEGS, IHumanLimbTube>();
afterAll(() => legs.clear());

function legOf(name: keyof typeof HUMAN_TEST_LEGS): IHumanLimbTube {
  const found = legs.get(name);
  if (found) return found;
  const leg = standHumanTestLeg(name);
  legs.set(name, leg);
  return leg;
}

/** How far the farthest skin of a section stands out from the straight line between two others. */
function bowsOf(leg: Pick<IHumanLimbTube, "at">, levels: readonly number[], ends: (middle: number) => readonly [number, number],
  reach: (point: AutoMovieVector3Tuple) => number): number[] {
  const readings = new Map<number, number>();
  const outAt = (place: number): number => {
    const found = readings.get(place);
    if (found !== undefined) return found;
    let most = -Infinity;
    for (let i = 0; i < 120; ++i) most = Math.max(most, reach(leg.at(place, 3 * i)));
    readings.set(place, most);
    return most;
  };
  return levels.map((middle) => {
    const [from, to] = ends(middle);
    const share = (middle - from) / (to - from);
    return outAt(middle) - (1 - share) * outAt(from) - share * outAt(to);
  });
}

function prominences(back: readonly number[]): number[] {
  let low = Infinity;
  const ridge = back.map((height) => {
    low = Math.min(low, height);
    return low;
  });
  low = Infinity;
  for (let i = back.length - 1; i >= 0; --i) {
    const height = back[i]!;
    low = Math.min(low, height);
    ridge[i] = height - Math.max(low, ridge[i]!);
  }
  return ridge;
}

test.each([8, 16])("a profile of %d levels reads each end ring once and bounds both sides in linear work", (count): void => {
  const heights = Array.from({ length: count }, (_, i) => i % 4);
  let reads = 0;
  const profile = heights.slice();
  heights.forEach((value, i) => Object.defineProperty(profile, i, { get() {
    ++reads;
    return value;
  } }));
  const ridges = prominences(profile);
  assert.deepEqual(ridges, heights.map((x, i) => i >= count - 3 ? 0 : x));
  let points = 0;
  const bows = bowsOf({ at(place) {
    ++points;
    return [0, 0, place * place];
  } }, heights.map((_, i) => i + 1), () => [0, count + 1], (p) => p[2]);
  bows.forEach((bow, i) => assert.ok(Math.abs(bow - (i + 1) * (i - count)) < 1e-10));
  assert.ok(reads <= 3 * count && points <= 120 * (count + 2), JSON.stringify({ reads, points }));
});

// Own limits, a tenth of a finger's breadth: a bow or a hollow of 5 mm showed as a band over the knee.
const EVEN: number = 2;

test.each(["woman", "man"] as const)("the patella, its pads and the two tendon attachments of a %s have distinct relief", (name) => {
  // Hold the underlying girths fixed. A second fit would spend the
  // missing relief elsewhere on the same tape and hide its location.
  const { girths, swellings } = measureHumanLimb(HUMAN_LEG_FORM, HUMAN_TEST_LEGS[name]);
  const radii = girths.map((girth) => girth / (2 * Math.PI));
  const skin = shapeHumanLimb(HUMAN_LEG_FORM, radii, swellings);
  const relief = (mark: string) => {
    const bare = shapeHumanLimb(HUMAN_LEG_FORM, radii, { ...swellings, [mark]: 0 });
    return (place: number, turn: number) => skin.radius(place, turn) - bare.radius(place, turn);
  };
  const pads = relief("retinacula");
  const bone = relief("patella");
  const tendon = relief("quadricepsTendon");
  const shin = relief("tibialTuberosity");
  const top = 1.015 - 22 / (0.251 * HUMAN_TEST_LEGS[name].stature);
  const bottom = 1.015 + 22 / (0.251 * HUMAN_TEST_LEGS[name].stature);
  assert.ok(tendon(top, 90) > tendon(1.015, 90) && tendon(1.015, 90) > tendon(bottom, 90));
  assert.ok(bone(1.015, 90) > bone(top, 90) && bone(1.015, 90) > bone(bottom, 90));
  assert.ok(pads(1.015, 120) / pads(1.015, 90) > bone(1.015, 120) / bone(1.015, 90));
  assert.ok(shin(1.128, 102) > shin(bottom, 102) && shin(bottom, 102) > shin(1.015, 102));
  assert.ok(shin(1.128, 102) > shin(1.128, 78));
  for (const read of [pads, bone, tendon, shin]) assert.equal(read(1.015, 270), 0);
});

test.each(["woman", "man"] as const)("the thigh of a %s runs down to the kneecap in front without a ledge", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  const bows = bowsOf(leg, [0.85, 0.905, 0.95], () => [0.8, 1.016], ([, , ahead]) => ahead);
  assert.ok(bows.every((bow) => Math.abs(bow) < EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});

test.each(["woman", "man"] as const)("the thigh of a %s widens from the upper border of the kneecap as surveyed ones do", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  const { stature, lowerThighCircumference }: (typeof HUMAN_TEST_LEGS)[typeof name] = HUMAN_TEST_LEGS[name];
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
  const bows = bowsOf(leg, [0.63, 0.66, 0.7, 0.75], (middle) => [middle - 0.1, middle + 0.1], ([, , ahead]) => -ahead);
  assert.ok(bows.every((bow) => bow < EVEN / 2 && bow > -EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});

test.each(["woman", "man"] as const)("behind the knee of a %s lies one hollow between the thigh and the calf", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  const back: readonly number[] = Array.from({ length: 51 }, (_, i) => Math.max(...Array.from({ length: 120 }, (__, k) => -leg.at(0.8 + i / 100, 3 * k)[2])));
  // A ridge stands out from the lowest skin before it and after it. One of 2 mm at the joint showed as a level line above it and one below.
  const ridges = prominences(back);
  const most: number = Math.max(...ridges);
  assert.ok(most < 0.5, `${most.toFixed(1)} at ${(0.8 + ridges.indexOf(most) / 100).toFixed(2)}: ${back.filter((_, i) => i % 5 === 0).map((one) => one.toFixed(1)).join(" ")}`);
});

test.each(["female", "male"] as const)("behind the knee of a standing %s the joint does not divide the hollow", (sex): void => {
  const person = drawHumanTestBody(HUMAN_AVERAGE_PARAMETERS[sex], undefined, "leg");
  const { leftUpperLeg, leftLowerLeg, leftFoot } = person.joints;
  const leg = person.sketches.leg!;
  const joints = [leftUpperLeg!, leftLowerLeg!, leftFoot!];
  const level = HUMAN_AVERAGE_PARAMETERS[sex].extremities?.legs?.left.midpatellaHeight ?? person.body.midpatellaHeight!;
  const pole = placeHumanHeight(joints, level - 0.235 * person.body.kneeBreadth)!;
  assert.ok(leg.places!.some((place) => Math.abs(place - pole) < 1e-10), `missing inferior pole at ${pole}`);
  assert.ok(leg.profile!.tapes!.every((place) => Math.abs(place - pole) > 1e-10));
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
  const bows = bowsOf(leg, [0.65, 0.7, 0.75, 0.8, 0.85, 0.9], (middle) => [middle - 0.1, middle + 0.1], ([left]) => -left);
  assert.ok(bows.every((bow) => Math.abs(bow) < EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});

test.each([["woman", 0.31, 0.323], ["man", 0.304, 0.331]] as const)("the knee of a %s has the surveyed shares of its girth", (name, broad, deep): void => {
  const leg: IHumanLimbTube = legOf(name);
  const points: AutoMovieVector3Tuple[] = Array.from({ length: 120 }, (_, i) => leg.at(1.015, 3 * i));
  const girth: number = HUMAN_TEST_LEGS[name].kneeCircumference;
  const spans: number[] = [0, 2].map((axis) => Math.max(...points.map((point) => point[axis]!)) - Math.min(...points.map((point) => point[axis]!)));
  // The depth of the survey holds to 0.01 of the girth, and so may the breadth.
  assert.ok(Math.abs(spans[0]! / girth - broad) < 0.01 && Math.abs(spans[1]! / girth - deep) < 0.01, spans.map((span) => (span / girth).toFixed(3)).join(" "));
});

test.each(["woman", "man"] as const)("the outer line of a %s runs from the thigh over the knee to the calf", (name): void => {
  const leg: IHumanLimbTube = legOf(name);
  // Over 60 mm on each side, as the picture shows a step.
  const bows = bowsOf(leg, [0.85, 0.95, 1.05, 1.1, 1.15, 1.2], (middle) => [middle - 0.15, middle + 0.15], ([left]) => left);
  assert.ok(bows.every((bow) => Math.abs(bow) < EVEN), bows.map((bow) => bow.toFixed(1)).join(" "));
});
