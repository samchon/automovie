import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";

/** An upright cylinder whose first row would sink to a radius of 5 mm without the floor. */
function fixture() {
  const reads: number[] = [];
  const tube: IHumanLimbTube = {
    girdle: 50, reach: { root: 0, from: -0.2, to: 0.2, depth: 1, upright: true },
    frame: (p) => ({ origin: [0, 100 * p, 0], along: [0, 1, 0], front: [0, 0, 1], side: [1, 0, 0] }),
    at: (p, turn) => {
      reads.push(p);
      const angle: number = turn * Math.PI / 180;
      return [50 * AutoMovieGeometryMath.cos(angle), 100 * p, 50 * AutoMovieGeometryMath.sin(angle)];
    },
    bearing: ([x, , z]) => ({ out: [x / 50, 0, z / 50], direction: 0 }),
    over: () => assert.fail("No surface query is needed."),
    placeOf: () => assert.fail("No projection is needed."),
  };
  const trunk: IHumanTrunk = {
    tube, way: [], neck: { at: tube.at }, form: { stations: [], swellings: {}, reach: tube.reach },
  };
  const draw = prepareHumanBodyDrawing({
    stature: 1650, ankleCircumference: 64 * Math.PI, ballOfFootCircumference: 224, heelBreadth: 140,
  } as Parameters<typeof prepareHumanBodyDrawing>[0]);
  return { draw, trunk, tube, reads };
}

test("swapping the two clearances reflects the floor and leaves the central seam and all upper rows alone", (): void => {
  const { draw, trunk, tube, reads } = fixture();
  // A round thigh of 35 mm that touches the trunk at its side.
  const thigh: IHumanLimbTube = {
    ...tube, girdle: 35,
    frame: (p) => ({ ...tube.frame(p), origin: [15, 100 * p, 0] }),
    at: (p, turn) => {
      const angle: number = turn * Math.PI / 180;
      return [15 - 35 * AutoMovieGeometryMath.cos(angle), 100 * p, 35 * AutoMovieGeometryMath.sin(angle)];
    },
  };
  const left = { tube: thigh, clear: 5, tapes: [] };
  const right = { tube: thigh, clear: 12, tapes: [] };
  const a = draw.torso(trunk, left, right);
  const count = reads.length;
  const b = draw.torso(trunk, right, left);
  assert.equal(reads.length, 2 * count);
  assert.equal(reads.filter((p) => p === 0).length, 2 * 37);
  // 20 mm below the seat the side lies 2.2 joins of 0.1836 thigh radii under the skin of either thigh.
  const side: number = 50 - 2.2 * 0.1836 * 35;
  assert.ok(Math.abs(a.rows[0]![18]![0] - side) < 1e-10);
  assert.ok(Math.abs(a.rows[0]![54]![0] + side) < 1e-10);
  // The floor is 11.4 mm wide on the left and 18.4 on the right, and between them only the left thigh takes the skin in.
  assert.deepEqual(a.rows[0]![34], tube.at(-0.2, 80));
  assert.ok(a.rows[0]![32]![2] < tube.at(-0.2, 70)[2] - 0.1);
  assert.deepEqual(a.rows[0]![72 - 32]!.slice(1), tube.at(-0.2, 70).slice(1));
  for (const [i, row] of a.rows.entries()) {
    for (const [k, [x, y, z]] of row.entries()) {
      const [u, v, w]: AutoMovieVector3Tuple = b.rows[i]![(row.length - k) % row.length]!;
      assert.ok(x + u === 0 && y === v && z === w);
    }
    if (row[0]![1] >= 0) assert.deepEqual(row, b.rows[i]);
  }
});

