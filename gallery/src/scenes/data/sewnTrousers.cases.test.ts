import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PLAYGROUND_BODIES } from "../../playground/data/PLAYGROUND_BODIES";
import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { playgroundGarments } from "../../playground/package/playgroundGarments";
import { SceneBuild } from "./SceneBuild";
import { sewnTrousers } from "./sewnTrousers";

const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

const bodies: readonly string[] = Object.keys(PLAYGROUND_BODIES);

function tape(body: string): IAutoMovieModelProducts.ITailorMeasurements {
  return ArchetypeRegistry.requireValue(
    compiler.model.product(PlaygroundBodies.source(body, body), { type: "tailorMeasurements" }),
  );
}

/** The body with the smallest or the largest hips. */
function byHips(pick: "smallest" | "largest"): string {
  return [...bodies].sort((a, b) => tape(a).hip - tape(b).hip)[
    pick === "smallest" ? 0 : bodies.length - 1
  ]!;
}

describe("sewnTrousers", (): void => {
  it("cuts a pair from each body's own measures", (): void => {
    assert.deepEqual(
      bodies.flatMap((body: string): string[] => {
        const { layer } = sewnTrousers("trousers", "p", tape(body));
        const cut = compiler.model.product(layer.garment, { type: "cut" });
        return cut.success ? [] : [`${body}: ${JSON.stringify(cut.errors)}`];
      }),
      [],
    );
  });

  it("is refused on the largest performer in the smallest one's cut", (): void => {
    const dressing = playgroundGarments.dressing({
      performers: [SceneBuild.person("p", byHips("largest"), 0, 0, 0, [])],
      garments: [sewnTrousers("trousers", "p", tape(byHips("smallest")))],
    }, "p", new Map());
    assert.ok(dressing !== null);
    const fit = compiler.model.product(dressing, { type: "layers" });
    assert.ok(!fit.success, "the wider performer is refused");
    assert.ok(fit.errors.length > 0, JSON.stringify(fit.errors));
  });
});
