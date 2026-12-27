import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readKnot } from "../least-work/readKnot";
import { viewPieces } from "../motion-measuring/viewPieces";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { drawCart } from "../test/drawCart";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { listRollSections } from "./listRollSections";
import { readRoller } from "./readRoller";
import { readRolling } from "./readRolling";
import { rollBody } from "./rollBody";
import { writeRolled } from "./writeRolled";

const radius = 0.25;
const wheel = drawWheel({ kind: "cylinder", radius });

/** A single contact on a straight cubic, with no other movement of the wheel. */
function drive(rig: IAutoMovieRig, frame: string, direction: number) {
  const open = { type: "open" } as const;
  const { staging, motion, numberOf } = playStated({
    end: 2,
    bodies: [
      { id: "ground", rig: GROUND_RIG, fixed: true },
      { id: "cart", rig, place: [[0, 0, 0, 2 * direction], radius, 0] },
    ],
    statements: [{
      type: "relation", id: "turns", meet: "surfaces",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body: "cart", frame },
      hold: { turnX: open, turnY: open, turnZ: open },
    }],
  });
  const statement = numberOf("turns");
  const pieces = viewPieces(staging, motion);
  const read = (stated: readonly number[]) => {
    const answer = acceptStaged(readRolling({
      staging, statement, stated: stated.map((coordinate) => ({ body: 1, coordinate })),
    }));
    assert.ok(answer);
    return answer;
  };
  const turn = (cuts: readonly number[]) => {
    const { coordinates } = read([]);
    const { corrections } = acceptStaged(rollBody({
      staging, pieces, body: 1, taken: [],
      leads: cuts.slice(1).map((end, i) => ({
        statement, coordinates, interval: { start: cuts[i]!, end }, shifts: false, turns: false, pivot: null,
      })),
    }));
    return (second: number, index: number) => {
      const entry = corrections.find(({ interval }) => interval.start < second && second <= interval.end);
      assert.ok(entry);
      const curve = entry.coordinates[index];
      return curve ? -readKnot(curve, second, "left").value[0]! * Math.PI / 180 * radius : 0;
    };
  };
  return { staging, statement, pieces, read, turn };
}

test("a wheel on a cubic goes as far with a split contact as without it", () => {
  for (const direction of [1, -1]) {
    const { turn } = drive(wheel, "tread", direction);
    for (const cuts of [[0, 2], [0, 0.45, 1.25, 2]]) {
      const distance = turn(cuts);
      for (const second of [0.1, 0.45, 0.75, 1.25, 1.99, 2]) {
        const error = distance(second, 0) - 2 * direction * second * second * second;
        assert.ok(Math.abs(error) <= (second === 2 ? 0.00025 : 0.0005), JSON.stringify({ direction, cuts, second, error }));
      }
    }
  }
});

test("the tread cannot turn alone when a part of its share is fixed", () => {
  const cart = drawCart(["a", "b", "c"].map((id) => ({ id, radius })));
  for (const ids of ["abc", "cab", "bca"]) {
    const parts = Array.from(ids, (id) => ({ coordinate: { of: "hub-" + id }, share: id === "a" ? 0 : 0.5 }));
    const { read, turn } = drive({ ...cart, shares: [{ id: "axle", parts }] }, "tread-c", 1);
    const fixed = read([1]);
    assert.equal(fixed.driven, true);
    assert.deepEqual(Array.from(fixed.coordinates), []);
    for (const stated of [[], [0]]) {
      const free = read(stated);
      assert.equal(free.driven, false);
      assert.deepEqual(Array.from(free.coordinates), [1, 2]);
    }
    const distance = turn([0, 2]);
    assert.equal(distance(2, 0), 0);
    for (const index of [1, 2]) assert.ok(Math.abs(distance(2, index) - 16) <= 0.00025, ids);
  }
});

test("rolling sections keep declaration order without consulting every relation at each border", () => {
  const { staging, statement } = drive(wheel, "tread", 1);
  const roller = readRoller(staging, statement);
  assert.ok(roller && typeof roller !== "string");
  for (const count of [32, 64]) {
    let reads = 0;
    const leads = Array.from({ length: count }, (_, i): Parameters<typeof listRollSections>[0][number] => ({
      lead: { roller, round: true, shifts: false, turns: false, coordinates: [0], pivot: TRIAL_ORIGIN.position },
      get interval() { ++reads; return { start: count - i - 1, end: count - i }; },
    }));
    const long = { lead: { ...leads[0]!.lead }, interval: { start: 1, end: count + 1 } };
    const sections = listRollSections([...leads, long], count + 2, [0.5, 1, count, count + 3]);
    assert.equal(sections.length, count + 3);
    assert.ok(reads > 0 && reads <= 2 * count, JSON.stringify({ reads, count }));
    for (const { interval, leads: active } of sections) {
      const wanted = [...leads, long].filter((one) => one.interval.start <= interval.start && one.interval.end >= interval.end);
      assert.equal(active.length, wanted.length);
      wanted.forEach(({ lead }, i) => assert.equal(active[i], lead));
    }
  }
});

test("writing rolling visits just the stretches of each piece in either piece order", () => {
  const { staging, pieces } = drive(wheel, "tread", 1);
  for (const count of [32, 64]) {
    let reads = 0;
    const view = (second: number) => ({
      get second() { ++reads; return second; },
      added: Float64Array.of(second), root: TRIAL_ORIGIN,
    });
    const stretches = Array.from({ length: count }, (_, i) => [view(i), view(i + 1)]);
    const parts = stretches.map((_, i) => ({
      ...pieces.find(({ body }) => body === 1)!, interval: { start: i, end: i + 1 },
    }));
    for (const order of [parts, parts.slice().reverse()]) {
      reads = 0;
      const answers = writeRolled({
        staging, pieces: order, body: 1, stretches, led: new Set([0]), movesRoot: false, jumps: new Set(), reach: radius,
      });
      assert.ok(typeof answers !== "string");
      assert.equal(answers.length, count);
      assert.ok(reads > 0 && reads <= 16 * count, JSON.stringify({ count, reads }));
      answers.forEach(({ coordinates, interval }, index) => {
        assert.deepEqual(interval, order[index]!.interval);
        assert.equal(readKnot(coordinates[0]!, interval.end, "left").value[0], interval.end);
      });
    }
  }
});
