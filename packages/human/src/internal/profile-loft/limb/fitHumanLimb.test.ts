import { AutoMovieGeometryMath, AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { bareHumanRibs } from "./bareHumanRibs";
import { fitHumanLimb } from "./fitHumanLimb";
import { prepareHumanTape } from "./prepareHumanTape";
import * as Sizes from "./settleHumanSizes";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanRays } from "./spanHumanRays";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

const station = (place: number, more: Partial<IHumanLimbForm.IStation> = {}): IHumanLimbForm.IStation =>
  ({ place, girth: {}, ratio: 0.8, square: 0, side: 0, front: 0, ...more });

/** A trunk of three levels with a muscle at each side. */
const FORM: IHumanLimbForm = {
  // A chest is squarer than an ellipse. On one the ribs would fall back so fast that no breast stood foremost at its side.
  stations: [station(0), station(1, { section: "waist" }), station(2, { section: "chest", square: 0.25 })],
  swellings: { muscle: { place: 1, direction: 60, height: 0, above: 0.5, below: 0.5, width: 20, paired: true } },
  breast: { place: 2, half: 32, fold: 0.4, upper: 0.6 },
  reach: { from: -0.1, root: 0, to: 2.1, depth: 0.1 },
};
const MEASURES: IHumanLimbMeasures = { girths: [900, 672, 750], swellings: { muscle: 4 }, sections: { 1: [241, 177] }, breast: { width: 150, girth: 840 } };

type Told = Parameters<HumanGirthMiss>;

function fit(more: Partial<IHumanLimbMeasures> = {}, form: IHumanLimbForm = FORM): { skin: IHumanLimbSkin; told: Told[] } {
  const told: Told[] = [];
  return { skin: fitHumanLimb(form, { ...MEASURES, ...more }, (...entry) => told.push(entry)), told };
}
const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const at = (skin: IHumanLimbSkin, place: number) => (direction: number): number => skin.radius(place, direction);

test("the marked chest supplies all five active columns to the bounded fit", () => {
  const solve = Sizes.settleHumanSizes;
  let checked = false;
  const watch: typeof Sizes.settleHumanSizes = (read, from, bounds, rounds, tolerance, differentiate) => {
    if (!checked && from.length === 5 && differentiate) {
      const sizes = [29.56, 96.35, 96.35, 6, 8];
      const residual = read(sizes);
      const columns = differentiate(sizes);
      assert.ok(columns);
      assert.equal(columns.length, 5);
      assert.equal(residual.length, 10);
      const h = 0.01;
      for (let j = 0; j < sizes.length; ++j) {
        const trial = (step: number) => read(sizes.map((v, i) => i === j ? v + step : v));
        const a = trial(-h), b = trial(h);
        for (let k = 0; k < residual.length; ++k) {
          // A 0.01 mm probe may change the selected apex by its
          // 2e-6 mm solve tolerance. Scale that error by the actual
          // residual units of the tape, slope and callipers.
          const unit = [0.002, 0.1, 0.1, 0.005, 0.1, 20, 10, 2, 1, 1][k]!;
          const actual = columns[j]![k]! * (2 * h);
          const error = Math.abs(actual - (b[k]! - a[k]!)) * unit;
          assert.ok(error < 0.0001, `column ${j}, residual ${k}, error ${error}`);
        }
      }
      checked = true;
    }
    return solve(read, from, bounds, rounds, tolerance, differentiate);
  };
  fitHumanLimb(
    { ...FORM, hip: HUMAN_TRUNK_FORM.hip },
    { ...MEASURES, chest: [255, 220], breast: { width: 130, girth: 850 } },
    undefined,
    undefined,
    undefined,
    watch,
  );
  assert.ok(checked);
});

test("a settled direct chest skips only its unchanged weighted descent", () => {
  const form = { ...FORM, hip: HUMAN_TRUNK_FORM.hip, swellings: {} };
  const measures: IHumanLimbMeasures = {
    girths: [900, 672, 797], swellings: {}, chest: [280, 239], breast: { width: 185, girth: 907 },
  };
  const cold = fitHumanLimb(form, measures);
  assert.equal(cold.rest!.height, cold.mound!.height);
  const previous = fitHumanLimb(form, measures, undefined, cold.rest).rest!;
  // Resume once with just the original fit parameters, forcing all slope probes.
  const { rounds, trials, missed, radii, stations, height, held, relief } = previous;
  const plain = { rounds, trials, missed, radii, stations, height, held, relief };
  const compare = (input: IHumanLimbMeasures, shape: IHumanLimbForm) => {
    const reference: Told[] = [];
    const actual: Told[] = [];
    const full = fitHumanLimb(shape, input, (...args) => reference.push(args), plain);
    const fast = fitHumanLimb(shape, input, (...args) => actual.push(args), previous);
    assert.deepEqual(actual, reference);
    assert.deepEqual({ ...fast.rest, trials: full.rest!.trials }, full.rest);
    for (const place of [1, 1.5, 2]) for (let angle = 0; angle < 360; ++angle)
      assert.equal(fast.radius(place, angle), full.radius(place, angle));
    return { full, fast };
  };
  for (const [input, shape] of [
    [{ ...measures, breast: { width: 185, girth: 910 } }, form],
    [measures, { ...form, stations: form.stations.map((s, i) => i === 2 ? { ...s, square: 0.23 } : s) }],
    [{ ...measures, chest: [390, 320] }, form],
  ] as const) {
    const { fast, full } = compare(input, shape);
    assert.ok(fast.rest!.trials > 0);
    assert.equal(fast.rest!.trials, full.rest!.trials);
  }
  const work = [1, 2].map((count) => {
    let ordinary = 0;
    let resumed = 0;
    for (let i = 0; i < count; ++i) {
      const { fast, full } = compare(measures, form);
      const read = at(fast, 2);
      near(tapeHumanSkin(read), 907, 0.01);
      near(spanHumanSkin(read, 0), 280, 0.1);
      near(spanHumanSkin(read, 90), 239, 0.1);
      ordinary += full.rest!.trials;
      resumed += fast.rest!.trials;
    }
    return [ordinary, resumed] as const;
  });
  assert.ok(work[0]![0] >= 5 && work[1]![0] === 2 * work[0]![0]);
  assert.deepEqual(work.map(([, resumed]) => resumed), [0, 0], JSON.stringify(work));
});

