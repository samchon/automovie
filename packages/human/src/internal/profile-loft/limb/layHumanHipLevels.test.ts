import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanHipHeights } from "./IHumanHipHeights";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { frameHumanLimb } from "./frameHumanLimb";
import { humanHipHeightsOf } from "./humanHipHeightsOf";
import { layHumanHipLevels } from "./layHumanHipLevels";

/** A trunk that leans forward from hips at 850 mm, with bones of different lengths. */
const WAY: readonly AutoMovieVector3Tuple[] = [[0, 850, 0], [0, 990, 10], [0, 1200, 0], [0, 1390, -20], [0, 1450, -5]];
const HEIGHTS: IHumanHipHeights = { crotch: 760, seat: 825, highHip: 940, waist: 1055 };

const heightOf = (place: number): number => frameHumanLimb(WAY, [0, 0, 1])(place).origin[1];

const first: IHumanLimbForm.IHip = HUMAN_TRUNK_FORM.hip!;
const laid: IHumanLimbForm = layHumanHipLevels(HUMAN_TRUNK_FORM, WAY, HEIGHTS)!;
const own: IHumanLimbForm.IHip = laid.hip!;

test.each([4, 8])("the first impossible level stops the next survey reads for %d hips", (count): void => {
  let missing = 0;
  let inverted = 0;
  for (let i = 0; i < count; ++i) {
    assert.equal(humanHipHeightsOf(66, {
      buttockHeight: 825,
      get waistHeight() {
        ++missing;
        return 1055;
      },
    }), null);
    assert.equal(layHumanHipLevels(HUMAN_TRUNK_FORM, WAY, {
      ...HEIGHTS, seat: HEIGHTS.crotch - i,
      get waist() {
        ++inverted;
        return HEIGHTS.waist;
      },
    }), null);
  }
  assert.deepEqual([missing, inverted], [0, 0]);
});

test("the trunk has the crotch, the seat, the high hip and the waist at the person's heights", (): void => {
  for (const level of ["crotch", "seat", "highHip", "waist"] as const)
    assert.ok(Math.abs(heightOf(own[level]) - HEIGHTS[level]) < 1e-9, `${level} at ${heightOf(own[level])}`);
  assert.equal(laid.stations.find(({ section }) => section === "waist")!.place, own.waist);
});

test("what lies between two levels keeps its share of the way", (): void => {
  const share = (place: number, { seat, highHip }: IHumanLimbForm.IHip): number => (place - seat) / (highHip - seat);
  const { place, tissue } = HUMAN_TRUNK_FORM.swellings.belly!;
  assert.ok(tissue !== "bone" && place > first.seat && place < first.highHip);
  assert.ok(Math.abs(share(laid.swellings.belly!.place, own) - share(place, first)) < 1e-12);
  const places: number[] = laid.stations.map((station) => station.place);
  assert.deepEqual(places, [...places].sort((a, b) => a - b));
});

test("the hip's section, the start of its closing and its dive lie at the seat, and it closes at the crotch", (): void => {
  assert.equal(laid.stations[0]!.place, own.seat);
  assert.equal(laid.reach.root, own.seat);
  const { from, to, power } = HUMAN_TRUNK_FORM.reach.round![0]!;
  // The front and the back have distinct profiles. Both survive moving the two ends.
  assert.deepEqual(laid.reach.round, [{ from: own.seat, to: own.crotch, power, front: 2.8 }]);
  const reach = { ...HUMAN_TRUNK_FORM.reach, round: [{ from, to, power }] };
  const even = layHumanHipLevels({ ...HUMAN_TRUNK_FORM, reach }, WAY, HEIGHTS)!;
  assert.deepEqual(even.reach.round, [{ from: own.seat, to: own.crotch, power }]);
});

test("the bones stay with the joints and everything from the end on stays", (): void => {
  for (const [key, { place, tissue }] of Object.entries(HUMAN_TRUNK_FORM.swellings))
    if (tissue === "bone" || place >= first.end) assert.equal(laid.swellings[key]!.place, place, key);
    else assert.notEqual(laid.swellings[key]!.place, place, key);
  const above = ({ stations }: IHumanLimbForm): readonly IHumanLimbForm.IStation[] => stations.filter(({ place }) => place >= first.end);
  assert.deepEqual(above(laid), above(HUMAN_TRUNK_FORM));
});

test("the outer gluteal mass follows the seat while the trochanter stays with the joint", (): void => {
  const share = (form: IHumanLimbForm): number => {
    const { seat, crotch } = form.hip!;
    return (seat - form.swellings.glutealSide!.place) / (seat - crotch);
  };
  const bone = HUMAN_TRUNK_FORM.swellings.trochanter!;
  assert.equal(bone.tissue, "bone");
  assert.equal(laid.swellings.trochanter!.place, bone.place);
  assert.equal(laid.swellings.glutealSide!.tissue, "muscle");
  assert.ok(laid.swellings.glutealSide!.place < bone.place);
  assert.ok(Math.abs(share(laid) - share(HUMAN_TRUNK_FORM)) < 1e-12);
});

test.each([1, 2])("the hip shares every fixed section and bone at scale %s", (scale): void => {
  type Station = IHumanLimbForm.IStation;
  const fixed = HUMAN_TRUNK_FORM.stations.filter(({ place }) => place >= first.end);
  let reads = 0;
  const upper: Station[] = fixed.flatMap((station) => Array.from({ length: scale }, () => ({
    ...station,
    get ratio(): number {
      ++reads;
      return station.ratio;
    },
  })));
  const lower = HUMAN_TRUNK_FORM.stations.filter(({ place }) => place < first.end);
  const form = { ...HUMAN_TRUNK_FORM, stations: [...lower, ...upper] };
  const result = layHumanHipLevels(form, WAY, HEIGHTS)!;
  assert.ok(upper.length > 0);
  assert.equal(reads, 0);
  assert.deepEqual(result.stations.slice(0, lower.length), laid.stations.slice(0, lower.length));
  for (const [i, section] of upper.entries()) assert.equal(result.stations[lower.length + i], section);
  for (const [name, swelling] of Object.entries(form.swellings))
    if (swelling.tissue === "bone") assert.equal(result.swellings[name], swelling);
});

test("both rectus bellies still end at the navel and their shared intersection after the waist moves", () => {
  const { rectus, rectusUpper, rectusLower, navel } = laid.swellings;
  assert.ok(Math.abs(rectus!.place - rectus!.above - navel!.place) < 1e-10);
  assert.ok(Math.abs(rectusLower!.place + rectusLower!.below - navel!.place) < 1e-10);
  assert.ok(Math.abs(rectus!.place + rectus!.below - rectusUpper!.place + rectusUpper!.above) < 1e-10);
});

test("there is no form where the levels lie in another order", (): void => {
  for (const wrong of [{ seat: 755 }, { highHip: 820 }, { waist: 935 }, { waist: 1250 }])
    assert.equal(layHumanHipLevels(HUMAN_TRUNK_FORM, WAY, { ...HEIGHTS, ...wrong }), null);
});

test("a form without the levels stays as it is", (): void => {
  assert.equal(layHumanHipLevels(HUMAN_ARM_FORM, WAY, HEIGHTS), HUMAN_ARM_FORM);
});
