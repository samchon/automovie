import type { IAutoMovieModelShapePattern } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGrownLimb } from "./IGrownLimb";
import type { IGrowthRule } from "./IGrowthRule";
import { growLimbs } from "./growLimbs";

const LIMB: IAutoMovieModelShapePattern.ILimb = { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 1 };

const grow = (rule: Partial<IGrowthRule> & Pick<IGrowthRule, "limbs" | "first">): growLimbs.IGrown =>
  growLimbs({ seed: 1, radius: 0.1, rounds: 3, ...rule });

const length = ({ rows }: IGrownLimb): number => {
  const [a, b] = [rows[0]!.translation, rows.at(-1)!.translation];
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
};
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

test("rewrites A(s) to F(s)[+A(s/2)][-A(s/2)] round by round", (): void => {
  const { wood, missed, pointed } = grow({ first: "stem", limbs: { stem: { ...LIMB,
    bears: [{ limb: "stem", count: 2, start: 1, angle: 40, size: 0.5, around: { from: 0, step: 180 } }] } } });
  assert.deepEqual([missed, pointed], [null, 0]);
  assert.deepEqual(wood.map(({ id }) => id), ["stem", "stem/0.0", "stem/0.1",
    "stem/0.0/0.0", "stem/0.0/0.1", "stem/0.1/0.0", "stem/0.1/0.1"]);
  assert.deepEqual(wood.map(({ parent }) => parent), [-1, 0, 0, 1, 1, 2, 2]);
  for (const limb of wood) assert.ok(near(length(limb), 0.5 ** limb.depth), limb.id);
  // The two of a fork mirror each other about what bears them.
  const [left, right] = [wood[1]!.rows[1]!.translation, wood[2]!.rows[1]!.translation];
  assert.ok(near(left.x, -right.x) && near(left.z, -right.z) && near(left.y, right.y));
  assert.ok(near(Math.atan2(Math.abs(left.z), left.y - 1), (40 * Math.PI) / 180));
});

test("a changed kind of the last round leaves the rounds before it bit for bit", (): void => {
  const plant = (twig: Partial<IAutoMovieModelShapePattern.ILimb>, seed: number = 5): readonly IGrownLimb[] =>
    grow({ seed, first: "trunk", limbs: {
      trunk: { ...LIMB, gnarl: 3, sections: 4, bears: [{ limb: "bough", count: 5, start: 0.2, angle: 50, vary: { size: 0.3, turn: 9 } }] },
      bough: { ...LIMB, gnarl: 8, sections: 3, bears: [{ limb: "twig", count: 4, angle: 30 }] },
      twig: { ...LIMB, ...twig },
    } }).wood;
  const before = (wood: readonly IGrownLimb[]): readonly IGrownLimb[] => wood.filter(({ depth }): boolean => depth < 2);
  assert.equal(before(plant({})).length, 6);
  assert.deepEqual(before(plant({ length: 0.3, sections: 7, gnarl: 20 })), before(plant({})));
  assert.deepEqual(plant({}), plant({}));
  assert.notDeepEqual(plant({}, 6), plant({}));
});

