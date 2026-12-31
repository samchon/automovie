import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_SMALL_TOE_FORM } from "./HUMAN_SMALL_TOE_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { partHumanToes } from "./partHumanToes";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { standHumanTube } from "./standHumanTube";

const RADIUS: number = 8;
const LENGTH: number = 20;
/** Three cells of the skin. */
const GAP: number = 3 * HUMAN_DIGIT_DETAIL;
/** A place in the web and one before it. */
const [WEB, FREE]: readonly [number, number] = [1.2, 2.3];

test.each([1, 2])("the unscaled middle toe shares the original sections in %d feet", (count): void => {
  let copies = 0;
  for (let i = 0; i < count; ++i) {
    const middle = HUMAN_TOE_FORMS.middletoe!;
    assert.equal(middle.joints[1], "leftToe3Proximal");
    assert.deepEqual(middle.skin, HUMAN_SMALL_TOE_FORM);
    for (const [k, station] of middle.skin.stations.entries())
      if (station !== HUMAN_SMALL_TOE_FORM.stations[k]) ++copies;
    assert.notDeepEqual(HUMAN_TOE_FORMS.indextoe!.skin.stations, middle.skin.stations);
  }
  assert.equal(copies, 0);
});

/** A straight round toe that runs forward from its root, in millimetres. */
function toeAt(left: number, root: number): IHumanLimbTube {
  return {
    reach: { from: 0, root: 0, to: 3, depth: 0 }, girdle: RADIUS,
    frame: (place) => ({ origin: [left, 0, root + LENGTH * place], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    bearing: ([x, y]: AutoMovieVector3Tuple): ReturnType<IHumanLimbTube["bearing"]> => ({ direction: AutoMovieGeometryMath.atan2(y, x - left) * 180 / Math.PI, out: AutoMovieGeometrySolidVector.unit([x - left, y, 0]) ?? [1, 0, 0] }),
    at: (place, direction) => {
      const turn: number = direction * Math.PI / 180;
      return [left + RADIUS * AutoMovieGeometryMath.cos(turn), RADIUS * AutoMovieGeometryMath.sin(turn), root + LENGTH * place];
    },
    placeOf: ([, , z]) => (z - root) / LENGTH,
    over: ([x, y]: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(x - left, y) - RADIUS,
  };
}

/** Skins of two toes where they face each other, so far forward on the foot. */
function facing([one, other]: readonly IHumanLimbTube[], forward: number): [number, number] {
  return [one!.at(one!.placeOf([0, 0, forward])!, 0)[0], other!.at(other!.placeOf([0, 0, forward])!, 180)[0]];
}

test("borrowed toe contacts leave public frames, inverse points and callbacks independent", () => {
  const fit = prepareHumanLimbFit(HUMAN_SMALL_TOE_FORM, { ballOfFootCircumference: 230 });
  const bent = (x: number) => fit([
    [0, 10, 0], [x, 11, 150], [x + 1, 10, 175], [x + 2, 9, 191], [x + 2, 10, 205],
  ], [0, 1, 0]);
  const left = bent(-8);
  const right = bent(8);
  const ground = (tube: IHumanLimbTube) => standHumanTube(tube, [tube.frame(1).origin, tube.frame(4).origin], "end");
  const a = ground(left);
  const b = ground(right);
  const frame = a.frame(1.25);
  const original = structuredClone(frame);
  const retained: AutoMovieVector3Tuple[] = [];
  const foreign = ground({
    ...right,
    placeOf(point) {
      retained.push(point);
      return right.placeOf(point);
    },
  });
  assert.equal(foreign.over.borrow, undefined);
  const pair = partHumanToes([a, b])[0]!;
  const direct = partHumanToes([a, foreign])[0]!;
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  const point = a.at(2.25, 30);
  const fixed = b.over.from!(point);
  const expected = b.over(point, 2);
  const saved: AutoMovieVector3Tuple[] = [];
  b.over(point, 2, (skin, centre) => {
    saved.push(skin, centre!);
    b.placeOf(a.at(3, 120));
  });
  const first = structuredClone(saved);
  for (const place of [2.25, 1.4, 3.75, 2, 1.25]) {
    b.over.borrow!.origin(place, out);
    assert.deepEqual(out, b.frame(place).origin);
    for (const turn of [0, 45, 180, 270])
      assert.deepEqual(pair.at(place, turn), direct.at(place, turn));
  }
  assert.equal(new Set(retained).size, 20);
  assert.deepEqual(frame, original);
  assert.deepEqual(saved, first);
  assert.equal(fixed(2), expected);
  // A coordinate accessor can issue a second query during the inverse shear.
  const nested = new Proxy(point, {
    get(target, property) {
      if (property === "1") b.over([12, 6, 160], 1.5);
      return Reflect.get(target, property);
    },
  });
  assert.equal(b.over(nested, 2), expected);
});

test.each([8, 16])("the web projects a fixed bone once across %i grounded toe bearings", (n) => {
  const centre = toeAt(0, 0);
  const neighbour = toeAt(15, 2);
  const standing = standHumanTube(neighbour, [neighbour.frame(1).origin, neighbour.frame(3).origin], "end");
  const direct = partHumanToes([centre, { ...standing, over: (point, place) => standing.over(point, place) }])[0]!;
  let projected = 0;
  let distances = 0;
  const over: IHumanLimbTube["over"] = (point, place) => standing.over(point, place);
  over.from = (point) => {
    ++projected;
    const gap = standing.over.from!(point);
    return (place) => {
      ++distances;
      return gap(place);
    };
  };
  const joined = partHumanToes([centre, { ...standing, over }])[0]!;
  for (const place of [FREE, FREE + 0.1, FREE]) {
    const before = projected;
    for (let i = 0; i < n; ++i)
      assert.deepEqual(joined.at(place, i * 360 / n), direct.at(place, i * 360 / n));
    assert.equal(projected, before + 1);
    assert.equal(distances, n * projected);
  }
});

test.each([8, 16])("the web reads only bones that meet its %d sections", (count): void => {
  let frames = 0;
  let reads = 0;
  const original = toeAt(0, 0);
  const centre: IHumanLimbTube = {
    ...original,
    frame(place) {
      ++frames;
      const frame = original.frame(place);
      const x = frame.origin[0];
      Object.defineProperty(frame.origin, 0, { get() {
        ++reads;
        return x;
      } });
      return frame;
    },
  };
  const left = toeAt(-15, 0);
  const right = toeAt(15, 0);
  const absent = { ...right, placeOf: () => null };
  const separate = partHumanToes([absent, centre, absent])[1]!;
  const joined = partHumanToes([left, centre, right])[1]!;
  for (let i = 0; i < count; ++i)
    assert.deepEqual(separate.at(WEB, i), original.at(WEB, i));
  assert.deepEqual([frames, reads], [0, 0]);
  for (let i = 0; i < count; ++i) {
    const point = joined.at(FREE, 0);
    assert.ok(Math.abs(point[0] - (15 - GAP) / 2) < 0.1);
  }
  // A row shares its centre. Each ray needs at most two differences,
  // two neighbour distances and one original skin offset.
  assert.equal(frames, 1);
  assert.ok(reads > 0 && reads <= 5 * count, `${reads} reads for ${count} rays`);
  for (let i = 1; i <= count; ++i) {
    const place = FREE + i / 100;
    for (const turn of [0, 180]) {
      const point = joined.at(place, turn);
      assert.ok(Math.abs(point[0] - (turn === 0 ? 1 : -1) * (15 - GAP) / 2) < 0.1);
      assert.equal(point[2], LENGTH * place);
    }
  }
  assert.equal(frames, count + 1);
  assert.ok(reads <= 5 * 3 * count);
});

test.each([8, 16])("a closed web skips the neighbour on %d outward rays and reaches it on the inside", (count) => {
  const toe = toeAt(0, 0);
  const apart = 2 * RADIUS + 5;
  const neighbour = toeAt(apart, 0);
  let distances = 0;
  const joined = partHumanToes([toe, {
    ...neighbour,
    over(...args) {
      ++distances;
      return neighbour.over(...args);
    },
  }])[0]!;
  for (let i = 0; i < count; ++i) {
    const place = WEB + i / 100;
    assert.deepEqual(joined.at(place, 180), toe.at(place, 180));
  }
  assert.equal(distances, 0);
  for (let i = 0; i < count; ++i) {
    const [x] = joined.at(WEB + i / 100, 0);
    // Each equal toe supplies half the gap plus the overlap needed for the web.
    assert.ok(Math.abs(x - (apart + GAP) / 2) < 0.01);
  }
  assert.equal(distances, count);
});

test("before the web, toes that touch part by three cells, each by the same", (): void => {
  for (const between of [0.8 * RADIUS, 2 * RADIUS - 1]) for (const shift of [0, 4]) {
    const [one, other]: [number, number] = facing(partHumanToes([toeAt(0, 0), toeAt(between, shift)]), FREE * LENGTH + shift);
    assert.ok(other - one >= GAP - 1e-9, `${between}: ${other - one}`);
    assert.ok(Math.abs((one + other - between) / 2) < 1e-9);
  }
});

test("in the web the skins reach into each other, however far apart the toes lie", (): void => {
  for (const between of [0.8 * RADIUS, 2 * RADIUS - 1, 2 * RADIUS + 0.5, 2 * RADIUS + 5]) {
    const [one, other]: [number, number] = facing(partHumanToes([toeAt(0, 0), toeAt(between, 0)]), WEB * LENGTH);
    assert.ok(one - other >= GAP - 1e-9, `${between}: ${one - other}`);
  }
});

test("the gap opens steadily, without a pocket and without a fold", (): void => {
  for (const between of [0.8 * RADIUS, 2 * RADIUS + 3]) {
    const toes: IHumanLimbTube[] = partHumanToes([toeAt(0, 0), toeAt(between, 2)]);
    let last: number = -Infinity;
    for (let forward: number = LENGTH; forward < 2.6 * LENGTH; forward += 0.25) {
      const [one, other]: [number, number] = facing(toes, forward);
      assert.ok(other - one >= last - 1e-9, `${between} at ${forward}`);
      assert.ok(Math.abs((one + other - between) / 2) < 1e-9);
      last = other - one;
    }
  }
});

test("toes that lie farther apart than the gap keep their skin before the web", (): void => {
  const [one, other]: [number, number] = facing(partHumanToes([toeAt(0, 0), toeAt(2 * RADIUS + 7, 0)]), FREE * LENGTH);
  assert.ok(Math.abs(other - one - 7) < 0.01);
});

test("the back and the sole of a toe keep their skin", (): void => {
  const plain: IHumanLimbTube = toeAt(0, 0);
  const [toe] = partHumanToes([plain, toeAt(2 * RADIUS, 0)]);
  for (const place of [WEB, FREE]) for (const direction of [90, 180, 270])
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(toe!.at(place, direction), plain.at(place, direction))) < 1e-3);
});

test("a toe alone keeps its skin", (): void => {
  const plain: IHumanLimbTube = toeAt(0, 0);
  const point: AutoMovieVector3Tuple = plain.at(WEB, 30);
  const [single]: IHumanLimbTube[] = partHumanToes([plain]);
  assert.equal(single, plain);
  assert.deepEqual(single!.at(WEB, 30), point);
});

test.each([8, 16])("both skins leave the web tangentially over %d sections", (count): void => {
  for (const stagger of [0, 4]) {
    const toes = partHumanToes([toeAt(0, 0), toeAt(15, stagger)]);
    // For straight bones the mean place is measured from the midpoint
    // of their roots. The transition runs from 31 to 44 mm beyond it.
    const start = 31 + stagger / 2;
    const end = 44 + stagger / 2;
    const step = 0.008 / count;
    const first = facing(toes, start);
    const last = facing(toes, end);
    assert.ok(first[0] - first[1] >= GAP - 1e-9);
    assert.ok(last[1] - last[0] >= GAP - 1e-9);
    for (const level of [end, start]) {
      const before = facing(toes, level - step);
      const at = facing(toes, level);
      const after = facing(toes, level + step);
      for (const side of [0, 1] as const) {
        const incoming = (at[side] - before[side]) / step;
        const outgoing = (after[side] - at[side]) / step;
        // A cubic with zero endpoint slopes moves by at most three
        // times the full change times the squared fraction of the run.
        const run = end - start;
        const bound = 3 * Math.abs(last[side] - first[side]) * step / (run * run);
        assert.ok(Math.abs(incoming - outgoing) <= bound + 1e-9, `${incoming} to ${outgoing} at ${level} mm`);
      }
    }
    for (let i = 1; i < count; ++i) {
      const offset = (end - start) * i / count;
      const low = facing(toes, start + offset);
      const high = facing(toes, end - offset);
      for (const side of [0, 1] as const)
        assert.ok(Math.abs(low[side] + high[side] - first[side] - last[side]) < 1e-9);
    }
  }
});

test("physical toe gap and web coordinates stay invariant across sampling cell sizes", (): void => {
  const pair: readonly IHumanLimbTube[] = [toeAt(0, 0), toeAt(2 * RADIUS - 1, 0)];
  const fineNotes: IAutoMovieConstructionDiagnostic[] = [];
  const nominalNotes: IAutoMovieConstructionDiagnostic[] = [];
  const coarseNotes: IAutoMovieConstructionDiagnostic[] = [];
  const fine = partHumanToes(pair, { scale: 1, detail: 0.35, report: (note) => fineNotes.push(note) });
  const nominal = partHumanToes(pair, { scale: 1, detail: 0.7, report: (note) => nominalNotes.push(note) });
  const coarse = partHumanToes(pair, { scale: 1, detail: 1.0, report: (note) => coarseNotes.push(note) });
  assert.deepEqual(fineNotes, []);
  assert.deepEqual(nominalNotes, []);
  assert.equal(coarseNotes.length, 1);
  assert.equal(coarseNotes[0]!.contract, "toe gap is resolved by the sampling grid");
  for (const forward of [WEB * LENGTH, 1.85 * LENGTH, FREE * LENGTH]) {
    const f = facing(fine, forward);
    const n = facing(nominal, forward);
    const c = facing(coarse, forward);
    assert.deepEqual(f, n);
    assert.deepEqual(c, n);
  }
  // Explicit physical gap changes toe separation independently of sampling detail.
  const wideNotes: IAutoMovieConstructionDiagnostic[] = [];
  const wide = partHumanToes(pair, { gap: 3.0, detail: 1.0, report: (note) => wideNotes.push(note) });
  assert.deepEqual(wideNotes, []);
  const [one, other] = facing(wide, FREE * LENGTH);
  assert.ok(other - one >= 3.0 - 1e-9);
});
