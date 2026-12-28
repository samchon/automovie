import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import type { ILoftStand } from "./ILoftStand";
import { leaveLoftStand } from "./leaveLoftStand";
import { listLoftStands } from "./listLoftStands";
import { measureLoftRim } from "./measureLoftRim";
import { placeOnStand } from "./placeOnStand";
import { prepareLoftSlide } from "./prepareLoftSlide";
import { walkOnStand } from "./walkOnStand";

const { cos, sin } = AutoMovieGeometryMath;
const DETAIL: number = 1;
const NEAR: number = 0.01 * DETAIL;

/** An upright round rod whose middle goes aside from its foot to its head, with a dome at each end. */
function rod(name: string, radius: number, [x, y]: readonly [number, number], [tx, ty]: readonly [number, number]): ILoftStand {
  const at = (share: number): AutoMovieVector3Tuple => [x + share * (tx - x), y + share * (ty - y), 0];
  const dome: number = radius / (ty - y);
  return listLoftStands({
    type: "part", name, frame: null, root: 0,
    solid: prepareLoftSolid({
      detail: DETAIL, start: at(-dome), end: at(1 + dome),
      rows: Array.from({ length: 9 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple => {
        const [mx, my] = at(i / 8);
        return [mx + radius * cos(Math.PI * j / 8), my, radius * sin(Math.PI * j / 8)];
      })),
    }),
  })[0]!;
}

const TRUNK: ILoftStand = rod("trunk", 6, [0, -40], [0, 40]);

/** A limb whose foot stands within the trunk and whose head leans out of it by a way in the height of 60. */
function lean(way: number) {
  const own: ILoftStand = rod("limb", 2, [2, -30], [2 + way, 30]);
  const visits: number[] = [];
  const slide = prepareLoftSlide(own);
  const cell: number = placeOnStand(TRUNK, 4, 0).cell;
  const line = {
    own, other: TRUNK, cell, near: NEAR, holds: [0, 0] as const,
    slide: {
      ...slide,
      slide: (...way: Parameters<typeof slide.slide>) => {
        visits.push(way[2]);
        return slide.slide(...way);
      },
    },
    coming: { ahead: 1, side: 1 } as const,
  };
  /** How far a length along a line is out of the trunk. */
  const outAt = (turn: number, length: number): number =>
    walkOnStand(TRUNK, cell, ...slide.slide(0, turn, length, 0).at).distance;
  return { line, slide, visits, outAt };
}

test("a line that comes out of a trunk is pinned with a chord or two instead of its halvings", () => {
  let [passed, now, before]: [number, number, number] = [0, 0, 0];
  for (const way of [40, 25, 15]) for (const turn of [0, 0.1, 0.25]) {
    const { line, visits, outAt } = lean(way);
    const met = leaveLoftStand({ ...line, from: { along: 0, turn, length: 0, share: 0 } });
    assert.ok(met,`leaning by ${way} at ${turn}`);
    assert.ok(Math.abs(outAt(turn, met.length)) <= NEAR);
    const last: number = visits.findIndex((length) => outAt(turn, length) > 0);
    // The steps towards the skin may end on it.
    if (last < 1) continue;
    ++passed;
    // The same step, halved.
    let [low, high, halvings]: [number, number, number] = [visits[last - 1]!, visits[last]!, 0];
    for (let out: number = outAt(turn, high); Math.abs(out) > NEAR; ++halvings) {
      const middle: number = (low + high) / 2;
      out = outAt(turn, middle);
      if (out < 0) low = middle;
      else high = middle;
    }
    const chords: number = visits.length - 1 - last;
    assert.ok(chords <= 3 && chords <= halvings, `${chords} chords against ${halvings} halvings`);
    [now, before] = [now + chords, before + halvings];
  }
  assert.ok(passed > 2, `only ${passed} lines go past the skin`);
  assert.ok(2 * now <= before, `${now} chords against ${before} halvings`);
});

test("a long narrow rim is measured with a few looks for every line", () => {
  const measure = (known: boolean) => {
    const { line, visits } = lean(9);
    let lines: number = 0;
    const rim = measureLoftRim({
      closed: true, far: DETAIL,
      lines: Array.from({ length: 12 }, (_, i) => ({ along: 0, turn: i / 12, cell: line.cell, met: null })),
      leave: (along, turn, cell, _, beside) => {
        ++lines;
        return leaveLoftStand({ ...line, cell, from: { along, turn, length: 0, share: 0 }, beside: known ? beside : undefined });
      },
    });
    assert.ok(rim);
    return { rim, lines, looks: visits.length };
  };
  const [now, before] = [measure(true), measure(false)];
  assert.ok(now.lines > 3 * 12, `only ${now.lines} lines, so the rim is not long`);
  // The same rim. A line meets it within the precision, so one that is just too far from the last may be divided or not.
  assert.ok(Math.abs(now.lines - before.lines) <= 0.05 * before.lines, `${now.lines} lines instead of ${before.lines}`);
  const [long, old] = [now.rim.reached.at(-1)!, before.rim.reached.at(-1)!];
  assert.ok(Math.abs(long - old) < 0.01 * old, `${long} instead of ${old}`);
  const places = new Map(before.rim.looked.map(({ turn, met }) => [turn, met.at]));
  for (const { turn, met } of now.rim.looked) places.get(turn)?.forEach((v, a) =>
    assert.ok(Math.abs(v - met.at[a]!) < 0.2 * DETAIL, `${met.at} instead of ${places.get(turn)}`));
  // Twelve lines start with nothing beside them.
  assert.ok(now.looks <= 6 * now.lines, `${now.looks} looks for ${now.lines} lines`);
  assert.ok(before.looks > 6 * before.lines, `${before.looks} looks for ${before.lines} lines from their feet`);
});

test("a line whose neighbours come out where it does not is still looked for from its own place", () => {
  const { line, slide, visits } = lean(25);
  const from = { along: 0, turn: 0, length: 0, share: 0 };
  const alone = leaveLoftStand({ ...line, from })!;
  const [, forth] = slide.range(0);
  // The neighbours come out at the head, far from where this line does.
  const head = slide.slide(0, 0, forth, 0);
  const looks: number = visits.length;
  const found = leaveLoftStand({ ...line, from, beside: [head, head] });
  assert.ok(found && Math.abs(found.length - alone.length) < 0.1 * DETAIL);
  assert.ok(visits.length > looks);
  // A limb that stands wholly within the trunk comes out nowhere, with or without neighbours.
  const inner: ILoftStand = rod("limb", 2, [0, -30], [0, 30]);
  const foot = placeOnStand(inner, 4, 0);
  for (const beside of [undefined, [foot, foot]] as const)
    assert.equal(leaveLoftStand({ ...line, own: inner, slide: prepareLoftSlide(inner), from, beside }), null);
});
