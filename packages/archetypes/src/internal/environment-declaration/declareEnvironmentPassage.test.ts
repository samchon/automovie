import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentEntry,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { declareEnvironmentPassage } from "./declareEnvironmentPassage";

/** Two blocks 10 m apart, the second one's roof as high as stated. */
function compile(
  props: AutoMovieArchetypeEnvironment.IPassageProps,
  height: number,
): IAutoMovieCompiledEnvironment {
  const post = (id: string, z: number, y: number): IAutoMovieEnvironmentEntry => ({
    id,
    place: { offset: { x: 0, y, z } },
    content: {
      type: "mass",
      outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
      height: 1,
      finish: { color: "#808080" },
    },
  });
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "town",
    entries: [
      post("near", 0, 0),
      post("far", 10, height),
      { id: "span", content: declareEnvironmentPassage(props) },
    ],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

describe("declareEnvironmentPassage", (): void => {
  test("reads an end by its name, as an anchor or as an opening", (): void => {
    const span = (from: AutoMovieArchetypeEnvironment.IPassageEndpoint) =>
      declareEnvironmentPassage({ kind: "bridge", from, to: "far", width: 2 });
    assert.deepEqual(span({ type: "anchor", anchor: "near" }), span("near"));
    assert.deepEqual(span({ opening: "near" }), span("near"));
    assert.equal(span("near").from, "near");
  });

  test("spans two landings as a deck, a slope or steps", (): void => {
    const ends = { from: "near", to: "far", width: 2 } as const;
    const nodes = (place: IAutoMovieCompiledEnvironment): string[] =>
      place.stage.set.map(({ node }) => node).filter((node) => node.startsWith("town/span"));
    const bridge = compile({ kind: "bridge", ...ends }, 0);
    assert.deepEqual(nodes(bridge), ["town/span/deck"]);
    assert.equal(bridge.runtime.world.routes[0]!.allowedFormationWidth, 2);

    const ramp = compile({ kind: "ramp", maximumSlope: 0.1, thickness: 0.3, ...ends }, 1);
    assert.deepEqual(nodes(ramp), ["town/span/deck"]);

    const stairs = compile({ kind: "stairs", steps: 4, ...ends }, 1);
    assert.deepEqual(
      nodes(stairs),
      [1, 2, 3, 4].map((step) => `town/span/step${step}`),
    );
    const tops = stairs.stage.space!.surfaces
      .filter(({ id }) => id.startsWith("town/span/step"))
      .map(({ anchor }) => anchor!.y);
    for (const [step, top] of tops.entries())
      assert.ok(nclose(top, (step + 1) / 4, 1e-9), `${tops}`);
  });
});
