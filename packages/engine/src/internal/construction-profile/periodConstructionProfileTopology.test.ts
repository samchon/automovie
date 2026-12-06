import type {
  IAutoMovieConstructionProfileLoop,
  IAutoMovieConstructionProfilePiece,
  IAutoMovieConstructionProfileSource,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { periodConstructionProfileTopology } from "./periodConstructionProfileTopology";

describe("periodConstructionProfileTopology", () => {
  const piece = (clock: [number, number]): IAutoMovieConstructionProfilePiece => ({ id: "a", source: "s", clock, direction: 1, branch: "b" });
  const loop = (pieces: IAutoMovieConstructionProfilePiece[]): IAutoMovieConstructionProfileLoop => ({
    id: "l",
    kind: "outer",
    orientation: 1,
    domain: [0, 1],
    pieces,
  });
  const curve = (period: number | undefined): IAutoMovieConstructionProfileSource.ICurve => ({
    domain: [0, 1],
    clock: [0, 4],
    ...(period === undefined ? {} : { period }),
    point: () => [0, 0],
    jet: () => null,
  });

  test("closes a lone piece that spans exactly one period", () => {
    const only: IAutoMovieConstructionProfilePiece = piece([0.5, 2.5]);
    assert.equal(periodConstructionProfileTopology(loop([only]), only, curve(2)), 1);
  });

  test("leaves open a partial span, an aperiodic curve and a loop of several pieces", () => {
    const only: IAutoMovieConstructionProfilePiece = piece([0.5, 2]);
    assert.equal(periodConstructionProfileTopology(loop([only]), only, curve(2)), undefined);
    const full: IAutoMovieConstructionProfilePiece = piece([0, 2]);
    assert.equal(periodConstructionProfileTopology(loop([full]), full, curve(undefined)), undefined);
    assert.equal(periodConstructionProfileTopology(loop([full, piece([2, 4])]), full, curve(2)), undefined);
  });
});