test.each([4, 8])("swapping %d pairs of descending thighs reflects the entire floor including the middle", (count) => {
  const { draw, trunk, tube } = fixture();
  let reads = 0;
  const leg = (forward: number) => {
    const thigh: IHumanLimbTube = {
      ...tube, girdle: 35,
      frame: (p) => ({ ...tube.frame(p), origin: [15, -100 * p, forward], along: [0, -1, 0] }),
      at(p, turn) {
        ++reads;
        const angle = turn * Math.PI / 180;
        return [15 - 35 * AutoMovieGeometryMath.cos(angle), -100 * p, forward + 35 * AutoMovieGeometryMath.sin(angle)];
      },
    };
    return { tube: thigh, clear: 5, tapes: [] };
  };
  let largest = 0;
  let expected = 0;
  for (let i = 1; i <= count; ++i) {
    const left = leg(i);
    const right = leg(-i);
    const a = draw.torso(trunk, left, right);
    const b = draw.torso(trunk, right, left);
    for (const [j, row] of a.rows.entries()) {
      if (row[0]![1] < 0) expected += 4 * 43;
      for (const [k, [x, y, z]] of row.entries()) {
        const [u, v, w] = b.rows[j]![(row.length - k) % row.length]!;
        assert.equal(x + u, 0);
        assert.equal(y, v);
        largest = Math.max(largest, Math.abs(z - w));
      }
    }
    const middle = a.rows[0]![36]![2];
    // At 20 mm below the seat both thighs are inside the front wall.
    // The two sides must still take the wall in by different amounts.
    assert.ok(middle < 50 && middle > 35 - i);
    assert.ok(a.rows[0]![31]![2] > a.rows[0]![41]![2]);
    // Two bearings lie inside both floor widths. The sides part
    // gradually there, with less change per mm near the outer edge.
    const row = a.rows[0]!;
    const near = row[35]![2] - row[37]![2];
    const far = row[34]![2] - row[38]![2];
    assert.ok(near > 0 && near < far);
    assert.ok(near / row[35]![0] > far / row[34]![0]);
  }
  assert.equal(reads, expected);
  assert.equal(largest, 0);
});

test("a supplied high hip retains the fitted ring between two regular rows", () => {
  const { draw, trunk, tube, reads } = fixture();
  const place: number = 0.065;
  const form: IHumanLimbForm = { ...trunk.form, stations: [
    { place, girth: {}, ratio: 1, square: 0, side: 0, front: 0, own: "highHipCircumference" },
  ] };
  const plain = draw.torso({ ...trunk, form });
  assert.ok(!plain.places!.includes(place));
  const measured = prepareHumanBodyDrawing({
    stature: 1650, highHipCircumference: 100 * Math.PI,
  } as Parameters<typeof prepareHumanBodyDrawing>[0]).torso({ ...trunk, form });
  const row = measured.rows[measured.places!.indexOf(place)];
  assert.ok(row && row.length === 72);
  assert.equal(reads.filter((p) => p === place).length, 37);
  assert.deepEqual(row[18], tube.at(place, 0));
  assert.ok(row.every(([, y]) => Math.abs(y - 6.5) < 1e-9));
});

test("both tape ends survive between regular rows and columns and the notch alone breaks the front spline", () => {
  const { draw, trunk, tube } = fixture();
  const station = { girth: {}, ratio: 1, square: 0, side: 0, front: 0 };
  const form: IHumanLimbForm = { ...trunk.form, stations: [
    { ...station, place: 0.03, section: "chest" }, { ...station, place: 0.08, corner: "front", level: "suprasternale" },
    { ...station, place: 0.13, level: "sideNeck" },
  ] };
  for (const turn of [42, 42.5, 43, 45, 46]) {
    const side = { place: 0.137, turn: -8 };
    const { rows, places, turns, suprasternale } = draw.torso({ ...trunk, form, bust: { turn, side } });
    assert.ok(places && places.includes(0.13));
    assert.ok(places.every((p, i) => !i || p > places[i - 1]!));
    assert.deepEqual(turns, [{ row: places.indexOf(0.08), points: [rows[0]!.length / 2] }]);
    assert.equal(suprasternale, places[turns![0]!.row]);
    assert.deepEqual(rows[turns![0]!.row]![rows[0]!.length / 2]!.slice(1), tube.at(0.08, 90).slice(1));
    for (const mark of [side, { place: 0.03, turn }]) {
      const row: readonly AutoMovieVector3Tuple[] = rows[places.indexOf(mark.place)]!;
      const [x, y, z] = tube.at(mark.place, mark.turn);
      const at = row.findIndex(([left, , fore]) => left === x && fore === z);
      assert.deepEqual(row[at], [x, y, z]);
      assert.deepEqual(row[row.length - at], [-x, y, z]);
      if (mark === side) continue;
      // A ray on a grid line, either side of a midpoint, or exactly
      // halfway between grid lines needs no extra columns to centre it.
      assert.equal(row.length, turn === 42.5 ? 78 : 80);
      assert.deepEqual(row[at - 1], tube.at(mark.place, turn - 5 / 3));
      assert.deepEqual(row[at + 1], tube.at(mark.place, turn + 5 / 3));
    }
  }
});

