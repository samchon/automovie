import type { IAutoMovieResolvedRig, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { relateBodies } from "../test/relateBodies";
import { rigTies } from "./rigTies";

test("a sum ties the coordinate that multiplies a term to the one that it multiplies", (): void => {
  for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG]) {
    const { staging }: relateBodies.IRelated = relateBodies({ end: 1, bodies: [{ rig }], relations: [] });
    const body = staging.bodies[0]!;
    const [first, second] = body.rig.coordinates.flatMap(({ least, most }, number): readonly number[] => (least === most ? [] : [number]));
    const sum: IAutoMovieResolvedRig.ISum = {
      type: "sum",
      coordinates: Int32Array.of(first!),
      factors: Float64Array.of(1),
      times: Int32Array.of(second!),
      least: 0,
      most: 0,
    };
    const tied: IAutoMovieResolvedStaging = {
      ...staging,
      bodies: [{ ...body, rig: { ...body.rig, couplings: [sum] } }],
    };
    const roots: Int32Array = numberUnknowns(tied);
    assert.deepEqual(rigTies(tied, roots, 0)[0], {
      unknowns: [first! + 1, second! + 1],
      moves: true,
    });
  }
});
