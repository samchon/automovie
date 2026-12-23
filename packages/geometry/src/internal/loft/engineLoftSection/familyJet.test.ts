import assert from "node:assert/strict";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import { describe, test } from "vitest";

import { jet as basisJet } from "../engineLoftSectionBasis/jet";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";
import type { Family } from "./Family";
import { familyJet } from "./familyJet";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";

describe("familyJet", () => {
  test("reads a native family through the native section owner", () => {
    const field: Family = {
      kind: "native",
      inputs: {
        extents: [1, 2, 3, 4].map((v: number): [number, number, number] => [v, 0, 0]),
        shoulders: [0.3, 0.4, 0.5, 0.6].map((v: number): [number, number, number] => [v, 0, 0]),
      },
    };
    assert.deepEqual(requireLoftSample(familyJet(field), 0.7), requireLoftSample(nativeJet(field.inputs), 0.7));
  });

  test("reads a basis family as a prepared basis jet of its rows", () => {
    // An order-1 circle of radius 2: coefficient, slope and curvature rows.
    const rows: readonly [number[], number[], number[]] = [
      [2, 0],
      [0, 0],
      [0, 0],
    ];
    const field: Family = { kind: "basis", order: 1, rows };
    const prepared: ILoftSectionBasis.IPrepared = { kind: "jet", order: 1, rows };
    assert.deepEqual(requireLoftSample(familyJet(field), 0.7), basisJet(prepared, 0.7));
  });
});