test("a limb with no report and no rib request prepares only the dressed section", () => {
  const work = [4, 8].map((count) => {
    // The tape consists of 360 chords of a 50 mm circle.
    const girth = 360 * 100 * AutoMovieGeometryMath.sin(Math.PI / 360);
    const sizes = { girths: Array<number>(count).fill(girth), swellings: { flank: 0 } };
    let keys = 0;
    let ends = 0;
    let marks = 0;
    const form: IHumanLimbForm = {
      stations: Array.from({ length: count }, (_, i) => station(i, {
        ratio: 1,
        girth: new Proxy({ waistCircumference: 1 }, {
          ownKeys: (source) => {
            ++keys;
            return Reflect.ownKeys(source);
          },
        }),
      })),
      reach: { from: 0, root: 0, to: count - 1, depth: 0, get round() {
        ++ends;
        return undefined;
      } },
      swellings: { flank: { ...FORM.swellings.muscle!, besideRibs: true } },
    };
    const skin = fitHumanLimb(form, { ...sizes, swellings: { get flank() {
      ++marks;
      return 0;
    } } });
    const initial = [keys, ends, marks];
    const told: Told[] = [];
    const control = fitHumanLimb(form, sizes, (...entry) => told.push(entry));
    assert.deepEqual(told, []);
    for (let i = 0; i < count; ++i) {
      near(tapeHumanSkin(at(skin, i)), girth, 0.01);
      assert.equal(skin.radius(i, 45), control.radius(i, 45));
      near(skin.ribs!(i), 2 * skin.radius(i, 0), 1e-9);
    }
    return initial;
  });
  // Opening the ends for trials and restoring them for the final skin need one read each.
  // The bare section is already the same skin. Its paired muscle has one stated height.
  assert.deepEqual(work, [[0, 2, 1], [0, 2, 1]]);
});

test("a station without a tape keeps its stated axes through a change and undo", () => {
  const sizes = { swellings: {}, girths: [300, 100 * Math.PI, 300] };
  for (const constraint of [{ alone: "side" }, { median: { front: 40, behind: -40 } }] as const) {
    const told: Told[] = [];
    let previous: IHumanLimbSkin["rest"];
    for (const width of [60, 54, 60]) {
      // The nominal radius is 50 mm. The two half axes must sum to 100 mm.
      const shape: IHumanLimbForm = {
        stations: [station(0), station(1, { ...constraint, ratio: (100 - width) / width, square: 0.1 }), station(2)],
        swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0 },
      };
      const skin = fitHumanLimb(shape, sizes, (...entry) => told.push(entry), previous);
      near(skin.radius(1, 0), width, 1e-9);
      assert.deepEqual(told, []);
      previous = skin.rest;
    }
  }
});

test("differentiating a moving chest follows the quartic jaw and the first-quadrant crest", () => {
  const row = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos, sin }) => 125 + 10 * cos * sin - 4 * sin);
  const change = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos, sin }) => 1 + 0.6 * cos - 0.3 * sin);
  const gains = { columns: [change], width: [0], depth: [0], crest: [0] };
  const tape = prepareHumanTape();
  const read = (step: number) => {
    const radii = row.map((value, i) => value + step * change[i]!);
    tapeHumanSkin(radii, undefined, tape);
    return spanHumanRays(radii, tape, step === 0 ? gains : undefined);
  };
  read(0);
  const h = 1e-4;
  const low = read(-h), high = read(h);
  for (const [j, rate] of [gains.width, gains.depth, gains.crest].entries())
    near(rate[0]!, (high[j]! - low[j]!) / (2 * h), 1e-6);
});

test("both chest callipers share a sweep and keep the first ray on ties", () => {
  const work = [16, 32].map((n) => {
    let reads = 0;
    for (let i = 0; i < n; ++i) {
      const radii = Float64Array.from({ length: 360 }, (_, j) => {
        if (i % 4 === 0) return 100;
        if (i % 4 === 1) return j === 359 ? 142 : 110;
        if (i % 4 === 2) return j === 1 || j === 359 ? 140 : 110;
        return 120 + (j * 7 + i) % 13;
      });
      const source = new Proxy(radii, {
        get(target, key) {
          if (key !== "length") ++reads;
          return Reflect.get(target, key);
        },
      });
      const expected = [extremes(radii, 0), extremes(radii, 90)];
      assert.deepEqual(spanHumanRays(source, "both"), expected);
      assert.equal(spanHumanRays(radii, 0), expected[0]);
      const tape = prepareHumanTape();
      tapeHumanSkin(radii, undefined, tape);
      const crest = Math.max(...radii.slice(0, 91).map((r, d) => r * HUMAN_TAPE_DIRECTIONS[d]!.sin));
      assert.deepEqual(spanHumanRays(source, tape), [...expected, crest]);
    }
    return reads;
  });
  assert.deepEqual(work, [16 * 380, 32 * 380]);
});

/** Project every sample on each jaw separately before fitting the five-point quartic. */
function extremes(radii: Float64Array, along: 0 | 90): number {
  const reach = (sign: 1 | -1): number => {
    const projections = radii.map((r, i) => {
      const angle = i * Math.PI / 180;
      return sign * r * (along === 0 ? AutoMovieGeometryMath.cos(angle) : AutoMovieGeometryMath.sin(angle));
    });
    const far = projections.indexOf(Math.max(...projections));
    const value = (offset: number): number => projections[(far + offset + 360) % 360]!;
    const at = value(0);
    const rise = (value(1) - value(-1)) / 2;
    const bend = value(1) - 2 * at + value(-1);
    if (bend >= 0) return at;
    const third = (value(2) - value(-2)) / 2 - 2 * rise;
    const fourth = value(2) - 4 * value(1) + 6 * at - 4 * value(-1) + value(-2);
    const one = rise - third / 6;
    const two = bend - fourth / 12;
    const bound = (x: number): number => Math.max(-1, Math.min(1, x));
    let x = bound(-rise / bend);
    for (let step = 0; step < 3; ++step) {
      const derivative = one + x * (two + x * (third / 2 + fourth * x / 6));
      const curvature = two + third * x + fourth * x * x / 2;
      if (curvature >= 0) break;
      x = bound(x - derivative / curvature);
    }
    return at + x * (one + x * (two / 2 + x * (third / 6 + fourth * x / 24)));
  };
  return reach(1) + reach(-1);
}

test("both rib readers omit the middle calliper only for an open bound", () => {
  const counts = [false, true].map((wall) => [0.25, 1.4].map((ratio) => {
    let preparations = 0;
    const form: IHumanLimbForm = {
      ...FORM,
      breast: { ...FORM.breast!, fold: 0.25 },
      reach: { ...FORM.reach, to: 2.8, ...(wall && { wall: [1000, 1000, 1000, 1000] }) },
      stations: [
        FORM.stations[0]!, station(1, { section: "waist", ratio }),
        station(1.7, { median: { front: null, behind: -96 } }),
        FORM.stations[2]!, station(2.7),
      ],
      swellings: {
        flank: {
          place: 0, direction: 0, besideRibs: true, height: 0, below: 0.49, width: 24,
          get above() {
            ++preparations;
            return 0.25;
          },
        },
      },
    };
    const { skin } = fit({
      girths: [900, 730, 820, 797, 740], sections: {}, swellings: { flank: 4 },
      chest: [265, 225], breast: { width: 160, girth: 850 },
    }, form);
    const count = preparations;
    assert.equal(skin.ribs!(1) < skin.ribs!(2), ratio > 1);
    near(tapeHumanSkin(at(skin, 1.7)), 820, 0.01);
    return count;
  }));
  // Inverse box, waist and chest. Only a rising bound needs the fourth level.
  assert.deepEqual(counts, [[3, 4], [3, 4]]);
});

