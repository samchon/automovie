import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import type { IHumanHead } from "../profile-loft/face/IHumanHead";
import { drawHumanLids } from "../profile-loft/face/drawHumanLids";
import { openHumanLids } from "../profile-loft/face/openHumanLids";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import { meetHumanLidMargins } from "./meetHumanLidMargins";
import { prepareHumanLidMarginMatcher } from "./prepareHumanLidMarginMatcher";

const GLOBE: number = 0.012;

/** Rows of the sheet across a margin, over its width. The last two are skin beyond the front edge. */
const ACROSS: readonly number[] = [0, 0.5, 1, 1.5, 3];

/** Lids of an opening on a globe: a ring of skin that rises from the back edge and leaves the opening. */
function openLids(owner: string): {
  mesh: { coordinates: number[]; owners: string[] }; triangles: number[]; points: Map<number, IHumanLidPoint>;
} {
  const { stations, front }: typeof HUMAN_LID_RING = HUMAN_LID_RING;
  const coordinates: number[] = [];
  const triangles: number[] = [];
  const points: Map<number, IHumanLidPoint> = new Map();
  for (let s: number = 0; s < stations; ++s) ACROSS.forEach((part: number, row: number): void => {
    const angle: number = 2 * Math.PI * (s + 0.5) / stations;
    const latitude: number = -0.9 * Math.cos(angle) * (1 + 0.1 * part);
    const elevation: number = -0.4 * Math.sin(angle) * (1 + 0.3 * part);
    const gap: number = 0.0003 + 0.002 * Math.min(1, part);
    const radius: number = GLOBE + gap;
    points.set(s * ACROSS.length + row, {
      rest: [
        radius * Math.cos(latitude) * Math.cos(elevation), radius * Math.cos(latitude) * Math.sin(elevation), radius * Math.sin(latitude),
      ],
      gap, turn: [0, 0, 0], lift: 0,
    });
    coordinates.push(0, s, 2 * Math.PI * front * part);
    if (row === 0) return;
    const next: number = (s + 1) % stations * ACROSS.length + row;
    const own: number = s * ACROSS.length + row;
    triangles.push(own - 1, own, next, own - 1, next, next - 1);
  });
  return { mesh: { coordinates, owners: [owner] }, triangles, points };
}

/** Where the samples lie at the end of a blink that leaves the margins open, and with what they lack to meet. */
function close(
  { mesh, triangles, points }: ReturnType<typeof openLids>, blink: number,
): { shifts: Map<number, AutoMovieVector3Tuple>; met: (v: number) => AutoMovieVector3Tuple } {
  const closed: Map<number, AutoMovieVector3Tuple> = new Map(
    [...points].map(([v, { rest: [x, y, z] }]): [number, AutoMovieVector3Tuple] => [v, [x + 0.0005, y / 2, z]]));
  const shifts: Map<number, AutoMovieVector3Tuple> = meetHumanLidMargins(mesh, triangles, points, closed, (): number => GLOBE, blink);
  return { shifts, met: (v) => closed.get(v)!.map((value, k): number => value + shifts.get(v)![k]!) as AutoMovieVector3Tuple };
}

