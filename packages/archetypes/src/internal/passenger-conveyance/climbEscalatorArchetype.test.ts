import type { IAutoMovieErrorFeasible } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { climbEscalatorArchetype } from "./climbEscalatorArchetype";

const flight = (t: number): IAutoMovieTransform => ({
  translation: { x: 0, y: t, z: t },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
});

describe("climbEscalatorArchetype", (): void => {
  test("climbs the running flight with the steps", (): void => {
    assert.equal(climbEscalatorArchetype({ direction: "up", flight }, "up"), flight);
    assert.equal(climbEscalatorArchetype({ direction: "down", flight }, "down"), flight);
  });

  test("climbs against the steps only when the author says so", (): void => {
    assert.equal(climbEscalatorArchetype({ direction: "down", flight }, "up", true), flight);
    for (const against of [undefined, false])
      assert.throws(
        () => climbEscalatorArchetype({ direction: "down", flight }, "up", against),
        (error: unknown): boolean => {
          if (!(error instanceof AutoMovieArchetypeRefusal)) return false;
          const feasible: IAutoMovieErrorFeasible | null = error.feasible;
          return (
            error.archetype === "escalator" &&
            error.axis === "climb.heading" &&
            error.value === "up" &&
            feasible !== null &&
            feasible.kind === "alternatives" &&
            JSON.stringify(feasible.values) === JSON.stringify(["down"]) &&
            error.reason === "the escalator runs down"
          );
        },
      );
  });
});