test("rib deductions keep their order across changing radii and a height edit", () => {
  for (const count of [16, 32]) {
    const run = (height: number): number[] => {
      let prepared = 0;
      const mark = (direction: number): shapeHumanLimb.ILift => [{
        place: 1, direction, above: 0.4, below: 0.3,
        get width() {
          ++prepared;
          return 35;
        },
      }, height];
      const read = bareHumanRibs.prepare([mark(13), mark(24)]);
      const answers: number[] = [];
      for (let k = 0; k < count; ++k) {
        const place = k === count - 2 ? 0.75 : 1.3;
        const along = (place - 1) / (place < 1 ? 0.4 : 0.3);
        const input = Float64Array.from({ length: 360 }, (_, i) => 111 + (i + k) % 7);
        const original = input.slice();
        const expected = input.map((radius, i) => {
          for (const direction of [13, 24]) {
            const offset = AutoMovieGeometryMath.shortestDegrees(i - direction) / 35;
            radius -= height * AutoMovieGeometryMath.exp(-along * along - offset * offset);
          }
          return radius;
        });
        answers.push(read(input, place, (section) => {
          assert.deepEqual(section, expected);
          return spanHumanSkin(section, 0);
        }));
        assert.deepEqual(input, original);
        assert.equal(prepared, k < count - 2 ? 2 : 4);
      }
      return answers;
    };
    const baseline = run(3);
    assert.notDeepEqual(run(4), baseline);
    assert.deepEqual(run(3), baseline);
  }
});

test("rib trials prepare each full angular deduction once besides the inverse box", () => {
  const counts = [1, 2].map((n) => {
    let preparations = 0;
    // All fitted stations are at or above the marks. The ordinary skin
    // reads only below at these places, the bare law reads both spreads.
    const mark = (direction: number): IHumanLimbForm.ISwelling => ({
      place: 0, direction, besideRibs: true, height: 0, width: 24,
      get above() {
        ++preparations;
        return 0.25;
      },
      below: 0.49,
    });
    const form: IHumanLimbForm = {
      ...FORM,
      swellings: { left: mark(0), ...(n === 2 && { right: mark(180) }) },
    };
    const { skin, told } = fit({
      girths: [900, 672, 797], chest: [265, 225],
      breast: { width: 160, girth: 850 }, swellings: { left: 4, right: 3 },
    }, form);
    const count = preparations;
    assert.ok(skin.rest!.trials > 2);
    const state = skin.rest!;
    const cage = shapeHumanLimb({ ...form, stations: state.stations }, state.radii, { left: 4, right: 3 });
    const expected = spanHumanSkin((angle) => {
      let value = cage.radius(2, angle);
      for (let i = 0; i < n; ++i) {
        const along = 2 / 0.49;
        const across = AutoMovieGeometryMath.shortestDegrees(angle - 180 * i) / 24;
        value -= (i === 0 ? 4 : 3) * AutoMovieGeometryMath.exp(-along * along - across * across);
      }
      return value;
    }, 0);
    assert.equal(skin.ribs!(2), expected);
    assert.notEqual(expected, spanHumanSkin((angle) => cage.radius(2, angle), 0));
    for (const [, , asked, actual] of told) assert.notEqual(actual, asked);
    return count;
  });
  assert.deepEqual(counts, [2, 4]);
});

test("rib readings share only the live marks of one fit across a change and undo", () => {
  const work = [2, 4].map((count) => {
    let reads = 0;
    const samples = [true, false, true].map((paired) => {
      const mark = { place: 1, direction: 0, height: 0, above: 0.5, below: 0.5, width: 20 };
      const form: IHumanLimbForm = {
        stations: [0, 1, 2].map((place) => station(place, { ratio: 1 })),
        reach: { from: 0, root: 0, to: 2, depth: 0 },
        swellings: {
          flank: { ...mark, ...(paired && { paired: true as const }), besideRibs: true },
          rear: { ...mark, direction: 180, besideRibs: true },
          kept: { ...mark, direction: 10 },
        },
      };
      const told: Told[] = [];
      const skin = fitHumanLimb(form, {
        girths: [312, 336, 312],
        swellings: {
          get flank() {
            ++reads;
            return 3;
          },
          get rear() {
            ++reads;
            return 2;
          },
          kept: 1,
        },
      }, (...entry) => told.push(entry));
      const expected = spanHumanSkin((angle) => {
        const lift = (turn: number, height: number): number => {
          const across = AutoMovieGeometryMath.shortestDegrees(angle - turn) / mark.width;
          return height * AutoMovieGeometryMath.exp(-across * across);
        };
        return skin.radius(1, angle) - lift(0, 3) - (paired ? lift(180, 3) : 0) - lift(180, 2);
      }, 0);
      for (let i = 0; i < count; ++i) near(skin.ribs!(1), expected, 1e-9);
      assert.deepEqual(told, []);
      return expected;
    });
    assert.notEqual(samples[0], samples[1]);
    assert.equal(samples[0], samples[2]);
    return reads;
  });
  assert.deepEqual(work, [6, 6]);
});

