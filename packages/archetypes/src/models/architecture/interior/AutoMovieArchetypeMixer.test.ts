import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeMixer as M } from "./AutoMovieArchetypeMixer";

test("carries lift without rotating the outlet", () => {
  const compiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(compiler.update(A.model(id, root)));

  try {
    // 1. Dry mixer (no stream channel) vs wet mixer (optional pouring channel + stream output).
    const dryMixer: IAutoMoviePartAssembly = M.compose();
    const wetMixer: IAutoMoviePartAssembly = M.compose({
      stream: { flow: 0.00015, speed: 1.2, falls: 0.18 },
    });
    const mixerModel: IAutoMoviePartModel = A.model(
      "basin-mixer",
      A.use(dryMixer),
    );
    requireArchetypeFixture(compiler.add(mixerModel));
    assert.equal(changes("basin-mixer", A.use(dryMixer)), false);

    // 2. Mount the same mixer definition onto two sibling decks of contrasting widths without resampling either.
    const washbasinDeck: IAutoMoviePartAssembly = M.deck({
      width: 0.55,
      depth: 0.45,
      mixer: dryMixer,
    });
    const kitchenDeck: IAutoMoviePartAssembly = M.deck({
      width: 0.9,
      depth: 0.55,
      mixer: wetMixer,
      hasStream: true,
    });
    const counterBay: IAutoMoviePartAssembly = A.assemble({
      base: "washbasin",
      uses: {
        washbasin: A.use(washbasinDeck, { seed: 11 }),
        kitchen: A.use(kitchenDeck, { seed: 29 }),
      },
      joins: {},
      controls: {
        basinTap: A.ref("washbasin", "tap"),
        basinLift: A.ref("washbasin", "lift"),
        kitchenTap: A.ref("kitchen", "tap"),
        kitchenLift: A.ref("kitchen", "lift"),
        kitchenPour: A.ref("kitchen", "pouring"),
      },
    });

    for (const next of [
      () => A.use(wetMixer),
      () => A.use(M.compose({ leverTurn: 60, leverLift: 25 })),
      () => A.use(washbasinDeck),
      () => A.use(kitchenDeck),
      () => A.use(counterBay),
    ]) {
      assert.equal(changes("basin-mixer", next()), true);
      assert.equal(changes("basin-mixer", next()), false);
    }
  } finally {
    compiler.close();
  }
});

// Open until AC22/AC24 land compiler.parts.prepare pose evaluation on empty turret pivot frames.
test.todo("rotates the empty turret pivot and lifts the lever while keeping the spout mouth stationary");
