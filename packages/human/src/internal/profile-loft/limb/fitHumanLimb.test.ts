import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { fitHumanLimb } from "./fitHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

const station = (place: number, more: Partial<IHumanLimbForm.IStation> = {}): IHumanLimbForm.IStation =>
  ({ place, girth: {}, ratio: 0.8, square: 0, side: 0, front: 0, ...more });

/** A trunk of three levels with a muscle at each side. */
const FORM: IHumanLimbForm = {
  stations: [station(0), station(1, { section: "waist" }), station(2, { section: "chest" })],
  swellings: { muscle: { place: 1, direction: 60, height: 0, above: 0.5, below: 0.5, width: 20, paired: true } },
  breast: { place: 2, half: 32, fold: 0.4, upper: 0.6 },
  reach: { from: -0.1, root: 0, to: 2.1, depth: 0.1 },
};
const MEASURES: IHumanLimbMeasures = { girths: [900, 672, 750], swellings: { muscle: 4 }, sections: { 1: [241, 177] }, breast: { width: 180, girth: 840 } };

type Told = [measure: string, place: number, asked: number, drawn: number];

function fit(more: Partial<IHumanLimbMeasures> = {}, form: IHumanLimbForm = FORM): { skin: IHumanLimbSkin; told: Told[] } {
  const told: Told[] = [];
  return { skin: fitHumanLimb(form, { ...MEASURES, ...more }, (...entry) => told.push(entry)), told };
}
const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const at = (skin: IHumanLimbSkin, place: number) => (direction: number): number => skin.radius(place, direction);

