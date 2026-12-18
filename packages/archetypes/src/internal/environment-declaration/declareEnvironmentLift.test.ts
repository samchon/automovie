import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { declareEnvironmentLift } from "./declareEnvironmentLift";

const INPUT: AutoMovieArchetypeEnvironment.ILiftProps = {
  stops: { ground: 0, deck: { type: "height", height: 4 } },
  rest: { stop: "deck", doors: "open" },
  gap: 0.035,
  landingDepth: 1.6,
};

function compile(
  input: AutoMovieArchetypeEnvironment.ILiftProps,
): IAutoMovieResult<IAutoMovieCompiledEnvironment, IAutoMovieError, null> {
  return AutoMovieCoreEnvironmentCompiler.compile({
    id: "tower",
    entries: [
      {
        id: "lift",
        content: requireArchetypeFixture(declareEnvironmentLift(input, 1)),
      },
    ],
  });
}

describe("declareEnvironmentLift", (): void => {
  test("stands the car at its rest stop, its floor level with the landing", (): void => {
    const { anchors, runtime } = requireArchetypeFixture(compile(INPUT));
    for (const part of ["cab", "stops/ground/landing", "stops/deck/landing"])
      assert.deepEqual(
        ["floor", "sill"].map(
          (site) =>
            runtime.props
              .find(({ node }) => node === `tower/lift/${part}`)
              ?.model.affordances?.find(({ id }) => id === site)?.kind,
        ),
        ["surface", "surface"],
        part,
      );
    const deck = anchors["lift/deck"];
    assert.ok(deck, Object.keys(anchors).join(", "));
    assert.ok(nclose(deck.translation.y, 4), `${deck.translation.y}`);
  });

  test("hands a gap smaller than the car's leaf to the compiler, which refuses it", (): void => {
    const result = compile({ ...INPUT, gap: 0.02 });
    assert.ok(!result.success);
    assert.ok(
      result.errors.some(({ path }) => path.endsWith(".gap")),
      JSON.stringify(result.errors),
    );
  });

  test("reports an impossible car and builds nothing", (): void => {
    const result = declareEnvironmentLift({
      ...INPUT,
      car: { door: -1 },
    });
    assert.ok(!result.success);
    assert.ok(result.errors.length > 0);
  });
});