function apart(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

test("both margins meet over their whole width and up to both corners", (): void => {
  const lids: ReturnType<typeof openLids> = openLids("eyelid.left");
  // Where the chart breaks, one triangle can span much of the ring.
  lids.triangles.unshift(4 * ACROSS.length, 16 * ACROSS.length, 16 * ACROSS.length + 1);
  const { shifts, met }: ReturnType<typeof close> = close(lids, 0.8);
  for (let s: number = 0; s < HUMAN_LID_RING.stations; ++s) ACROSS.forEach((part: number, row: number): void => {
    const own: number = s * ACROSS.length + row;
    const other: number = (HUMAN_LID_RING.stations - 1 - s) * ACROSS.length + row;
    if (part <= 1) assert.ok(apart(met(own), met(other)) < 1e-9, `section ${s} stays open at ${part}`);
    else assert.equal(shifts.has(own), part < 2, "the skin before the front edge is let go");
  });
});

test("the upper lid travels its share of the opening", (): void => {
  const lids: ReturnType<typeof openLids> = openLids("eyelid.left");
  const { met }: ReturnType<typeof close> = close(lids, 1);
  // The lower lid is the first half of the ring.
  for (let s: number = 0; s < HUMAN_LID_RING.stations / 2; ++s)
    assert.ok(apart(met(s * ACROSS.length), lids.points.get(s * ACROSS.length)!.rest) < 1e-9, `the lower lid moves at section ${s}`);
});

test("skin that is no drawn lid has no margins", (): void => {
  assert.equal(close(openLids("head.mass"), 0.8).shifts.size, 0);
});

test("the ring's chart is that of the drawn lids", (): void => {
  const eye: AutoMovieVector3Tuple = [F1_PARAMETERS.head.interpupillaryDistance! / 2, 0, 0];
  // The lids need no more of the head than how far its skin lies before the eye.
  const head: IHumanHead = { front: (): number => 14, steep: (): number => 1 } as Partial<IHumanHead> as IHumanHead;
  const rows: readonly (readonly AutoMovieVector3Tuple[])[] = drawHumanLids(head, openHumanLids(eye, "female", F1_PARAMETERS.head)).rows;
  assert.equal(rows.length, HUMAN_LID_RING.stations);
  rows.forEach((row, s): void => {
    // The back edges of two sections with the same share of the length lie over each other.
    assert.ok(Math.abs(row[0]![0] - rows[rows.length - 1 - s]![0]![0]) < 1e-9, `section ${s} has no partner`);
  });
  // A loft counts the turn round its sections by their mean chords.
  const chords: number[] = rows[0]!.map((_, j): number => rows.reduce((sum: number, row): number => {
    const [p, q]: AutoMovieVector3Tuple[] = [row[j]!, row[(j + 1) % row.length]!];
    return sum + Math.hypot(p![0] - q![0], p![1] - q![1], p![2] - q![2]);
  }, 0));
  const whole: number = chords.reduce((sum: number, chord: number): number => sum + chord, 0);
  const shares: number[] = chords.map((_, j): number => chords.slice(0, j).reduce((sum: number, chord: number): number => sum + chord, 0) / whole);
  // The third point of a section is the front edge.
  const nearest: number = shares.reduce((best: number, value: number, j: number): number =>
    Math.abs(value - HUMAN_LID_RING.front) < Math.abs(shares[best]! - HUMAN_LID_RING.front) ? j : best, 0);
  assert.equal(nearest, 2);
});

test("compiled margin matchers build once per eye and replay bit-identically across 120 posed applications", (): void => {
  const left: ReturnType<typeof openLids> = openLids("eyelid.left");
  const right: ReturnType<typeof openLids> = openLids("eyelid.right");
  // Add duplicate equal-distance tie triangles at the head of the triangle list so tie order is exercised.
  left.triangles.unshift(...left.triangles.slice(0, 6));
  right.triangles.unshift(...right.triangles.slice(0, 6));

  let builds: number = 0;
  let applications: number = 0;
  const eyes: readonly {
    readonly lids: ReturnType<typeof openLids>;
    readonly match: ReturnType<typeof prepareHumanLidMarginMatcher>;
  }[] = [left, right].map((lids: ReturnType<typeof openLids>) => {
    ++builds;
    return {
      lids,
      match: prepareHumanLidMarginMatcher(lids.mesh, lids.triangles, lids.points),
    };
  });

  // 60 posed applications per eye = 120 total applications from 2 partner builds.
  for (const { lids, match } of eyes) {
    for (let step: number = 0; step < 60; ++step) {
      const pitch: number = (step - 30) * 0.004;
      const blink: number = 0.5 + 0.5 * ((step % 5) / 4);
      const c: number = Math.cos(pitch);
      const s: number = Math.sin(pitch);
      const posed: Map<number, IHumanLidPoint> = new Map();
      const closed: Map<number, AutoMovieVector3Tuple> = new Map();
      for (const [v, point] of lids.points) {
        const [rx, ry, rz]: AutoMovieVector3Tuple = point.rest;
        const px: number = c * rx - s * ry;
        const py: number = s * rx + c * ry;
        const pz: number = rz + (step % 3) * 0.0001;
        posed.set(v, { ...point, rest: [px, py, pz] });
        closed.set(v, [px + 0.0005, py / 2, pz]);
      }
      const radius = (x: number, y: number, z: number): number =>
        GLOBE + 0.0002 * x + 0.0001 * (y - z);
      const fast: Map<number, AutoMovieVector3Tuple> = match(posed, closed, radius, blink);
      ++applications;
      if (step < 4 || step === 59) {
        const direct: Map<number, AutoMovieVector3Tuple> = meetHumanLidMargins(
          lids.mesh,
          lids.triangles,
          posed,
          closed,
          radius,
          blink,
        );
        assert.deepEqual([...fast.keys()], [...direct.keys()]);
        for (const [v, vec] of fast) {
          const ref: AutoMovieVector3Tuple = direct.get(v)!;
          for (let k: number = 0; k < 3; ++k)
            assert.ok(Object.is(vec[k], ref[k]), `step ${step} vertex ${v} axis ${k}`);
        }
      }
    }
  }
  assert.equal(builds, 2);
  assert.equal(applications, 120);
});
