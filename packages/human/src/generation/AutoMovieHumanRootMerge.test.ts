import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConicLoftResolver } from "../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftResolver } from "../internal/conic/conic-loft/humanConicLoftResolver";
import { AutoMovieHumanConicLoft } from "./AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "./AutoMovieHumanConicSection";
import { AutoMovieHumanRootMerge } from "./AutoMovieHumanRootMerge";

/**
 * Synthetic parent tube along +Y with an elliptical cross section and closed
 * top tip, independent of any specimen preset.
 */
function makeParent(turn?: number): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 30, 60, 90];
  const radiusU: number[] = [28, 27, 26, 24];
  const radiusV: number[] = [20, 19.5, 19, 18];
  const values: number[][] = [
    radiusU,
    knots.map((): number => 0),
    knots.map((): number => 0),
    radiusV,
    radiusU.map((r: number): number => -r),
    knots.map((): number => 0),
    knots.map((): number => 0),
    radiusV.map((r: number): number => -r),
    knots.map((): number => 0.42),
    knots.map((): number => 0.42),
    knots.map((): number => 0.42),
    knots.map((): number => 0.42),
  ];
  return {
    name: "synthetic.parent",
    centres: [
      [0, 0, 0],
      [0, 90, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
    tips: [null, { from: 90, tip: 105, rings: 8 }],
    ...(turn === undefined ? {} : { turn, pitch: 1 }),
  };
}

/**
 * Synthetic child branch starting inside the parent wall and angling outward
 * along +X/+Y so rays from its early knots intersect the parent skin.
 */
function makeChild(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 10, 25, 45];
  const radius: number[] = [8, 9, 8.5, 7.5];
  const values: number[][] = [
    radius,
    knots.map((): number => 0),
    knots.map((): number => 0),
    radius,
    radius.map((r: number): number => -r),
    knots.map((): number => 0),
    knots.map((): number => 0),
    radius.map((r: number): number => -r),
    knots.map((): number => 0.45),
    knots.map((): number => 0.45),
    knots.map((): number => 0.45),
    knots.map((): number => 0.45),
  ];
  return {
    name: "synthetic.child",
    centres: [
      [14, 55, 0],
      [42, 92, 0],
    ],
    halves: [],
    up: [0, 1, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
  };
}

describe("AutoMovieHumanRootMerge.register", (): void => {
  const places: readonly AutoMovieHumanRootMerge.IPlace[] = [
    { knot: 0, side: 0, proud: 2 },
    { knot: 1, side: 1, proud: 1.5 },
    { knot: 1, side: 0, proud: 1, arc: true },
  ];

  test("ignores parent turn sampling bit-identically and reuses a shared parent resolver", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const parentWithTurn: IAutoMovieHumanConicLoft.IFamily = makeParent(0.1);
    const parentWithoutTurn: IAutoMovieHumanConicLoft.IFamily = makeParent();

    const resolver: IHumanConicLoftResolver =
      humanConicLoftResolver(parentWithTurn);
    // Warm the resolver with stations shared by caster's 1 mm wall grid.
    const warmStations: number[] = Array.from(
      { length: 91 },
      (_: unknown, k: number): number => k,
    );
    AutoMovieHumanConicLoft.part(
      { ...parentWithTurn, turn: undefined },
      warmStations,
      resolver,
    );
    const hitsBefore: number = resolver.hits;

    const fromTurn: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parentWithTurn, places, resolver);
    const fromPlain: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parentWithoutTurn, places);

    assert.ok(
      resolver.hits > hitsBefore,
      "register must reuse cached parent section resolutions when a shared resolver is passed",
    );
    assert.equal(fromTurn.values.length, fromPlain.values.length);
    for (let r: number = 0; r < fromTurn.values.length; ++r) {
      const a: number[] = fromTurn.values[r]!;
      const b: number[] = fromPlain.values[r]!;
      assert.equal(a.length, b.length);
      for (let c: number = 0; c < a.length; ++c)
        assert.ok(
          Object.is(a[c], b[c]),
          `values[${r}][${c}]: ${a[c]} vs ${b[c]}`,
        );
    }
  });

  test("stays pure across mirroring so memoizing one registration across sides is bit-identical", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const parent: IAutoMovieHumanConicLoft.IFamily = makeParent(0.1);

    const once: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parent, places);
    const snapshot: number[][] = once.values.map((row: number[]): number[] => [
      ...row,
    ]);
    const positivePartOnce: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      once,
      [...once.knots],
    );
    const mirroredOnce: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanConicLoft.mirror(once, once.name + ".mirror");
    const negativePartOnce: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      mirroredOnce,
      [...mirroredOnce.knots],
    );

    // Registration output must remain unmutated after lofting and mirroring.
    assert.deepEqual(once.values, snapshot);

    const independentSecond: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parent, places);
    const positivePartTwice: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      independentSecond,
      [...independentSecond.knots],
    );
    const mirroredTwice: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanConicLoft.mirror(
        independentSecond,
        independentSecond.name + ".mirror",
      );
    const negativePartTwice: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      mirroredTwice,
      [...mirroredTwice.knots],
    );

    assert.deepEqual(positivePartOnce.front, positivePartTwice.front);
    assert.deepEqual(positivePartOnce.side, positivePartTwice.side);
    assert.deepEqual(negativePartOnce.front, negativePartTwice.front);
    assert.deepEqual(negativePartOnce.side, negativePartTwice.side);
  });
});
