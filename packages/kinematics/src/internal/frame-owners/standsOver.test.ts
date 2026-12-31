import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureGap } from "../contact-resting/measureGap";
import { standCurve } from "../curve-writing/standCurve";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { withTimed } from "../test/trial/withTimed";
import { bendsOf } from "./bendsOf";
import { prepareUnmoved } from "./prepareUnmoved";
import { standsOver } from "./standsOver";
import { tiedLinks } from "./tiedLinks";

test.each([8, 16])("a held jump separates %i gap readings across a shorter curve", (count) => {
  const staging = createDrive([
    momentAt("met", 3),
    {
      type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: ["box"],
      aim: { type: "measure", measure: { type: "distance", from: TRIAL_WORLD, to: onBody("box") }, within: { most: 0.5 } },
    },
  ]);
  withTimed(staging, (timed) => {
    const body = timed.staging.bodies.findIndex(({ id }) => id === "box");
    const declared = acceptStaged(layBase(timed)).pieces;
    const goal = timed.staging.statements.length - 1;
    for (const finish of [8, 1, 8]) {
      const pieces = declared.map((piece) => piece.body === body ? {
        ...piece, place: {
          ...standCurve("place", [1, 0, 0], { start: 0, end: 1 }),
          terminal: Float64Array.of(finish, 0, 0),
        },
      } : piece);
      const read = (start: number, end: number) => measureGap(timed, pieces, goal, { start, end });
      const across = read(0, 2);
      const sides = [read(0, 1), read(1, 2)];
      assert.deepEqual(sides.map((one) => one.standing), [true, true]);
      const seconds = Array.from({ length: count }, (_, i) => 2 * (i + 1) / count);
      assert.deepEqual(seconds.map((t) => acceptStaged(across(t, "m"))!.left),
        seconds.map((t) => (t <= 1 ? 1 : finish) - 0.5));
      assert.equal(across.standing, finish === 1);
    }
  });
});

test.each([8, 16])("queries on a carried body index %i unrelated pieces once", (count) => {
  const timed = timeStaging(createDrive(Array.from({ length: count }, (_, i) => ({
    type: "relation", id: "carries" + i, during: spanOf(atMoment("begin"), atMoment("end")),
    a: onBody("cart", "top"), b: onBody("crate", "under"), meet: "frames", hold: {},
  }))));
  const { staging } = timed;
  const owns = (name: string) => staging.bodies.findIndex(({ id }) => id === name);
  const cart = owns("cart");
  const crate = owns("crate");
  const interval = { start: 0, end: 4 };
  const carries = staging.statements.findIndex(({ statement }) => statement.type === "relation");
  const piece = (body: number, holder: number): IAutoMovieResolvedPieces => ({
    body, interval, holder, place: null, attitude: null, coordinates: [], still: new Float64Array(0),
  });
  let visits = 0;
  const box = owns("box");
  const pieces = [
    piece(crate, carries), piece(cart, -1),
    ...Array.from({ length: count }, (_, i) => ({
      ...piece(box, -1), interval: { start: 4 * i / count, end: 4 * (i + 1) / count },
      get body() { ++visits; return box; },
    })),
  ];
  const same = prepareUnmoved(staging, [...pieces], pieces);
  const changed = prepareUnmoved(staging, pieces, pieces.map((one, i) => i === 1 ? { ...one } : one));
  for (let query = 0; query < count; ++query) {
    assert.equal(same([crate]), true);
    assert.equal(changed([crate]), false);
    assert.equal(changed([box]), true);
  }
  const repeated = visits;
  visits = 0;
  assert.equal(standsOver(staging, pieces, [crate], interval), true);
  const standing = visits;
  visits = 0;
  assert.deepEqual(bendsOf(staging, pieces, [crate]), [0, 4, 0, 4]);
  const bends = visits;
  visits = 0;
  const ties = tiedLinks(timed, pieces, cart, interval);
  assert.equal(ties.filter((one) => one.statement >= carries).length, count - 1);
  assert.deepEqual({ repeated, standing, bends, ties: visits }, {
    repeated: 4 * count, standing: count, bends: count, ties: 0,
  });
});

test("a body stands while neither it nor what bears it moves", (): void => {
  const { staging } = timeStaging(createDrive([
    { type: "relation", id: "carries", during: spanOf(atMoment("begin"), atMoment("end")), a: onBody("cart", "top"), b: onBody("crate", "under"), meet: "frames", hold: {} },
  ]));
  const carries: number = staging.statements.findIndex(({ statement }) => statement.type === "relation");
  const life: IAutoMovieMotionInterval = { start: 0, end: 4 };
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map(({ id }, body) => ({
    body, interval: life, holder: id === "crate" ? carries : -1, coordinates: [], still: new Float64Array(0),
    attitude: standCurve("attitude", [0, 0, 0, 1], life),
    // The cart goes 1 m in 2 s and stands from then on.
    place: id !== "cart" ? standCurve("place", [1, 0, 0], life) : {
      kind: "place", width: 3, times: Float64Array.of(0, 2, 4),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
    },
  }));
  const stands = (name: string, start: number, end: number): boolean =>
    standsOver(staging, pieces, [staging.bodies.findIndex(({ id }) => id === name)], { start, end });
  assert.deepEqual([stands("box", 0, 4), stands("cart", 0, 4), stands("cart", 1, 3), stands("cart", 2, 4)], [true, false, false, true]);
  assert.deepEqual([stands("crate", 0, 4), stands("crate", 1, 3), stands("crate", 2, 4)], [false, false, true]);
  // Behind its last second nothing says where a body is.
  assert.equal(stands("box", 3, 5), false);
});
