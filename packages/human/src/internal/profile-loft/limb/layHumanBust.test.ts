import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import { layHumanBust } from "./layHumanBust";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

test("an absent bust tape reads no stations and an accepted width reuses its apex", () => {
  const way: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 100, 0]];
  const tube = prepareHumanLimbTube({
    reach: { root: 0, from: 0, tip: 5, to: 6, depth: 0 },
    stations: [0, 6].map((place) => ({
      place, girth: { chestCircumference: 1 }, ratio: 1, square: 0, side: 0, front: 0,
    })),
    swellings: {},
  }, way, [0, 0, 1], { chestCircumference: 200 } as Parameters<typeof prepareHumanLimbTube>[3]);
  const work = [16, 32].map((n) => {
    let reads = 0;
    let accepted = 0;
    const form = { ...HUMAN_TRUNK_FORM, get stations() {
      ++reads;
      return HUMAN_TRUNK_FORM.stations;
    } };
    const chest = HUMAN_TRUNK_FORM.breast!.place;
    const body = { sex: "female", bustPointWidth: 90, sideNeckPointHeight: 450 } as const;
    const laid = { form, tube: { ...tube, at: (place: number, turn: number): AutoMovieVector3Tuple => {
      if (place === chest && turn === 45) ++accepted;
      return [90 - turn, 100 * place, turn];
    } } };
    for (let i = 0; i < n; ++i)
      assert.equal(layHumanBust(form, way, laid, body), undefined);
    const skipped = reads;
    for (let i = 0; i < n; ++i) {
      const tape = layHumanBust(form, way, laid, { ...body, sideNeckToBustPoint: 200 });
      assert.equal(tape?.turn, 45);
    }
    return [skipped, accepted];
  });
  assert.deepEqual(work, [[0, 16], [0, 32]]);
});

test("an impossible bust width reports the missing tape before looking for the neck", (): void => {
  const form = HUMAN_TRUNK_FORM;
  const way: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 100, 0]];
  const tube = prepareHumanLimbTube({
    reach: { root: 0, from: 0, tip: 4, to: 5, depth: 0 },
    stations: [0, 5].map((place) => ({ place, girth: { chestCircumference: 1 }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: {},
  }, way, [0, 0, 1], { chestCircumference: 200 } as Parameters<typeof prepareHumanLimbTube>[3]);
  let reads: number = 0;
  const laid = { form, tube: { ...tube, at: (place: number, turn: number): AutoMovieVector3Tuple => {
    ++reads;
    return tube.at(place, turn);
  } } };
  const missing: string[] = [];
  for (const sideNeckToBustPoint of [undefined, 163]) {
    const result = layHumanBust(form, way, laid, {
      sex: "female", bustPointWidth: 200, sideNeckPointHeight: 400, sideNeckToBustPoint,
    }, undefined, (key, _, asked, reason) => missing.push(`${key} ${asked} ${reason}`));
    assert.equal(result, undefined);
    assert.equal(reads, sideNeckToBustPoint === undefined ? 0 : 2);
  }
  assert.equal(missing.length, 1);
  assert.match(missing[0]!, /sideNeckToBustPoint 163 .*200/u);
});

test("the next bust stays between the nearest place with a longer tape and the nearest one with a shorter tape", (): void => {
  const form = HUMAN_TRUNK_FORM;
  const way: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 100, 0]];
  const tube = prepareHumanLimbTube({
    reach: { root: 0, from: 0, tip: 5, to: 6, depth: 0 },
    stations: [[0, 1], [3, 1], [4, 0.4], [6, 0.4]].map(([place, share]) => ({ place: place!, girth: { chestCircumference: share! }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: {},
  }, way, [0, 0, 1], { chestCircumference: 900 } as Parameters<typeof prepareHumanLimbTube>[3]);
  let back = 0;
  const counted = { ...tube, at: (place: number, turn: number): AutoMovieVector3Tuple => {
    if (turn === -90) ++back;
    return tube.at(place, turn);
  } };
  const lay = (asked: number, before?: Parameters<typeof layHumanBust>[4]) => layHumanBust(form, way, { form, tube: counted }, {
    sex: "female", bustPointWidth: 180, sideNeckPointHeight: 450, sideNeckToBustPoint: asked,
  }, before);
  const { place, drawn } = lay(1)!;
  // Only an initial prediction moves the tape over a sampled back.
  assert.ok(back > 0 && back <= 49);
  // The latest reading alone says that a tape hardly changes with its place, and would send the bust far past the shorter tape.
  const next = lay(drawn - 5, [{ place: place + 0.05, drawn: drawn - 6 }, { place: place - 0.4, drawn: drawn + 0.5 }])!.next!;
  assert.ok(next.breast!.place > place && next.breast!.place < place + 0.05, `${next.breast!.place} from ${place}`);
  const work = [2, 4].map((count) => {
    back = 0;
    for (let i = 0; i < count; ++i) {
      const met = lay(drawn)!;
      assert.equal(met.drawn, drawn);
      assert.equal(met.next, null);
      const secant = lay(drawn - 5, [{ place: place - 0.05, drawn: drawn + 10 }])!;
      assert.equal(secant.drawn, drawn);
      assert.ok(Math.abs(secant.next!.breast!.place - place - 0.025) < 1e-9);
      const bracket = lay(drawn - 5, [{ place: place + 0.05, drawn: drawn - 6 }])!;
      assert.equal(bracket.next!.breast!.place, next.breast!.place);
    }
    return back;
  });
  assert.deepEqual(work, [0, 0]);
});

test("tracing the upright bust tape plane stops at derived skin accuracy in bounded skin reads", (): void => {
  const form = HUMAN_TRUNK_FORM;
  const way: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 100, 0]];
  const tube = prepareHumanLimbTube({
    reach: { root: 0, from: 0, tip: 5, to: 6, depth: 0 },
    stations: [[0, 1], [3, 1], [4, 0.4], [6, 0.4]].map(([place, share]) => ({ place: place!, girth: { chestCircumference: share! }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: {},
  }, way, [0, 0, 1], { chestCircumference: 900 } as Parameters<typeof prepareHumanLimbTube>[3]);
  let reads: number = 0;
  const counted = { form, tube: { ...tube, at: (place: number, turn: number): AutoMovieVector3Tuple => {
    ++reads;
    return tube.at(place, turn);
  } } };
  const result = layHumanBust(form, way, counted, {
    sex: "female", bustPointWidth: 180, sideNeckPointHeight: 450, sideNeckToBustPoint: 200,
  });
  assert.ok(result && result.drawn > 100);
  // Warm-started 0.01 mm plane tracing with reused endpoint samples stays well below cold [0, 90] 6.7 nm tracing (600+ reads).
  assert.ok(reads <= 460, `${reads} reads`);
});