test("an upright thigh stops at its first complete station below the cut, without a foot or cap", (): void => {
  const { draw, tube, reads } = fixture();
  const leg = { tube: { ...tube, frame: (p: number) => tube.frame(-p),
    at: (p: number, turn: number) => tube.at(-p, turn) }, clear: 5, tapes: [0, 0.1, 0.2] };
  const thigh = draw.thigh(leg, -5);
  assert.ok(thigh);
  assert.equal(thigh.end, undefined);
  assert.equal(thigh.rows.at(-1)![0]![1], -10);
  assert.ok(reads.every((p) => p >= -0.1));
  reads.length = 0;
  assert.equal(draw.thigh(leg, -30), null);
  assert.deepEqual(reads, []);
});

test("a foot returns its own missed measures together with its sole and the adjoining leg", (): void => {
  const { draw, tube } = fixture();
  const leg: IHumanLimbTube = {
    ...tube, reach: { from: 1.85, root: 1.85, to: 2.2, depth: 0, upright: true },
    frame: (p) => ({ ...tube.frame(2.6 - p), along: [0, -1, 0], side: [-1, 0, 0] }),
    at: (p, turn) => tube.at(2.6 - p, 180 - turn),
  };
  const fitted = { tube: leg, tapes: [2], clear: 5 };
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = {
    leftFoot: [0, 60, 0], leftToe2Proximal: [0, 20, 150], leftHalluxProximal: [-20, 20, 150], leftToe5Proximal: [45, 20, 150],
  };
  const foot: IHumanLimbForm = {
    stations: [0, 1].map((place) => ({ place, girth: { ballOfFootCircumference: 1 }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: {}, reach: { from: 0, root: 0, to: 1, depth: 0 },
  };
  // A 224 mm tape cannot go round a heel 140 mm wide.
  const wide = draw.foot(fitted, joints, {
    toes: {}, foot: { ...foot, stations: [{ ...foot.stations[0]!, calipers: ["heelBreadth"] }, foot.stations[1]!] },
  });
  const plain = draw.foot(fitted, joints, { toes: {}, foot });
  assert.notEqual(wide.told, plain.told);
  assert.deepEqual(plain.told, []);
  assert.ok(wide.told.length > 0);
  for (const note of wide.told) {
    assert.equal(note.node, "foot");
    assert.match(note.detail, /^(heelBreadth|ballOfFootCircumference) at place 0 /);
  }
  assert.equal(wide.parts.foot!.half, 32);
  assert.ok(wide.leg.places?.includes(2));
  assert.equal(wide.sole.frame(1).origin[2], 150);
});

test("the open part used for hip readings has the complete leg's rows through its last station", () => {
  const { draw, tube } = fixture();
  const leg: IHumanLimbTube = {
    ...tube, reach: { from: 0, root: 0, to: 2.2, depth: 0, upright: true },
    frame: (p) => ({ ...tube.frame(2.6 - p), along: [0, -1, 0], side: [-1, 0, 0] }),
    at: (p, turn) => tube.at(2.6 - p, 180 - turn),
  };
  const fitted = { tube: leg, tapes: [0.25, 0.6, 1, 2], clear: 5 };
  // The cut at 210 mm is between the stations at 235 and 200 mm.
  const part = draw.thigh(fitted, 210);
  assert.ok(part);
  assert.equal(part.places!.at(-1), 0.6);
  const { leg: complete } = draw.foot(fitted, {
    leftFoot: [0, 60, 0], leftToe2Proximal: [0, 20, 150], leftHalluxProximal: [-20, 20, 150], leftToe5Proximal: [45, 20, 150],
  }, { toes: {}, foot: {
    stations: [0, 1].map((place) => ({ place, girth: { ballOfFootCircumference: 1 }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: {}, reach: { from: 0, root: 0, to: 1, depth: 0 },
  } });
  assert.deepEqual(part.rows, complete.rows.slice(0, part.rows.length));
  assert.deepEqual(part.places, complete.places!.slice(0, part.rows.length));
  assert.deepEqual(part.start, complete.start);
});
