import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import type { AutoMovieHumanF1SourceScope } from "../../../generation/AutoMovieHumanF1SourceScope";
import { resolveHumanSourceScope } from "./resolveHumanSourceScope";

function createSyntheticFamily(): IAutoMovieHumanConicLoft.IFamily {
  return {
    name: "synthetic.limb",
    centres: [
      [0, 0, 0],
      [0, 100, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [10, 50, 100],
    layout: {
      mirror: false,
      anchors: [
        { kind: "u", mid: false, guide: true },
        { kind: "v", mid: false, guide: true },
        { kind: "u", mid: false, guide: true },
        { kind: "v", mid: false, guide: true },
      ],
      splits: [0, 0, 0, 0],
    },
    values: Array.from({ length: 12 }, (): number[] => [1, 1, 1]),
    tips: [
      { from: 10, tip: 5, rings: 6 },
      { from: 92, tip: 105, rings: 8 },
    ],
  };
}

describe("resolveHumanSourceScope", () => {
  it("clips arm wall domain to until, strips distal cap, and preserves proximal cap", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = createSyntheticFamily();
    const resolved: AutoMovieHumanF1SourceScope.IResult =
      resolveHumanSourceScope(family, { kind: "arm", until: 80, turn: 0.15 });

    expect(resolved.wallDomain).toEqual([10, 80]);
    expect(resolved.family.tips?.[0]).toEqual(family.tips?.[0]);
    expect(resolved.family.tips?.[1]).toBeNull();
    expect(resolved.family.turn).toBe(0.15);
  });

  it("stops hand and leg wall domains at the distal tip start and strips hand proximal cap", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = createSyntheticFamily();
    const hand: AutoMovieHumanF1SourceScope.IResult = resolveHumanSourceScope(
      family,
      { kind: "hand" },
    );
    expect(hand.wallDomain).toEqual([10, 92]);
    expect(hand.family.tips?.[0]).toBeNull();
    expect(hand.family.tips?.[1]).toEqual(family.tips?.[1]);

    const leg: AutoMovieHumanF1SourceScope.IResult = resolveHumanSourceScope(
      family,
      { kind: "leg", turn: 0.2 },
    );
    expect(leg.wallDomain).toEqual([10, 92]);
    expect(leg.family.tips?.[0]).toEqual(family.tips?.[0]);
    expect(leg.family.tips?.[1]).toEqual(family.tips?.[1]);
    expect(leg.family.turn).toBe(0.2);
  });

  it("applies phase spacing on trunk and nose scopes and refuses non-increasing domains", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = createSyntheticFamily();
    const trunk: AutoMovieHumanF1SourceScope.IResult = resolveHumanSourceScope(
      family,
      { kind: "trunk", phase: 0.02 },
    );
    expect(trunk.wallDomain).toEqual([10, 100]);
    expect(trunk.family.phase).toBe(0.02);

    expect((): AutoMovieHumanF1SourceScope.IResult =>
      resolveHumanSourceScope(family, { kind: "arm", until: 10 }),
    ).toThrow();
  });
});
