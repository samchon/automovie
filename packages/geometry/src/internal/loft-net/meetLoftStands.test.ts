import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftComposition } from "../loft-solid/readLoftComposition";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import type { ILoftStand } from "./ILoftStand";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { followLoftRim } from "./followLoftRim";
import { leaveLoftStand } from "./leaveLoftStand";
import { liftLoftCrossing } from "./liftLoftCrossing";
import { listLoftStands } from "./listLoftStands";
import { meetLoftStands } from "./meetLoftStands";
import { placeOnStand } from "./placeOnStand";
import { prepareLoftSlide } from "./prepareLoftSlide";

const { acos, atan2, cos, hypot, sin } = AutoMovieGeometryMath;
/** A cubic through sixteen points leaves its circle by about a thousandth of the radius. */
const NEAR: number = 0.03;

/** A ball of radius 10 at the origin. */
const BALL: ILoftSolid = prepareLoftSolid({
  detail: 0.8, start: [0, -10, 0], end: [0, 10, 0],
  rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = 10 * sin(Math.PI * i / 8);
    return [wide * cos(Math.PI * j / 8), -10 * cos(Math.PI * i / 8), wide * sin(Math.PI * j / 8)];
  })),
});

/** The ball moved to a middle, and the cell of it that looks at a place. */
function ball(x: number, y: number): { stand: ILoftStand; cellAt: (place: AutoMovieVector3Tuple) => number } {
  const [stand] = listLoftStands({
    type: "part", name: "ball", solid: BALL, root: 0, frame: { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [x, y, 0] },
  }) as [ILoftStand];
  return {
    stand,
    cellAt: ([a, b, c]) => {
      const [dx, dy] = [a - x, b - y];
      return placeOnStand(stand, acos(-dy / hypot(dx, dy, c)) * 8 / Math.PI - 1, atan2(c, dx) / (2 * Math.PI)).cell;
    },
  };
}

const meet = (balls: readonly ReturnType<typeof ball>[], from: AutoMovieVector3Tuple, joined: boolean = false): ReturnType<typeof meetLoftStands> =>
  meetLoftStands({ stands: balls.map(({ stand }) => stand), joined: () => joined, cells: balls.map(({ cellAt }) => cellAt(from)), from });

const isNear = (one: readonly number[], other: readonly number[]): void =>
  one.forEach((v, a) => assert.ok(Math.abs(v - other[a]!) < NEAR, `${one.join(", ")} instead of ${other.join(", ")}`));

test("a closed rim follows the intersection when its diameter cannot locate the middle of the arc", () => {
  const left = ball(-5, 0), right = ball(5, 0);
  const end = (y: number) => {
    const met = meet([left, right], [0, y, 0]);
    assert.ok(met);
    return { at: met.at, places: [met.places[0]!, met.places[1]!] as const };
  };
  const from = end(9), to = end(-9);
  const middle = followLoftRim([left.stand, right.stand], false, BALL.detail, from, to, undefined, 0.5);
  assert.ok(middle);
  const [x, y, z] = middle.at;
  isNear([x, hypot(y, z)], [0, Math.sqrt(75)]);
  assert.ok(Math.abs(y) < BALL.detail);
  for (const place of middle.places) assert.ok(Math.abs(place.distance) <= 0.01 * BALL.detail);
});

test("three balls meet at the place that is as far from all their middles", () => {
  // From x = 0 and 25 + y² + z² = (y - 8)² + z² = 100.
  const met = meet([ball(-5, 0), ball(5, 0), ball(0, 8)], [1, 3.5, 7]);
  assert.ok(met);
  isNear(met.at, [0, 39 / 16, Math.sqrt(75 - (39 / 16) * (39 / 16))]);
  for (const { distance } of met.places) assert.ok(Math.abs(distance) < 0.01);
});

test("two balls meet across their circle, at the side from which the place came", () => {
  const met = meet([ball(-5, 0), ball(5, 0)], [0.7, 6, 4]);
  assert.ok(met);
  // Both balls are round about the x axis, so the way across the circle keeps the angle about it.
  isNear(met.at, [0, 6, 4].map((v) => v * Math.sqrt(75 / 52)));
});

test("two balls meet also from a place at which their skins look almost the same way", () => {
  // The normals differ by 7 degrees, by 1 and by a tenth. Where on their circle they are met is left open.
  for (const y of [1.5, 0.2, 0.02]) {
    const met = meet([ball(-5, 0), ball(5, 0)], [12, y, 0]);
    assert.ok(met, `none from ${y}`);
    isNear([met.at[0], hypot(met.at[1], met.at[2])], [0, Math.sqrt(75)]);
  }
});

