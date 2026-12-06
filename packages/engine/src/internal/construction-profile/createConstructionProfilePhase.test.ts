import type {
  IAutoMovieConstructionProfile,
  IAutoMovieConstructionProfileSource,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfilePhase } from "./createConstructionProfilePhase";

describe("createConstructionProfilePhase", () => {
  // One loop over stations [0, 10] mm with a reversed piece on clocks [1, 3]: coordinate c reads clock 3 - 2c.
  const definition = {
    loops: [
      {
        id: "outer",
        kind: "outer",
        orientation: 1,
        domain: [0, 0.01],
        pieces: [{ id: "a", source: "curve", clock: [1, 3], direction: -1, branch: "b" }],
      },
    ],
  } as IAutoMovieConstructionProfile;
  // The local curve (clock, station) with unit phase speed and a unit second phase derivative along v.
  const curve = (phase: boolean, empty: boolean = false): IAutoMovieConstructionProfileSource.ICurve => {
    const read = (station: number, clock: number) =>
      empty ? null : { p: [clock, station] as [number, number], t: [1, 0] as [number, number], tt: [0, 1] as [number, number] };
    return {
      domain: [0, 10],
      clock: [1, 3],
      point: (station: number, clock: number): [number, number] => [clock, station],
      jet: (station: number, clock: number) => {
        const r = read(station, clock);
        return r === null ? null : { p: r.p, s: [0, 1], t: r.t, ss: [0, 0], st: [0, 0], tt: r.tt };
      },
      ...(phase ? { phase: read } : {}),
    };
  };
  const source = (c: IAutoMovieConstructionProfileSource.ICurve, spread: number = 1): IAutoMovieConstructionProfileSource =>
    ({
      curves: new Map([["curve", c]]),
      plane: { id: "p", axis: { at: (): IAutoMovieLoftSectionFrame => ({ origin: [10, 0, 0], u: [0, spread, 0], v: [0, 0, 1] }) } },
    }) as unknown as IAutoMovieConstructionProfileSource;

  test("places the local reading in the world and scales its derivatives by the clock's span and direction", () => {
    for (const phase of [true, false])
      assert.deepEqual(createConstructionProfilePhase(source(curve(phase)), definition)("a", 5, 0.25), {
        p: [10, 2.5, 5],
        // The frame carries each component as scale * (u x + v y); -2 * (0 + 0) is -0.
        t: [-0, -2, -0],
        tt: [0, 0, 4],
      });
  });

  test("refuses a query outside the piece's chart", () => {
    const read = createConstructionProfilePhase(source(curve(true)), definition);
    for (const [piece, station, coordinate] of [["b", 5, 0.5], ["a", -1, 0.5], ["a", 11, 0.5], ["a", 5, -0.1], ["a", 5, 1.1]] as const)
      assert.throws(() => read(piece, station, coordinate), /Original phase query is outside its actual piece chart/);
  });

  test("refuses a curve that cannot differentiate there", () => {
    assert.throws(
      () => createConstructionProfilePhase(source(curve(true, true)), definition)("a", 5, 0.5),
      /Original profile phase derivatives are unavailable/,
    );
  });

  test("refuses a world placement that overflows", () => {
    // Clock 2 along u = (0, MAX_VALUE, 0) reads 2 MAX_VALUE.
    assert.throws(
      () => createConstructionProfilePhase(source(curve(true), Number.MAX_VALUE), definition)("a", 5, 0.5),
      /Original phase query has an unrepresentable world result/,
    );
  });
});
