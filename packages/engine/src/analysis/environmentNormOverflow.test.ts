import assert from "node:assert/strict";
import type { IAutoMovieEnvironmentContext, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineEnvironment } from "./AutoMovieEngineEnvironment";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { analysisContext } from "../internal/test/engine/analysisContext";

describe("AutoMovieEngineEnvironment.validateContext direction norms", (): void => {
  /**
   * A direction with finite components cannot bypass the horizon rule through an overflowing norm.
   *
   * Scenarios:
   * 1. Overflowing site north, ground up and sun directions are refused at their vector paths.
   * 2. Large directions with representable norms keep above-horizon acceptance and below-horizon beam refusal.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Exercises the real environment validator and requires located range violations for overflowing norms, catching the former silent usable-direction skip.
   * @evidence contracts/development/testing.md#independent-expectations Two Number.MAX_VALUE components have an unrepresentable Euclidean norm; vertical finite rescaling preserves the sign of solar elevation. Expected paths follow the public validator contract.
   * @evidence contracts/development/common.md#meaningful-documentation Checks overflow at site north, ground up and instant sun paths. Compares large representable directions above and below the horizon while the beam remains positive.
   */
  test("A direction with finite components cannot bypass the horizon rule through an overflowing norm", (): void => {
    for (const field of ["north", "ground", "sun"] as const) {
      const context: IAutoMovieEnvironmentContext = analysisContext();
      const direction: IAutoMovieVector3 = {
        x: Number.MAX_VALUE,
        y: -Number.MAX_VALUE,
        z: 0,
      };
      if (field === "north") context.north = direction;
      else if (field === "ground") context.ground.up = direction;
      else context.instants[0]!.sun = direction;
      const location: string =
        field === "north"
          ? "$input.north"
          : field === "ground"
            ? "$input.ground.up"
            : "$input.instants[0].sun";
      assert.ok(hasViolation(
          AutoMovieEngineEnvironment.validateContext({ context }),
          "range",
          location,
        ), `overflowing ${field} is refused`);
    }
    const finite: IAutoMovieEnvironmentContext = analysisContext();
    finite.ground.up = { x: 0, y: 1e300, z: 0 };
    finite.instants[0]!.sun = { x: 0, y: 1e300, z: 0 };
    assert.ok(AutoMovieEngineEnvironment.validateContext({ context: finite }).success, "large finite norms remain valid");
    finite.instants[0]!.sun.y = -1e300;
    assert.ok(hasViolation(
        AutoMovieEngineEnvironment.validateContext({ context: finite }),
        "range",
        "$input.instants[0].directNormalIlluminance",
      ), "finite negative elevation still forbids a beam");
  });
});