test("two joined balls that hardly meet do so on the skin that fills the gap round them", () => {
  const balls = [ball(-9.8, 0), ball(9.8, 0)];
  const met = meet(balls, [0, 3, 1], true);
  assert.ok(met);
  assert.ok(Math.abs(met.places[0]!.distance - met.places[1]!.distance) < 0.02);
  // Without a gap they meet in a circle of a radius of 2.
  assert.ok(hypot(met.at[1], met.at[2]) > 2.5, `${met.at.join(", ")}`);
  const union: ILoftComposition = { type: "union", radius: 0, children: balls.map(({ stand }) => stand.part) };
  assert.ok(Math.abs(readLoftComposition(union, ...met.at)!.distance) < 0.02, `${readLoftComposition(union, ...met.at)!.distance}`);
});

test("the saved share follows its own pair, including a zero share and a third skin", () => {
  const stands = [ball(-5, 0).stand, ball(5, 0).stand, ball(0, 8).stand];
  const places = stands.map((stand) => placeOnStand(stand, 3, 0));
  // Slope cosine -1/2, half-angle factor 1/2. The third normal
  // is perpendicular to both so only the first pair fills a gap.
  places[0]!.normal = [1, 0, 0];
  places[1]!.normal = [-0.5, Math.sqrt(3) / 2, 0];
  places[2]!.normal = [0, 0, 1];
  const room = LOFT_ROOM * BALL.detail;
  const lift = (share: number) => liftLoftCrossing(stands, places, () => true, [share, 1, 1]);
  assert.equal(lift(0), 0);
  assert.equal(lift(0.5), room / 12);
  assert.equal(lift(1), room / 8);
  assert.equal(liftLoftCrossing(stands, places, () => false, [1, 1, 1]), 0);
  places[1]!.normal = [1, 0, 0];
  assert.equal(lift(1), 0);
});

test("the same crossing from its root and foot keeps the cut share on a bare target", () => {
  const parts = [ball(-9.8, 0), ball(9.8, 0)];
  const stands = parts.map(({ stand }) => stand);
  const from: AutoMovieVector3Tuple = [0, 3, 1];
  const cells = parts.map(({ cellAt }) => cellAt(from));
  const joined = () => true;
  const base = meetLoftStands({ stands, cells, joined, from, holds: [0, 1] });
  assert.ok(base);
  const full = meetLoftStands({ stands, cells, joined, from });
  assert.ok(full);
  assert.ok(hypot(...base.at) < hypot(...full.at));
  const raised = meetLoftStands({ stands, cells, joined, from, holds: [0.5, 1] });
  assert.ok(raised);
  assert.ok(hypot(...base.at) < hypot(...raised.at) && hypot(...raised.at) < hypot(...full.at));
  for (const seed of [base.at, base.places[0]!.at]) {
    const again = meetLoftStands({ stands, cells: base.places.map((p) => p.cell), joined, from: seed, holds: [0, 1] });
    assert.ok(again);
    for (const p of again.places) assert.ok(Math.abs(p.distance) <= 0.01 * BALL.detail);
  }
});

test("balls that stand apart, or in one place, meet nowhere", () => {
  assert.equal(meet([ball(-15, 0), ball(15, 0)], [0, 3, 1]), null);
  assert.equal(meet([ball(0, 0), ball(0, 0)], [7, 0, 6]), null);
});

test("shallow and nearly anti-parallel joined crossings converge from an offset foot", () => {
  // Two joined balls overlapping by only 0.04 units (crossing half-angle ~5.1 deg) started 1.6 units off the crease.
  const shallow = [ball(-9.96, 0), ball(9.96, 0)];
  const met = meet(shallow, [0, 2.5, 0], true);
  assert.ok(met, "expected shallow facing crossing to converge");
  const lift: number = liftLoftCrossing(
    shallow.map(({ stand }) => stand),
    met.places,
    () => true,
  );
  for (const place of met.places)
    assert.ok(Math.abs(place.distance - lift) <= 0.01 * BALL.detail, `residual ${place.distance - lift}`);
});

