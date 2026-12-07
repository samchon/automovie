import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { refuseQuadrupedEquipmentSolid } from "./refuseQuadrupedEquipmentSolid";

describe("refuseQuadrupedEquipmentSolid", (): void => {
  test("throws a parameter refusal on the equipment axis naming the obstacle", (): void => {
    const value = { radius: 0.02, sphere: "hump" };
    assert.throws(
      () => refuseQuadrupedEquipmentSolid("camel", "pack-rail", value, "hump"),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.kind === "parameter" &&
        error.archetype === "camel" &&
        error.axis === "equipment.pack-rail" &&
        error.value === value &&
        error.feasible === null &&
        error.reason.includes("outside hump"),
    );
  });
});