describe("the skin of a trunk", (): void => {
  test("has the girth, the breadth and the depth of the waist at once", (): void => {
    for (const [breadth, depth] of [[241, 177], [228, 190]] as const) {
      const { skin, told } = fit({ sections: { 1: [breadth, depth] } });
      assert.deepEqual(told, []);
      near(tapeHumanSkin(at(skin, 1)), 672, 0.01);
      near(spanHumanSkin(at(skin, 1), 0), breadth, 0.1);
      near(spanHumanSkin(at(skin, 1), 90), depth, 0.1);
    }
  });

  test("has one of the two beside the girth, and the other gives way", (): void => {
    for (const [k, way] of [[0, 0], [1, 90]] as const) for (const share of [0.94, 1.06]) {
      const bare: IHumanLimbSkin = fit({ sections: undefined }).skin;
      const asked: number = share * spanHumanSkin(at(bare, 1), way);
      const { skin, told } = fit({ sections: { 1: k ? [undefined, asked] : [asked, undefined] } });
      assert.deepEqual(told, []);
      near(tapeHumanSkin(at(skin, 1)), 672, 0.01);
      near(spanHumanSkin(at(skin, 1), way), asked, 0.1);
      const [other, usual] = [skin, bare].map((one) => spanHumanSkin(at(one, 1), 90 - way));
      assert.equal(Math.sign(other! - usual!), Math.sign(1 - share));
    }
  });

  test("keeps the girth and tells of a breadth that it cannot have", (): void => {
    const { skin, told } = fit({ sections: { 1: [300, 250] } });
    near(tapeHumanSkin(at(skin, 1)), 672, 0.01);
    assert.deepEqual(told.map(([measure, place, asked]) => [measure, place, asked]), [["waistBreadth", 1, 300], ["waistDepth", 1, 250]]);
  });

  test("has its back where the median sets it, beside the tape and a breadth, and keeps the share of its front", (): void => {
    for (const behind of [-80, -110]) {
      const form: IHumanLimbForm = { ...FORM, stations: FORM.stations.map((one, i) => (i === 1 ? { ...one, median: { behind } } : one)) };
      const free = fit({ sections: undefined, swellings: { muscle: 0 } }, form);
      // Without a muscle and with its bone in the middle, the section is 0.8 as deep before the bone as it is broad beside it.
      near(free.skin.radius(1, 90) / free.skin.radius(1, 0), 0.8, 1e-9);
      const broad = fit({ sections: { 1: [241, undefined] } }, form);
      near(spanHumanSkin(at(broad.skin, 1), 0), 241, 0.1);
      for (const { skin, told } of [free, broad]) {
        assert.deepEqual(told, []);
        near(-skin.radius(1, 270), behind, 0.1);
        near(tapeHumanSkin(at(skin, 1)), 672, 0.01);
      }
    }
  });

  test("has breasts that fill the tape over the bust", (): void => {
    const { skin, told } = fit();
    assert.deepEqual(told, []);
    near(tapeHumanSkin(at(skin, 2)), 840, 0.01);
    assert.ok(skin.radius(2, 45) > skin.radius(2, 270) + 10);
  });

  test("has the points of the breasts as far apart as they were asked for, on a section that is no circle", (): void => {
    for (const width of [160, 180, 210]) {
      const { skin, told } = fit({ breast: { width, girth: 840 } });
      assert.deepEqual(told, []);
      const ribs: IHumanLimbSkin = fit({ breast: undefined }).skin;
      const over = (direction: number): number => skin.radius(2, direction) - ribs.radius(2, direction);
      const point: number = Array.from({ length: 900 }, (_, i) => i / 10).reduce((best, direction) => (over(direction) > over(best) ? direction : best), 0);
      near(2 * skin.radius(2, point) * Math.cos(point * Math.PI / 180), width, 0.6);
    }
  });

  test("has the breadth and the depth over the breasts beside the tapes", (): void => {
    const own: IHumanLimbSkin = fit().skin;
    const [breadth, depth]: [number, number] = [spanHumanSkin(at(own, 2), 0), spanHumanSkin(at(own, 2), 90)];
    for (const share of [0.98, 1, 1.01]) {
      const { skin, told } = fit({ chest: [breadth * share, depth * share] });
      assert.deepEqual(told, []);
      near(spanHumanSkin(at(skin, 2), 0), breadth * share, 0.1);
      near(spanHumanSkin(at(skin, 2), 90), depth * share, 0.1);
      near(tapeHumanSkin(at(skin, 2)), 840, 0.01);
    }
  });

  test("tells of a chest that is too large for the tape over the bust, and keeps the ribs of the form", (): void => {
    const { skin, told } = fit({ chest: [320, 260] });
    assert.deepEqual(told.map(([measure]) => measure), ["chestBreadth", "chestDepth"]);
    near(spanHumanSkin(at(skin, 2), 90) / spanHumanSkin(at(skin, 2), 0), 260 / 320, 1e-4);
    near(tapeHumanSkin(at(skin, 2)), 840, 0.01);
  });

  test("tells of points that the chest is too narrow for", (): void => {
    assert.deepEqual(fit({ breast: { width: 330, girth: 840 } }).told.map(([measure]) => measure), ["bustPointWidth"]);
  });

  test("has no breast and no dent where the tape is shorter than the ribs, and tells of it", (): void => {
    const { skin, told } = fit({ breast: { width: 180, girth: 700 } });
    const bare: IHumanLimbSkin = fit({ breast: undefined }).skin;
    for (let direction: number = 0; direction < 360; direction += 5)
      near(skin.radius(2, direction), bare.radius(2, direction), 1e-9);
    assert.deepEqual(told.map(([measure, place, asked]) => [measure, place, asked]), [["chestCircumference", 2, 700]]);
  });

  test("constructs the raised breast skin once per round instead of once per tape direction", (): void => {
    const measureCounts = (more: Partial<IHumanLimbMeasures>): {
      readonly skin: IHumanLimbSkin;
      readonly told: Told[];
      readonly rounds: number;
      readonly moundDraws: number;
    } => {
      let moundDraws: number = 0;
      let swellingReads: number = 0;
      let rounds: number = 0;
      const countedForm: IHumanLimbForm = {
        ...FORM,
        breast: {
          ...FORM.breast!,
          get half(): number {
            ++moundDraws;
            return FORM.breast!.half;
          },
        },
      };
      const countedSwellings: Record<string, number> = {};
      Object.defineProperty(countedSwellings, "muscle", {
        enumerable: true,
        get(): number {
          ++swellingReads;
          return MEASURES.swellings.muscle!;
        },
      });
      const told: Told[] = [];
      const skin: IHumanLimbSkin = fitHumanLimb(
        countedForm,
        {
          ...MEASURES, ...more, swellings: countedSwellings,
          owns: { get 0(): string { ++rounds; return "base"; } },
        },
        (...entry) => told.push(entry),
      );
      // One open rib cage per round, then the closed skin and its optional projection.
      assert.equal(swellingReads, 2 * (rounds + (moundDraws ? 2 : 1)));
      return { skin, told, rounds, moundDraws };
    };

    const withBreast = measureCounts({});
    assert.ok(withBreast.rounds >= 1);
    assert.equal(withBreast.moundDraws, 2 * withBreast.rounds + 1);

    const own: IHumanLimbSkin = withBreast.skin;
    const [breadth, depth]: [number, number] = [spanHumanSkin(at(own, 2), 0), spanHumanSkin(at(own, 2), 90)];
    const withChest = measureCounts({ chest: [breadth * 0.99, depth * 0.99] });
    assert.ok(withChest.rounds >= 1);
    assert.equal(withChest.moundDraws, 3 * withChest.rounds + 1);

    const withoutBreast = measureCounts({ breast: undefined });
    assert.ok(withoutBreast.rounds >= 1);
    assert.equal(withoutBreast.moundDraws, 0);

    // Confirm tapeHumanSkin still evaluates all 360 directions and fit output is bit-identical across runs.
    let radiusReads: number = 0;
    const taped: number = tapeHumanSkin((direction) => {
      ++radiusReads;
      return own.radius(2, direction);
    });
    assert.equal(radiusReads, 360);
    const repeat = fit({});
    assert.deepEqual(repeat.told, withBreast.told);
    assert.ok(Object.is(tapeHumanSkin(at(repeat.skin, 2)), taped));
    for (const { place } of FORM.stations) {
      const [ax, ay] = own.middle(place);
      const [bx, by] = repeat.skin.middle(place);
      assert.ok(Object.is(ax, bx) && Object.is(ay, by));
      for (let direction: number = 0; direction < 360; direction += 15)
        assert.ok(Object.is(own.radius(place, direction), repeat.skin.radius(place, direction)));
    }
  });
});
