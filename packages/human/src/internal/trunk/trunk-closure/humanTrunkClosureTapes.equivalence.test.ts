import assert from "node:assert/strict";

import type {
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";
import { test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { humanTrunkFeaturesBreasts } from "../trunk-features/humanTrunkFeaturesBreasts";
import { humanTrunkFeaturesScapulae } from "../trunk-features/humanTrunkFeaturesScapulae";
import { humanTrunkKeysHeights } from "../trunk-keys/humanTrunkKeysHeights";
import { humanTrunkKeysSites } from "../trunk-keys/humanTrunkKeysSites";
import { humanTrunkSolveBisect } from "../trunk-solve/humanTrunkSolveBisect";
import { humanTrunkSolverContext } from "../trunk-solver/humanTrunkSolverContext";
import { HUMAN_TRUNK_TAPES_STEPS } from "../trunk-tapes/HUMAN_TRUNK_TAPES_STEPS";
import { humanTrunkClosureGirthAt } from "./humanTrunkClosureGirthAt";
import { humanTrunkClosureTapes } from "./humanTrunkClosureTapes";

test("fitting projection keeps the wall fixed and matches full surface trials exactly", (): void => {
  const source = humanBodyLawPrepareSources(F_AVERAGE.params);
  const neck = source.neckBoundary();
  if (!neck.success) assert.fail(JSON.stringify(neck.errors));
  let sitesRead: number = 0;
  const ctx: IAutoMovieHumanTrunkContext = humanTrunkSolverContext({
    stature: source.stature,
    crotch: source.limbs.crotch,
    neckBoundary: neck.value.seat,
    inputs: {
      ...source.trunkInputs,
      get bustSpan(): number {
        ++sitesRead;
        return source.trunkInputs.bustSpan;
      },
    },
  });
  const state: IAutoMovieHumanTrunkState = {
    waist: ctx.fixed.crotch + 0.4 * ctx.span,
    bust: ctx.fixed.crotch + 0.7 * ctx.span,
    anterior: 0.9, shoulderZ: 180, groin: 120, projection: 0,
    widths: { buttock: 150, highHip: 145, waist: 120, fold: 130, bust: 140 },
  };
  const buttock: number = state.widths.buttock;
  humanTrunkClosureTapes(ctx, state);
  const reads: number = sitesRead;
  assert.ok(state.projection > 0);

  // The hip tape follows the chest tape. Reconstruct the column as it
  // stood during the projection solve, rebuilding both reliefs per trial.
  const trial: IAutoMovieHumanTrunkState = { ...state, widths: { ...state.widths, buttock } };
  const { chest } = ctx.fixed.inputs;
  const { bust } = humanTrunkKeysHeights(ctx, trial);
  const expected: number = humanTrunkSolveBisect(0, chest / (2 * Math.PI), (p: number): number => {
    trial.projection = p;
    return humanTrunkClosureGirthAt(ctx, trial, bust, (col) => {
      const sites = humanTrunkKeysSites(ctx, trial, col);
      return [...humanTrunkFeaturesBreasts(col, sites), ...humanTrunkFeaturesScapulae(col, sites)];
    }) - chest;
  }, 1);
  assert.equal(state.projection, expected);
  // Only changing the chest and hip widths requires new sites. The
  // projection interval needs one final set at the accepted wall width.
  assert.ok(reads <= 2 * HUMAN_TRUNK_TAPES_STEPS + 1, `${reads} site preparations`);
});
