import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import { HUMAN_HEAD_FORM } from "./HUMAN_HEAD_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanBoneBreadth } from "./HumanBoneBreadth";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { measureHumanLimb } from "./measureHumanLimb";

type ISwelling = IHumanLimbForm.ISwelling;
type IForms = "trunk" | "leg" | "arm";

const FORMS: Readonly<Record<IForms, IHumanLimbForm>> = { trunk: HUMAN_TRUNK_FORM, leg: HUMAN_LEG_FORM, arm: HUMAN_ARM_FORM };
const F1: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);

/** Places at which each bone lies under the skin, counted in the bones of its trunk or limb. */
const BONES: Readonly<Partial<Record<`${IForms}.${HumanBoneBreadth}`, readonly [number, number]>>> = {
  "trunk.bicristalBreadth": [-0.35, 1.2],
  "trunk.biacromialBreadth": [1.4, 3.1],
  "leg.kneeBreadth": [0.8, 1.7],
  "leg.bimalleolarBreadth": [1.8, 2.1],
  "arm.elbowBreadth": [1.8, 2.5],
  "arm.wristBreadth": [2.75, 3.05],
};

/** Forms that every adult shares. Their marks have no tissue of their own. */
const SHARED: Readonly<Record<string, IHumanLimbForm>> = {
  head: HUMAN_HEAD_FORM, palm: HUMAN_PALM_FORM, foot: HUMAN_FOOT_FORM,
  thumb: HUMAN_FINGER_FORMS.thumb!.skin, finger: HUMAN_FINGER_FORMS.middle!.skin,
  bigtoe: HUMAN_TOE_FORMS.bigtoe!.skin, toe: HUMAN_TOE_FORMS.middletoe!.skin,
};

const turn = (a: number, b: number): number => Math.abs(((a - b) % 360 + 540) % 360 - 180);

/** Two marks that lift and sink the skin at one place. */
const cancel = (rows: readonly (readonly [string, ISwelling])[], lifts: Readonly<Record<string, number>>): string[] =>
  rows.flatMap(([name, a]) => rows.flatMap(([other, b]) =>
    lifts[name]! > 0 && lifts[other]! < 0 && Math.abs(a.place - b.place) < Math.min(a.above + a.below, b.above + b.below) / 4
      && turn(a.direction, b.direction) < Math.min(a.width, b.width) / 2 ? [`${name} and ${other}`] : []));

describe.each(Object.entries(FORMS) as [IForms, IHumanLimbForm][])("the form of the %s", (part, form) => {
  const rows: [string, ISwelling][] = Object.entries(form.swellings);
  const lifts: Readonly<Record<string, number>> = measureHumanLimb(form, F1).swellings;

  test("names a tissue for every row, and only a fold goes in", () => {
    for (const [name, { tissue, height, over }] of rows) {
      assert.ok(tissue, name);
      assert.equal(over, undefined, name);
      assert.ok(height > 0, name);
      assert.equal(Math.sign(lifts[name]!), tissue === "fold" ? -1 : 1, name);
    }
  });

  test("has no two rows that cancel each other at one place", () => {
    assert.deepEqual(cancel(rows, lifts), []);
  });

  test("keeps every mark of a bone where that bone lies", () => {
    for (const [name, { tissue, bone, place }] of rows) {
      if (tissue !== "bone") continue;
      const range: readonly [number, number] | undefined = BONES[`${part}.${bone!}`];
      assert.ok(range, `${name} has no bone of the ${part}`);
      assert.ok(place >= range[0] && place <= range[1], `${name} at ${place}`);
    }
  });

  test("shows less of every bone and muscle under more fat of the same girth", () => {
    const fuller: Readonly<Record<string, number>> = measureHumanLimb(form, { ...F1, bodyFatPercentage: F1.bodyFatPercentage + 10 }).swellings;
    for (const [name, { tissue }] of rows)
      if (tissue === "bone" || tissue === "muscle") assert.ok(fuller[name]! < lifts[name]!, name);
      else assert.ok(Math.abs(fuller[name]!) > Math.abs(lifts[name]!), name);
  });
});

describe.each(Object.entries(SHARED))("the shared form of the %s", (_, form) => {
  const rows: [string, ISwelling][] = Object.entries(form.swellings);

  test("has no two rows that cancel each other at one place", () => {
    assert.deepEqual(cancel(rows, Object.fromEntries(rows.map(([name, { height }]) => [name, height]))), []);
  });
});

test("the arch of the foot and the middle of the palm go in, and every other part of both comes out", () => {
  for (const form of [HUMAN_FOOT_FORM, HUMAN_PALM_FORM]) for (const [name, { height }] of Object.entries(form.swellings))
    assert.equal(Math.sign(height), name.endsWith("Hollow") ? -1 : 1, name);
});