test("only the fitted deltoid that crosses the shoulder line moves inward", (): void => {
  // A round arm of radius 50 clears a shoulder line 55 mm from the bone.
  // The peak of the deltoid projects through the line even after the
  // surrounding section has yielded to keep its girth.
  const girth: number = 100 * Math.PI;
  const draw = (height: number, ceiling?: number): IHumanLimbSkin => {
    const form: IHumanLimbForm = {
      stations: [0, 1, 2].map((place) => station(place, { ratio: 1, ...(place === 1 && { ceiling }) })),
      reach: { from: 0, root: 0, to: 2, depth: 0 },
      swellings: { deltoid: { place: 1, direction: 180, height: 0, width: 20, above: 0.3, below: 0.3 } },
    };
    return fitHumanLimb(form, { girths: [girth, girth, girth], swellings: { deltoid: height } },
      (name, _, asked, drawn) => assert.fail(`${name}: ${drawn} for ${asked}`));
  };
  const outside = (skin: IHumanLimbSkin): number => skin.radius(1, 180) - skin.middle(1)[0];
  const free = draw(15);
  assert.ok(outside(free) > 55);
  const under = draw(15, 55);
  near(outside(under), 55, 0.1);
  near(tapeHumanSkin(at(under, 1)), girth, 0.01);
  near(outside(draw(0, 55)), 50, 0.01);
});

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

  test("has a section between two measured ones that is as square as those, whatever the form has there", (): void => {
    const between = (square: number): IHumanLimbSkin => fit({ girths: [900, 672, 700, 750], sections: { 1: [241, 177] }, swellings: { muscle: 0 } }, {
      ...FORM, stations: [FORM.stations[0]!, FORM.stations[1]!, station(1.5, { square }), FORM.stations[2]!],
    }).skin;
    const [round, box]: IHumanLimbSkin[] = [-0.1, 0.2].map(between);
    for (let direction: number = 0; direction < 360; direction += 15) near(round!.radius(1.5, direction), box!.radius(1.5, direction), 0.1);
    near(tapeHumanSkin(at(round!, 1.5)), 700, 0.01);
  });

  test("runs the front over a station that gives none as if it were not there, and has its tape", (): void => {
    const waist: IHumanLimbForm.IStation = station(1, { section: "waist", front: 0.15 });
    const [first, , chest]: readonly IHumanLimbForm.IStation[] = FORM.stations;
    const lay = (between: readonly IHumanLimbForm.IStation[]): { skin: IHumanLimbSkin; told: Told[] } => fit(
      { girths: [900, 840, ...between.map(() => 800), 860], sections: { 1: [300, 230] }, swellings: { muscle: 0 }, breast: undefined },
      { ...FORM, stations: [first!, waist, ...between, chest!] });
    const free: IHumanLimbSkin = lay([]).skin;
    for (const front of [-0.1, 0.2]) {
      const { skin, told } = lay([station(1.6, { front, median: { front: null, behind: -90 } })]);
      assert.deepEqual(told, []);
      for (const place of [1.2, 1.4, 1.6, 1.8])
        near(skin.middle(place)[1] + skin.radius(place, 90), free.middle(place)[1] + free.radius(place, 90), 0.1);
      near(skin.middle(1.6)[1] - skin.radius(1.6, 270), -90, 0.1);
      near(tapeHumanSkin(at(skin, 1.6)), 800, 0.01);
    }
  });

  test("has corners over the chest that wane up to the notch, whatever the form has there", (): void => {
    const over = (square: number): IHumanLimbSkin => fit({
      girths: [900, 672, 907, 800, 700], swellings: { muscle: 0 }, sections: { 2: [280, 239] }, breast: undefined,
    }, { ...FORM, stations: [...FORM.stations, station(2.5, { square }), station(3, { level: "suprasternale" })] }).skin;
    const [round, box]: IHumanLimbSkin[] = [-0.1, 0.2].map(over);
    for (let direction: number = 0; direction < 360; direction += 15) near(round!.radius(2.5, direction), box!.radius(2.5, direction), 0.1);
    // How far the corner stands out of the ellipse with the same breadth and depth.
    const [chest, middle]: number[] = [2, 2.5].map((place) => {
      const [across, ahead]: number[] = [0, 90].map((way) => round!.radius(place, way));
      return round!.radius(place, 45) * AutoMovieGeometryMath.hypot(1 / across!, 1 / ahead!) / Math.SQRT2;
    });
    assert.ok(chest! > middle! && middle! > 1, `${chest} and ${middle}`);
  });

  test("keeps the girth and tells of a breadth that it cannot have", (): void => {
    const { skin, told } = fit({ sections: { 1: [300, 250] } });
    near(tapeHumanSkin(at(skin, 1)), 672, 0.01);
    assert.deepEqual(told.map(([measure, place, asked]) => [measure, place, asked]), [["waistBreadth", 1, 300], ["waistDepth", 1, 250]]);
    for (const [, , , , fit] of told) assert.match(fit!, /fixed corners/u);
  });

  test("has every other measure beside one that no skin reaches", (): void => {
    // A tape of 672 goes round no section that is broader or deeper than 336.
    for (const [size, measure] of [[[400, undefined], "waistBreadth"], [[undefined, 336], "waistDepth"]] as const) {
      const { skin, told } = fit({ sections: { 1: size } });
      assert.deepEqual(told.map(([name, place]) => [name, place]), [[measure, 1]], JSON.stringify(told));
      for (const [place, girth] of [[0, 900], [1, 672], [2, 840]] as const)
        near(tapeHumanSkin(at(skin, place)), girth, 0.01);
    }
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

  test("has both its sides and its front where they are stated, beside the tape, and only touches the wall", (): void => {
    for (const [beside, outside, front] of [[90, 100, 95], [75, 105, 90], [100, 120, 110]] as const) {
      const form: IHumanLimbForm = {
        ...FORM, reach: { ...FORM.reach, wall: [beside, beside, beside] },
        stations: [station(0, { beside: 60 }), station(1, { ratio: 1, beside, outside, median: { front } }), station(2, { beside: 60 })],
      };
      const { skin, told } = fit({ girths: [500, 640, 500], sections: undefined, breast: undefined }, form);
      assert.deepEqual(told, []);
      const [side, ahead]: readonly [number, number] = skin.middle(1);
      // Where the skin only touches the wall, the ease along the limb takes a quarter of 0.06 of its mean radius of at most 110.
      const less: number = beside - side - skin.radius(1, 0);
      assert.ok(less > -0.1 && less < 0.06 * 110 / 4 + 0.1, `${less}`);
      near(skin.radius(1, 180) - side, outside, 0.1);
      near(ahead + skin.radius(1, 90), front, 0.1);
      near(tapeHumanSkin(at(skin, 1)), 640, 0.01);
      // Round to the wall: a chord across 20 degrees stands as far inside as that of a circle and not flat against it.
      assert.ok(beside - side - skin.radius(1, 20) * AutoMovieGeometryMath.cos(20 * Math.PI / 180) > 3, `${skin.radius(1, 20)}`);
    }
  });

  test("reaches both its sides with its farthest points where a muscle stands beside the axis", (): void => {
    const form: IHumanLimbForm = {
      ...FORM, swellings: { muscle: { place: 1, direction: 335, height: 0.2, above: 0.5, below: 0.5, width: 20 } },
      stations: [station(0), station(1, { ratio: 1, beside: 90, outside: 100, median: { front: 95 } }), station(2)],
    };
    const { skin, told } = fit({ girths: [500, 640, 500], swellings: { muscle: 12 }, sections: undefined, breast: undefined }, form);
    assert.deepEqual(told, []);
    const [side]: readonly [number, number] = skin.middle(1);
    const inside: number[] = Array.from({ length: 91 }, (_, i) => side + skin.radius(1, (315 + i) % 360) * AutoMovieGeometryMath.cos((i - 45) * Math.PI / 180));
    near(Math.max(...inside), 90, 0.15);
    assert.ok(inside[45]! < 89, `${inside[45]}`);
  });

  test.each([0.7, 1.3])("is narrowest at the waist, though a muscle at %s leans on one side of it", (place): void => {
    const form: IHumanLimbForm = { ...FORM, swellings: { muscle: { ...FORM.swellings.muscle!, place } } };
    const { skin, told } = fit({ swellings: { muscle: 12 } }, form);
    assert.deepEqual(told, []);
    near(tapeHumanSkin(at(skin, 1)), 672, 0.01);
    // Between both neighbours no level is narrower by more than a tape reads.
    for (let level: number = 0.5; level <= 1.5; level += 0.02) {
      const girth: number = tapeHumanSkin(at(skin, level));
      assert.ok(girth >= 672 - 0.1, `${girth} at ${level}`);
    }
  });

  test("has no second waist beside one that is hardly narrower than its neighbours", (): void => {
    const form: IHumanLimbForm = { ...FORM, swellings: { muscle: { ...FORM.swellings.muscle!, place: 0.5, below: 0.15 } } };
    const { skin, told } = fit({ girths: [677, 672, 676], swellings: { muscle: 6 }, breast: undefined }, form);
    assert.deepEqual(told, []);
    // Own: 2 mm, the budget of a tape.
    for (let level: number = 0.1; level <= 1.9; level += 0.05) {
      const girth: number = tapeHumanSkin(at(skin, level));
      assert.ok(girth >= 672 - 2, `${girth} at ${level}`);
    }
  });

  test("leaves a trunk whose ribs are narrower than its waist without a turn there", (): void => {
    const { skin, told } = fit({ girths: [900, 772, 750], sections: undefined, breast: undefined });
    assert.deepEqual(told, []);
    assert.ok(tapeHumanSkin(at(skin, 0.9)) > 772 && tapeHumanSkin(at(skin, 1.1)) < 772);
  });

  test("has a least tape where the limb is least and not at the level that starts it", (): void => {
    // The back goes in all the way while the front turns at the middle station, so the limb is least beyond it.
    const taped = (more: Partial<IHumanLimbForm.IStation>): number[] => {
      const { skin, told } = fit({ girths: [900, 600, 640], swellings: { muscle: 0 }, sections: undefined, breast: undefined },
        { ...FORM, stations: [station(0), station(1, more), station(2, { front: 0.35 })] });
      assert.deepEqual(told, []);
      return [1, 1.1, 1.2, 1.3, 1.4].map((place) => tapeHumanSkin(at(skin, place)));
    };
    assert.ok(Math.min(...taped({})) < 599);
    near(Math.min(...taped({ least: 0.4 })), 600, 0.01);
  });

  test("has breasts that fill the tape over the bust", (): void => {
    const { skin, told } = fit();
    assert.deepEqual(told, []);
    near(tapeHumanSkin(at(skin, 2)), 840, 0.01);
    assert.ok(skin.radius(2, 45) > skin.radius(2, 270) + 10);
  });

  test("a stated attachment chord changes the support on fixed ribs and a conflicting chord stays visible", () => {
    const ribs = fit({ breast: undefined }).skin;
    const chord = (skin: IHumanLimbSkin): number => {
      const { place, direction, half } = skin.mound!;
      const point = (turn: number): [number, number] => {
        const r = ribs.radius(place, turn);
        return [r * AutoMovieGeometryMath.cos(turn * Math.PI / 180), r * AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
      };
      const [x, y] = point(direction - half);
      const [u, v] = point(direction + Math.min(half, Math.max(half / 2, 90 - direction)));
      return AutoMovieGeometryMath.hypot(x - u, y - v);
    };
    const reference = fit().skin;
    const baseWidth = chord(reference) - 1;
    const fitWidth = (width: number) => fit({ breast: { ...MEASURES.breast!, baseWidth: width } });
    const { skin, told } = fitWidth(baseWidth);
    assert.deepEqual(told, []);
    near(chord(skin), baseWidth, 0.1);
    near(tapeHumanSkin(at(skin, 2)), MEASURES.breast!.girth, 0.01);
    const impossible = fitWidth(MEASURES.breast!.girth);
    const miss = impossible.told.find(([name]) => name === "breastBaseWidth");
    assert.ok(miss);
    near(miss[3], chord(impossible.skin), 0.1);
  });

  test("fresh fits follow a changed projection on fixed ribs and recover the original profile", (): void => {
    const cold = fit();
    assert.deepEqual(cold.told, []);
    const ribs: number = cold.skin.ribs!(2);
    const height: number = cold.skin.mound!.height;
    // Only the bust tape changes. The rib cage and the separation of the
    // two points are still those of the original request.
    for (const girth of [852, 828, 840]) {
      const measurements = { ...MEASURES, breast: { width: 150, girth } };
      const fresh = fit(measurements);
      assert.deepEqual(fresh.told, []);
      near(fresh.skin.ribs!(2), ribs, 0.1);
      near(tapeHumanSkin(at(fresh.skin, 2)), girth, 0.01);
      if (girth !== 840) assert.equal(fresh.skin.mound!.height > height, girth > 840);
      else {
        assert.deepEqual(fresh.skin.rest, cold.skin.rest);
        for (let turn = 0; turn < 360; ++turn)
          assert.equal(fresh.skin.radius(2, turn), cold.skin.radius(2, turn));
      }
    }
  });

  test("has the foremost points of the breasts as far apart as they were asked for", (): void => {
    for (const width of [130, 150, 170]) {
      const { skin, told } = fit({ breast: { width, girth: 840 } });
      assert.deepEqual(told, []);
      const ahead = (direction: number): number => skin.radius(2, direction) * AutoMovieGeometryMath.sin(direction * Math.PI / 180);
      const point: number = Array.from({ length: 900 }, (_, i) => i / 10).reduce((best, direction) => (ahead(direction) > ahead(best) ? direction : best), 0);
      near(2 * skin.radius(2, point) * AutoMovieGeometryMath.cos(point * Math.PI / 180), width, 0.6);
    }
  });

  // ANSUR 1988 (32) leaves out breast tissue that extends beyond the rib cage, and its chest depth (36) goes over the breasts.
  test("has the breadth of the ribs and the depth over the breasts beside the tapes", (): void => {
    const own: IHumanLimbSkin = fit().skin;
    const [breadth, depth]: [number, number] = [own.ribs!(2), spanHumanSkin(at(own, 2), 90)];
    for (const share of [0.98, 1, 1.01]) {
      const { skin, told } = fit({ chest: [breadth * share, depth * share] });
      assert.deepEqual(told, []);
      near(skin.ribs!(2), breadth * share, 0.1);
      near(spanHumanSkin(at(skin, 2), 90), depth * share, 0.1);
      near(tapeHumanSkin(at(skin, 2)), 840, 0.01);
    }
  });

  // A muscle of 13 mm on the side of the chest: with the calliper over it, the ribs would lie 26 mm too narrow and the tape in their corners.
  test.each([[undefined, 13], [undefined, 0], [{ width: 185, girth: 907 }, 13]] as const)(
    "has the stated breadth on its ribs and its muscles outside them, with %j and a muscle of %s", (breast, latissimus): void => {
      const { skin, told } = fit({
        girths: [900, 672, breast ? 797 : 907], swellings: { latissimus },
        ...(breast ? { sections: undefined, chest: [280, 239] as const, breast } : { sections: { 2: [280, 239] }, breast: undefined }),
      }, {
        ...FORM, swellings: { latissimus: { place: 2, direction: 0, height: 0, above: 0.5, below: 0.3, width: 32, paired: true, besideRibs: true } },
      });
      assert.deepEqual(told, []);
      near(skin.ribs!(2), 280, 0.1);
      const beyond: number = spanHumanSkin(at(skin, 2), 0) - 280;
      assert.ok(latissimus ? beyond > latissimus : Math.abs(beyond) <= 0.1, `${beyond} beyond the ribs`);
      near(spanHumanSkin(at(skin, 2), 90), 239, 0.1);
      near(tapeHumanSkin(at(skin, 2)), 907, 0.01);
    });

  // The arc of the back lies 143 mm behind the middle of the average man's chest and 96 behind that of the average woman's.
  test.each([
    ["a man", undefined, 16], ["a man", -143, 16], ["a woman", undefined, 0], ["a woman", -96, 0],
  ] as const)("has the breadth, the depth and the tape of the chest of %s at once, with its back at %s", (who, behind, pectoral): void => {
    const [breadth, depth, tape] = [280, 239, 907];
    const { skin, told } = fit({
      girths: [900, 672, who === "a man" ? tape : 797], swellings: { pectoral },
      ...(who === "a man" ? { sections: { 2: [breadth, depth] }, breast: undefined }
        : { sections: undefined, chest: [breadth, depth] as const, breast: { width: 185, girth: tape } }),
    }, {
      ...FORM,
      stations: FORM.stations.map((one, i) => (i === 2 && behind ? { ...one, median: { behind } } : one)),
      swellings: { pectoral: { place: 2, direction: 58, height: 0, above: 0.3, below: 0.2, width: 32, paired: true } },
    });
    assert.deepEqual(told, []);
    near(spanHumanSkin(at(skin, 2), 0), breadth, 0.1);
    near(spanHumanSkin(at(skin, 2), 90), depth, 0.1);
    near(tapeHumanSkin(at(skin, 2)), tape, 0.01);
    if (behind) near(-skin.radius(2, 270), behind, 0.1);
    if (who === "a woman") {
      // The point specified by the two callipers must lie on the actual skin, even with no back landmark.
      const front = depth - skin.radius(2, 270);
      const turn = AutoMovieGeometryMath.atan2(front, 185 / 2);
      const radius = skin.radius(2, turn * 180 / Math.PI);
      near(radius * AutoMovieGeometryMath.sin(turn), front, 0.1);
      near(radius * AutoMovieGeometryMath.cos(turn), 185 / 2, 0.1);
    }
  });

  test("a trunk fits both calipers and its tape at the two actual crests", () => {
    const { skin, told } = fit({
      girths: [900, 672, 797],
      swellings: {},
      sections: undefined,
      chest: [280, 239],
      breast: { width: 185, girth: 907 },
    }, { ...FORM, hip: HUMAN_TRUNK_FORM.hip, swellings: {} });
    assert.deepEqual(told, []);
    const radius = at(skin, 2);
    near(spanHumanSkin(radius, 0), 280, 0.1);
    near(spanHumanSkin(radius, 90), 239, 0.1);
    near(tapeHumanSkin(radius), 907, 0.01);
    // An independent angular scan includes both ends of each half.
    // Half of a 0.02 degree step on a 200 mm radius is under 0.04 mm.
    for (const side of [-1, 1]) {
      let front = -Infinity;
      let aside = 0;
      for (let i = 0; i <= 4500; ++i) {
        const angle = 90 + side * i / 50;
        const length = radius(angle);
        const depth = length * AutoMovieGeometryMath.sin(angle * Math.PI / 180);
        if (depth <= front) continue;
        front = depth;
        aside = length * AutoMovieGeometryMath.cos(angle * Math.PI / 180);
      }
      near(aside, -side * 185 / 2, 0.1);
      near(front + radius(270), 239, 0.1);
      assert.ok(front > radius(90));
    }
  });

  test("tells of a chest that is too large for the tape over the bust, and keeps that tape", (): void => {
    const { skin, told } = fit({ chest: [320, 260] });
    assert.deepEqual(told.map(([measure, place, asked]) => [measure, place, asked]),
      [["chestBreadth", 2, 320], ["chestDepth", 2, 260]], JSON.stringify(told));
    // Read both actual crests independently. A stationary point beside a higher
    // inner ridge does not establish the spacing or the depth of the chest.
    const crests = [-1, 1].map((side) => {
      let front: number = -Infinity;
      let aside: number = 0;
      for (let i = 0; i <= 9000; ++i) {
        const turn: number = 90 + side * i / 100;
        const radius: number = skin.radius(2, turn);
        const z: number = radius * AutoMovieGeometryMath.sin(turn * Math.PI / 180);
        if (z > front) {
          front = z;
          aside = radius * AutoMovieGeometryMath.cos(turn * Math.PI / 180);
        }
      }
      return { front, aside };
    });
    near(crests[0]!.aside - crests[1]!.aside, 150, 0.1);
    const back: number = Math.max(...Array.from({ length: 9001 }, (_, i) => {
      const turn: number = 180 + i / 50;
      return -skin.radius(2, turn) * AutoMovieGeometryMath.sin(turn * Math.PI / 180);
    }));
    const depth: number = Math.max(crests[0]!.front, crests[1]!.front) + back;
    near(told[0]![3], skin.ribs!(2), 0.1);
    near(told[1]![3], depth, 0.1);
    near(depth / skin.ribs!(2), 260 / 320, 1e-4);
    for (const [, , , , fit] of told) assert.match(fit!, /short tape/u);
    for (const [, , asked, drawn] of told) assert.ok(drawn < asked && drawn > 0.85 * asked, `${drawn} for ${asked}`);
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

  test.each([
    ["the tape alone", {}, 12],
    // The sizes of the chest are found together, so they settle in as many rounds as the others need.
    ["the breadth and the depth over them as well", { chest: [265, 215] }, 12],
    // No four sizes meet this breadth and this tape. The chest rests all the same.
    ["a chest that none has", { chest: [330, 270] }, 12],
  ] as const)("rests within a few rounds with %s", (_, more, most): void => {
    let rounds: number = 0;
    fit({ ...more, owns: { get 0(): string { ++rounds; return "base"; } } });
    assert.ok(rounds > 0 && rounds <= most, `${rounds} rounds`);
  });

  // The bust lies between two stations, so the ribs under it and the chest answer one another. A rib whose corners and radius each
  // followed a round later swung for all sixty rounds on the average woman and ended with its tape off.
  test("rests within a few rounds where the ribs under a bust beside its station carry their tape in the corners", (): void => {
    let rounds: number = 0;
    const { skin, told } = fit({
      girths: [900, 672, 820, 797, 740], swellings: { muscle: 0 }, chest: [265, 225], breast: { width: 160, girth: 850 },
      owns: { get 0(): string { ++rounds; return "base"; } },
    }, {
      ...FORM, breast: { ...FORM.breast!, place: 2.1 }, reach: { ...FORM.reach, to: 2.8 },
      stations: [...FORM.stations.slice(0, 2), station(1.7, { median: { front: null, behind: -96 } }), FORM.stations[2]!, station(2.7)],
    });
    assert.deepEqual(told, []);
    near(tapeHumanSkin(at(skin, 1.7)), 820, 0.01);
    // The rib stands on the straight line from the waist to the chest, and its tape is longer than a round one there.
    const [low, wide, high]: number[] = [1, 1.7, 2].map((place) => skin.ribs!(place));
    near(wide!, low! + (high! - low!) * 0.7, 0.1);
    assert.ok(rounds > 0 && rounds <= 12, `${rounds} rounds`);
  });

  // The trunk is fitted once for each level of the bust, and only the first fit has to look for its chest.
  test("a fit that starts where that of nearly the same form rested has the same skin in fewer trials", (): void => {
    const measures: IHumanLimbMeasures = { ...MEASURES, chest: [265, 215] };
    const higher: IHumanLimbForm = { ...FORM, breast: { ...FORM.breast!, place: 2.02 } };
    const { rest } = fitHumanLimb(FORM, measures);
    const [cold, warm] = [undefined, rest].map((earlier) => fitHumanLimb(higher, measures, undefined, earlier));
    for (const place of [0, 0.5, 1, 1.5, 2, 2.02]) for (let turn: number = 0; turn < 360; turn += 15)
      near(warm!.radius(place, turn), cold!.radius(place, turn), 0.05);
    near(tapeHumanSkin(at(warm!, 2.02)), 840, 0.01);
    assert.ok(warm!.rest!.trials < 0.8 * cold!.rest!.trials, `${warm!.rest!.trials} for ${cold!.rest!.trials} trials`);
    assert.ok(warm!.rest!.rounds < cold!.rest!.rounds, `${warm!.rest!.rounds} for ${cold!.rest!.rounds} rounds`);
    // Other stations have nowhere to take it up.
    const more: IHumanLimbForm = { ...FORM, stations: [...FORM.stations, station(2.05)] };
    const four: IHumanLimbMeasures = { ...measures, girths: [...measures.girths, 750] };
    assert.deepEqual(fitHumanLimb(more, four, undefined, rest).rest, fitHumanLimb(more, four).rest);
  });

  test("a larger chest with the same proportions fits the same corners and projection", () => {
    const factor = 1.2;
    const chest = [265, 215] as const;
    const one = fit({ chest });
    const other = fit({
      girths: MEASURES.girths.map((girth) => factor * girth),
      sections: { 1: [241 * factor, 177 * factor] },
      chest: [chest[0] * factor, chest[1] * factor],
      swellings: { muscle: 4 * factor },
      breast: { width: 150 * factor, girth: 840 * factor },
    });
    assert.deepEqual(other.told.map(([name]) => name), one.told.map(([name]) => name));
    for (const turn of [0, 45, 90, 135, 180, 225, 270, 315])
      near(other.skin.radius(2, turn), factor * one.skin.radius(2, turn), 0.02);
    near(tapeHumanSkin(at(other.skin, 2)), factor * 840, 0.01);
  });

  test("has a tape that reads every direction once", (): void => {
    const { skin } = fit();
    let read: number = 0;
    const taped: number = tapeHumanSkin((direction) => {
      ++read;
      return skin.radius(2, direction);
    });
    assert.equal(read, 360);
    near(taped, 840, 0.01);
  });

  test("is the same for the same measures", (): void => {
    const [{ skin: one, told }, { skin: other, told: again }] = [fit(), fit()];
    assert.deepEqual(told, again);
    for (const { place } of FORM.stations) {
      assert.deepEqual(one.middle(place), other.middle(place));
      for (let direction: number = 0; direction < 360; direction += 15) assert.equal(one.radius(place, direction), other.radius(place, direction));
    }
  });

  test("prepares lifts once per request and reuses the single walled skin without rebuilding splines", (): void => {
    let heightReads = 0;
    let wallReads = 0;
    const wall = [90, 90, 90] as const;
    const reach: IHumanLimbForm.IReach = {
      ...FORM.reach,
      get wall() {
        ++wallReads;
        return wall;
      },
    };
    const form: IHumanLimbForm = {
      ...FORM,
      reach,
      stations: [
        station(0, { beside: 60 }),
        station(1, { ratio: 1, beside: 90, outside: 100, median: { front: 95 } }),
        station(2, { beside: 60 }),
      ],
    };
    const swellings: Record<string, number> = {
      get muscle() {
        ++heightReads;
        return 4;
      },
    };
    const { skin, told } = fit({ girths: [500, 640, 500], swellings, sections: undefined, breast: undefined }, form);
    assert.deepEqual(told, []);
    // Heights are read once at request setup instead of once (or twice on walled legs) per round.
    assert.equal(heightReads, 1);
    // The reach object's wall is read once per round (cut) plus setup and final return, never duplicated for whole.
    assert.ok(wallReads <= 20, `wall reads ${wallReads}`);
    near(tapeHumanSkin(at(skin, 1)), 640, 0.01);
  });

  test("a non-last rib trial replays its own corner relief after an edit and undo", () => {
    const form: IHumanLimbForm = {
      stations: [
        station(0), station(1, { section: "waist" }),
        station(1.7, { median: { front: null, behind: -96 } }),
        station(2, { section: "chest", square: 0.25 }), station(2.7),
      ],
      swellings: {},
      breast: { place: 1.95, half: 32, fold: 0.25, upper: 0.6 },
      reach: { from: -0.1, root: 0, to: 2.8, depth: 0.1 },
    };
    // The 822 mm case reports a miss on the selected trial. The 837 mm
    // case also wins early but has no missed tape to report.
    const samples = [822, 837, 802, 822].map((girth) => {
      const sizes: IHumanLimbMeasures = {
        girths: [900, 672, girth, 797, 740], swellings: {},
        sections: { 1: [241, 177] }, chest: [265, 225], breast: { width: 160, girth: 850 },
      };
      const notes: Told[] = [];
      const skin = fitHumanLimb(form, sizes, (...row) => notes.push(row));
      const rest = skin.rest!;
      if (girth === 837) assert.deepEqual(notes, []);
      if (girth === 822) {
        assert.equal(rest.rounds, 60);
        assert.ok((rest.relief[2] ?? 0) > 0);
        if (notes.length > 0) {
          const trial = /^Trial (\d+)\/(\d+)/.exec(notes[0]?.[4] ?? "");
          assert.ok(trial && Number(trial[1]) < Number(trial[2]), JSON.stringify(notes));
        }
      }
      const resumed = fitHumanLimb(form, sizes, undefined, rest);
      assert.ok(resumed.rest!.rounds <= 60);
      for (const fit of [skin, resumed]) {
        // Replay the fitted rib using just the measured neighbours and
        // the saved relief. A later trial can have different corners.
        const { stations, radii, relief } = fit.rest!;
        const low = stations[1]!;
        const rib = stations[2]!;
        const high = stations[3]!;
        const t = (rib.place - low.place) / (high.place - low.place);
        const back = (1 - t) * low.square + t * high.square;
        const front = (1 - t) * (low.squareAhead ?? low.square) + t * (high.squareAhead ?? high.square);
        const extra = Math.min(relief[2] ?? 0, HUMAN_SQUARE_LIMITS[1] - Math.max(back, front));
        const rows = [...stations];
        rows[2] = { ...rib, square: back + extra, squareAhead: front + extra };
        assert.deepEqual(rows[2], rib);
        const replay = shapeHumanLimb({ ...form, stations: rows }, radii, {}, fit.mound);
        for (let turn = 0; turn < 360; ++turn)
          assert.equal(replay.radius(rib.place, turn), fit.radius(rib.place, turn));
      }
      return { rest, notes, radii: Array.from({ length: 32 }, (_, i) => skin.radius(1.7, i * 360 / 32)) };
    });
    assert.notDeepEqual(samples[0]!.radii, samples[1]!.radii);
    assert.notDeepEqual(samples[1]!.radii, samples[2]!.radii);
    assert.deepEqual(samples[0], samples[3]);
  });

  test("Restore the relief of the winning limb trial and index edited chest rows once", () => {
    const counts = [16, 32].map((n) => {
      const step = 0.75 / (n + 1);
      const form: IHumanLimbForm = {
        ...FORM,
        breast: { ...FORM.breast!, place: 2.01 },
        reach: { ...FORM.reach, to: 2.8 },
        stations: [
          ...FORM.stations,
          ...Array.from({ length: n }, (_, i) =>
            station(2 + (i + 1) * step, { median: { front: null } })),
          station(2.75, { level: "suprasternale" }),
        ],
      };
      const sizes = {
        girths: [900, 672, 797, ...Array.from({ length: n + 1 }, (_, i) => 797 - 60 * (i + 1) / (n + 1))],
        swellings: { muscle: 0 }, chest: [265, 225] as const, breast: { width: 160, girth: 850 },
      };
      // Each intermediate notch row also has a floating front. The
      // union of these edits must not scan the changing row list.
      const edited = (rows: unknown): boolean => Array.isArray(rows) && Array.isArray(rows[0]) &&
        rows[0].length === 3 && rows[0][0] === 2 && rows[0][1]?.section === "chest";
      const look = vi.spyOn(Array.prototype, "findIndex");
      const contains = vi.spyOn(Array.prototype, "some");
      const result = (() => {
        try {
          const fast = fit(sizes, form);
          const scans = look.mock.contexts.filter(edited).length + contains.mock.contexts.filter(edited).length;
          return { fast, scans };
        } finally {
          contains.mockRestore();
          look.mockRestore();
        }
      })();
      const full = fit(sizes, { ...form, reach: { ...form.reach, wall: [1000, 1000, 1000, 1000] } });
      assert.deepEqual(result.fast.told, full.told);
      assert.deepEqual(result.fast.skin.rest, full.skin.rest);
      for (let turn = 0; turn < 360; ++turn)
        assert.equal(result.fast.skin.radius(2.01, turn), full.skin.radius(2.01, turn));
      return result.scans;
    });
    assert.deepEqual(counts, [0, 0]);
  });

  test.each([1.95, 2.05])("chest trials at %s follow moving ribs on both sides of a fixed rear landmark", (place) => {
    // A distant wall cannot touch these sections. It makes every trial
    // run the full loft, including the back of the intermediate ribs.
    const form: IHumanLimbForm = {
      ...FORM,
      breast: { ...FORM.breast!, place },
      stations: [
        FORM.stations[0]!, FORM.stations[1]!, station(1.7), FORM.stations[2]!, station(2.7),
      ],
      reach: { ...FORM.reach, to: 2.8, even: true },
    };
    const sizes: IHumanLimbMeasures = {
      girths: [900, 672, 780, 797, 740],
      swellings: { muscle: 4 },
      chest: [265, 225],
      breast: { width: 160, girth: 850 },
    };
    // Measure the actual mirrored solves. The trial edits its values
    // in place, so inspect each input before that storage is reused.
    const measure = (input: IHumanLimbForm) => {
      const width: number = 2 * input.stations.length - 1;
      const original = AutoMovieGeometryNaturalSpline.create;
      let curved: number = 0;
      let constant: number = 0;
      const solves = vi.spyOn(AutoMovieGeometryNaturalSpline, "create").mockImplementation((knots, values) => {
        if (knots.length === width) {
          if (values.every((value) => value === values[0])) ++constant;
          else ++curved;
        }
        return original(knots, values);
      });
      try {
        const result = fit(sizes, input);
        return { ...result, curved, constant };
      } finally {
        solves.mockRestore();
      }
    };
    const fast = measure(form);
    const full = measure({ ...form, reach: { ...form.reach, wall: [1000, 1000, 1000, 1000] } });
    // Every median offset is zero. A constant line needs no spline.
    // Ribs, however, change at each trial. Rebuilding all stations
    // behind the distant wall must require more curved solves.
    assert.equal(fast.constant, 0);
    assert.equal(full.constant, 0);
    assert.ok(fast.curved > 0 && fast.curved < full.curved, `${fast.curved} vs ${full.curved} solves`);
    assert.deepEqual(fast.told, full.told);
    assert.deepEqual(fast.skin.rest, full.skin.rest);
    assert.deepEqual(fast.skin.mound, full.skin.mound);
    for (const level of [1.7, place, 2, 2.7]) {
      assert.deepEqual(fast.skin.middle(level), full.skin.middle(level));
      for (let turn = 0; turn < 360; ++turn)
        assert.equal(fast.skin.radius(level, turn), full.skin.radius(level, turn));
    }
  });

  test("chest and under-breast trials sample only their own station without rebuilding splines over untouched stations", (): void => {
    const run = (breastPlace: number, cornerAt?: number): { readonly skin: IHumanLimbSkin; readonly ratioReads: number; readonly told: Told[] } => {
      let ratioReads: number = 0;
      const hipStation: IHumanLimbForm.IStation = {
        ...station(0),
        get ratio(): number {
          ++ratioReads;
          return 0.8;
        },
      };
      const form: IHumanLimbForm = {
        ...FORM,
        breast: { ...FORM.breast!, place: breastPlace, fold: 0.25 },
        reach: { ...FORM.reach, to: 2.8 },
        stations: [
          hipStation,
          FORM.stations[1]!,
          station(1.7, { median: { front: null, behind: -96 } }),
          FORM.stations[2]!,
          station(cornerAt ?? 2.7, cornerAt !== undefined ? { corner: "front" } : {}),
        ],
      };
      const { skin, told } = fit({
        girths: [900, 672, 820, 797, 740],
        swellings: { muscle: 0 },
        chest: [265, 225],
        breast: { width: 160, girth: 850 },
      }, form);
      return { skin, ratioReads, told };
    };
    const direct = run(2);
    const beside = run(2.05);
    const fullSpline = run(2.05, 2.25);
    assert.deepEqual(direct.told, []);
    assert.deepEqual(beside.told, []);
    assert.deepEqual(fullSpline.told, []);
    near(tapeHumanSkin(at(direct.skin, 1.7)), 820, 0.01);
    near(tapeHumanSkin(at(direct.skin, 2)), 850, 0.01);
    near(direct.skin.ribs!(2), 265, 0.1);
    near(spanHumanSkin(at(direct.skin, 2), 90), 225, 0.1);
    near(tapeHumanSkin(at(beside.skin, 2.05)), 850, 0.01);
    near(beside.skin.ribs!(2.05), 265, 0.1);
    // Both direct knot sampling and beside-knot local spline updates avoid re-reading untouched station 0 inside missesOf.
    assert.ok(direct.ratioReads <= 15, `direct ratioReads=${direct.ratioReads}`);
    assert.ok(beside.ratioReads <= 20, `beside ratioReads=${beside.ratioReads}`);
    // Positive control: placing a front corner within HUMAN_MEDIAN_CORNER.way forces full spline rebuilds over all stations.
    assert.ok(fullSpline.ratioReads >= 2.5 * beside.ratioReads, `fullSpline ratioReads=${fullSpline.ratioReads} vs beside=${beside.ratioReads}`);
  });
});