test("meetLoftStands and leaveLoftStand cross a turn seam on a tapering trunk without losing the intersection or inventing one", () => {
  // Tapering trunk with a single-point turn at row 2 (y = 2), matching the chest-to-shoulder turn seam geometry.
  const trunkSolid: ILoftSolid = prepareLoftSolid({
    detail: 1,
    start: [0, -10, 0],
    end: [0, 14, 0],
    rows: [6, 6, 6, 4.8, 3.6].map((wide, i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple =>
      [wide * cos(Math.PI * j / 8), -8 + 5 * i, wide * sin(Math.PI * j / 8)])),
    turns: [{ row: 2, points: [4] }],
  });
  const limbSolid = (offsetX: number): ILoftSolid => prepareLoftSolid({
    detail: 1,
    start: [offsetX - 4, 3.8, -6],
    end: [offsetX + 5, 3.8, 6],
    rows: Array.from({ length: 7 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple => {
      const t: number = i / 6;
      const cx: number = offsetX - 3 + 7 * t;
      const cz: number = -4.5 + 9 * t;
      return [cx + 2 * cos(Math.PI * j / 8), 3.8 + 2 * sin(Math.PI * j / 8), cz];
    })),
  });
  const trunk: ILoftStand = listLoftStands({ type: "part", name: "trunk", solid: trunkSolid, root: 0, frame: null })[0]!;
  const limb: ILoftStand = listLoftStands({ type: "part", name: "limb", solid: limbSolid(5.5), root: 0, frame: null })[0]!;
  const trunkBelow: number = placeOnStand(trunk, 1.5, 0).cell;
  const limbStart: number = placeOnStand(limb, 3, 0.25).cell;
  const seed: AutoMovieVector3Tuple = [5.9, 5.4, 0.3];

  // Positive control: true crossing lies just above the turn seam while initial trunk cell starts below it.
  let trunkWalks: number = 0;
  const countedTrunk: ILoftStand = {
    ...trunk,
    chart: {
      ...trunk.chart,
      get faces() {
        ++trunkWalks;
        return trunk.chart.faces;
      },
    },
  };
  const met = meetLoftStands({
    stands: [limb, countedTrunk],
    joined: () => true,
    cells: [limbStart, trunkBelow],
    from: seed,
  });
  assert.ok(met, "expected crossing across turn seam to converge");
  assert.ok(trunkWalks <= 12, `expected quick convergence across turn seam, got ${trunkWalks} trunk walks`);
  const lift: number = liftLoftCrossing([limb, trunk], met.places, () => true);
  for (const [i, stand] of [limb, trunk].entries()) {
    assert.ok(Math.abs(met.places[i]!.distance - lift) <= 0.01 * stand.part.solid.detail);
    const exact = readLoftSolid(stand.part, ...met.at)!;
    assert.ok(Math.abs(exact.distance - lift) <= 0.01 * stand.part.solid.detail, `exact ${i}: ${exact.distance} vs ${lift}`);
  }

  // Minimum-work negative control: facing separated balls terminate when backtracking collapses to zero step
  // instead of spinning through the full step budget.
  const leftBall = ball(-15, 0);
  const rightBall = ball(15, 0);
  let separatedWalks: number = 0;
  const countedRight: ILoftStand = {
    ...rightBall.stand,
    chart: {
      ...rightBall.stand.chart,
      get faces() {
        ++separatedWalks;
        return rightBall.stand.chart.faces;
      },
    },
  };
  assert.equal(
    meetLoftStands({
      stands: [leftBall.stand, countedRight],
      joined: () => false,
      cells: [leftBall.cellAt([0, 0, 0]), rightBall.cellAt([0, 0, 0])],
      from: [0, 0, 0],
    }),
    null,
  );
  assert.ok(separatedWalks <= 4, `expected immediate stop on zero-step separation, got ${separatedWalks} walks`);

  // leaveLoftStand along the limb starting from a trunk cell below the turn seam must also find the rim crossing.
  const left = leaveLoftStand({
    slide: prepareLoftSlide(limb),
    own: limb,
    other: trunk,
    from: { along: 3, turn: 0.25, length: 0, share: 0 },
    cell: trunkBelow,
    coming: { ahead: 1, side: 1 },
    near: 0.01,
  });
  assert.ok(left, "expected leaveLoftStand across turn seam to find exit");
  const exactTrunk = readLoftSolid(trunk.part, ...left.at)!;
  assert.ok(Math.abs(exactTrunk.distance) <= 0.015, `leaveLoftStand residual ${exactTrunk.distance}`);

  // Nearby negative control: shift limb just clear of the tapering trunk (no intersection); must return null.
  const clearLimb: ILoftStand = listLoftStands({ type: "part", name: "clear", solid: limbSolid(11.5), root: 0, frame: null })[0]!;
  assert.equal(
    meetLoftStands({
      stands: [clearLimb, trunk],
      joined: () => true,
      cells: [placeOnStand(clearLimb, 3, 0.25).cell, trunkBelow],
      from: [10.0, 4.5, 0.2],
    }),
    null,
  );
  assert.equal(
    leaveLoftStand({
      slide: prepareLoftSlide(clearLimb),
      own: clearLimb,
      other: trunk,
      from: { along: 3, turn: 0.25, length: 0, share: 0 },
      cell: trunkBelow,
      coming: { ahead: 1, side: 1 },
      near: 0.01,
    }),
    null,
  );
});
