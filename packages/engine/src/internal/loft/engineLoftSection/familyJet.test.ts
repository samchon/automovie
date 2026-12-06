import type { IAutoMovieLoftSectionLegacy } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { jet as legacyJet } from "../engineLoftSectionLegacy/jet";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";
import type { Family } from "./Family";
import { familyJet } from "./familyJet";

describe("familyJet", () => {
  test("reads a native family through the native section owner", () => {
    const field: Family = {
      kind: "native",
      inputs: {
        extents: [1, 2, 3, 4].map((v: number): [number, number, number] => [v, 0, 0]),
        shoulders: [0.3, 0.4, 0.5, 0.6].map((v: number): [number, number, number] => [v, 0, 0]),
      },
    };
    assert.deepEqual(familyJet(field)(0.7), nativeJet(field.inputs)(0.7));
  });

  test("reads a basis family as a prepared legacy jet of its rows", () => {
    // An order-1 circle of radius 2: coefficient, slope and curvature rows.
    const rows: readonly [number[], number[], number[]] = [
      [2, 0],
      [0, 0],
      [0, 0],
    ];
    const field: Family = { kind: "basis", order: 1, rows };
    const prepared: IAutoMovieLoftSectionLegacy.IPrepared = { kind: "jet", order: 1, rows };
    assert.deepEqual(familyJet(field)(0.7), legacyJet(prepared, 0.7));
  });
});