test("grows a palm, a fern, a vine and a tuft from declarations alone", (): void => {
  const palm = grow({ first: "stem", limbs: {
    stem: { ...LIMB, length: 8, sections: 8, bears: [{ limb: "frond", count: 20, start: 1, angle: 60, radius: 0.3, around: { from: 0, step: 137.5 } }] },
    frond: { ...LIMB, length: 3, sections: 6, bears: [{ limb: "leaflet", count: 40, start: 0.1, angle: 60, radius: 0.2, around: { from: 90, step: 180 } }] },
    leaflet: { ...LIMB, length: 0.5, taper: 1 },
  } }).wood;
  assert.equal(palm.length, 1 + 20 + 20 * 40);
  for (const { rows } of palm.slice(1, 21)) assert.ok(near(rows[0]!.translation.y, 8));

  // Fronds from the origin, whose leaflets shrink to the tip.
  const fern = grow({ rounds: 2, first: [{ id: "frond", limb: "frond", count: 7, angle: 35, around: { from: 0, step: 137.5 } }], limbs: {
    frond: { ...LIMB, sections: 5, bears: [{ limb: "leaflet", count: 10, start: 0, shorter: 1, angle: 80, around: { from: 90, step: 180 } }] },
    leaflet: { ...LIMB, length: 0.3 },
  } });
  // The one at the very tip lacks all of its length and does not grow.
  assert.equal(fern.wood.length, 7 + 7 * 9);
  for (const limb of fern.wood.filter(({ depth }): boolean => depth === 1))
    assert.ok(near(length(limb), 0.3 * (1 - limb.at / 5)), limb.id);

  const vine = grow({ first: "shoot", rounds: 12, least: 0.3, limbs: {
    shoot: { ...LIMB, gnarl: 10, sections: 4, taper: 0.1, bears: [{ limb: "shoot", start: 1, size: 0.9 }] },
  } }).wood;
  // 0.9^11 = 0.31 still grows, so all twelve rounds do.
  assert.equal(vine.length, 12);
  for (const [i, limb] of vine.entries())
    if (i) assert.deepEqual(limb.rows[0]!.translation, vine[i - 1]!.rows.at(-1)!.translation);

  const tuft = grow({ rounds: 1, first: [{ limb: "blade", count: 30, angle: 15, vary: { angle: 10 } }], limbs: { blade: LIMB } }).wood;
  assert.equal(tuft.length, 30);
  assert.ok(tuft.every(({ rows, parent }): boolean => parent === -1 && rows[0]!.translation.y === 0));
});

test("ends at the shortest limb, at the most sections and at a point", (): void => {
  const bears: readonly IAutoMovieModelShapePattern.IBearing[] = [{ limb: "stem", count: 2, start: 1, size: 0.5 }];
  const stem = { ...LIMB, sections: 2, bears };
  assert.equal(grow({ first: "stem", least: 0.5, limbs: { stem } }).wood.length, 3);
  assert.equal(grow({ first: "stem", least: 0.51, limbs: { stem } }).wood.length, 1);
  const capped = grow({ first: "stem", most: 5, limbs: { stem } });
  assert.deepEqual([capped.wood.length, capped.missed], [2, "stem/0.1"]);
  const pointed = grow({ first: "stem", limbs: { stem: { ...stem, taper: 1 } } });
  assert.deepEqual([pointed.wood.length, pointed.pointed], [1, 2]);
});

test("a share of the limbs grows and a pull turns them toward its direction", (): void => {
  const count: number = 2000;
  const some = grow({ rounds: 1, first: [{ limb: "stem", count, chance: 0.3 }], limbs: { stem: LIMB } }).wood.length;
  // Four standard deviations of as many independent draws.
  assert.ok(Math.abs(some / count - 0.3) < 4 * Math.sqrt(0.21 / count));
  const lean = (strength: number): number => grow({ rounds: 1, first: [{ limb: "stem", angle: 90 }], limbs: { stem: { ...LIMB, sections: 6 } },
    pull: { direction: { x: 0, y: -1, z: 0 }, strength } }).wood[0]!.rows.at(-1)!.translation.y;
  assert.ok(lean(0.5) < -0.1 && near(lean(0), 0) && lean(-0.5) > 0.1);
});

test("hoists limb twist once per limb instead of recomputing yaw every section", (): void => {
  let twistReads: number = 0;
  const stem: IAutoMovieModelShapePattern.ILimb = {
    length: 3,
    taper: 0.4,
    gnarl: 2,
    get twist(): number {
      ++twistReads;
      return 15;
    },
    sections: 12,
  };
  const grown = grow({
    rounds: 1,
    first: [{ limb: "stem", angle: 45 }],
    limbs: { stem },
    pull: { direction: { x: 0, y: -1, z: 0 }, strength: 0.4 },
  });
  assert.equal(grown.wood.length, 1);
  assert.equal(grown.wood[0]!.rows.length, 13);
  assert.ok(twistReads <= 1, `expected twist read once per limb, got ${twistReads}`);
});
