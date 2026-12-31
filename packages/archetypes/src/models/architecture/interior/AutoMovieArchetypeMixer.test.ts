import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

test("carries lift without rotating the outlet", () => {
  const compiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(compiler.update(AutoMovieArchetypePart.model(id, root)));

  try {
    // 1. Dry mixer (no stream channel) vs wet mixer (optional pouring channel + stream output).
    const dryMixer: IAutoMoviePartAssembly = AutoMovieArchetypeMixer.compose();
    const wetMixer: IAutoMoviePartAssembly = AutoMovieArchetypeMixer.compose({
      stream: { flow: 0.00015, speed: 1.2, falls: 0.18 },
    });
    const mixerModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "basin-mixer",
      AutoMovieArchetypePart.use(dryMixer),
    );
    requireArchetypeFixture(compiler.add(mixerModel));
    assert.equal(changes("basin-mixer", AutoMovieArchetypePart.use(dryMixer)), false);

    // 2. Mount the same mixer definition onto two sibling decks of contrasting widths without resampling either.
    const washbasinDeck: IAutoMoviePartAssembly = AutoMovieArchetypeMixer.deck({
      width: 0.55,
      depth: 0.45,
      mixer: dryMixer,
    });
    const kitchenDeck: IAutoMoviePartAssembly = AutoMovieArchetypeMixer.deck({
      width: 0.9,
      depth: 0.55,
      mixer: wetMixer,
      hasStream: true,
    });
    const counterBay: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "washbasin",
      uses: {
        washbasin: AutoMovieArchetypePart.use(washbasinDeck, { seed: 11 }),
        kitchen: AutoMovieArchetypePart.use(kitchenDeck, { seed: 29 }),
      },
      joins: {},
      controls: {
        basinTap: AutoMovieArchetypePart.ref("washbasin", "tap"),
        basinLift: AutoMovieArchetypePart.ref("washbasin", "lift"),
        kitchenTap: AutoMovieArchetypePart.ref("kitchen", "tap"),
        kitchenLift: AutoMovieArchetypePart.ref("kitchen", "lift"),
        kitchenPour: AutoMovieArchetypePart.ref("kitchen", "pouring"),
      },
    });

    for (const next of [
      () => AutoMovieArchetypePart.use(wetMixer),
      () => AutoMovieArchetypePart.use(AutoMovieArchetypeMixer.compose({ leverTurn: 60, leverLift: 25 })),
      () => AutoMovieArchetypePart.use(washbasinDeck),
      () => AutoMovieArchetypePart.use(kitchenDeck),
      () => AutoMovieArchetypePart.use(counterBay),
    ]) {
      assert.equal(changes("basin-mixer", next()), true);
      assert.equal(changes("basin-mixer", next()), false);
    }
  } finally {
    compiler.close();
  }
});

test("turns and lifts the lever of a mixer over a still mouth", (): void =>
  readPart(AutoMovieArchetypeMixer.compose(), (mixer) => {
    assert.ok(Math.abs(mixer.weigh().mass - 1.5) <= 1e-9);
    mixer.stands("mouth", [0, 0.11, 0.14], [0, -1, 0]);
    // The free half of a lever 110 mm long that starts 24 mm behind the axis.
    mixer.stands("grip", [0, 0.176, 0.0585], [0, 1, 0]);
    for (const tap of [-45, 45])
      mixer.shifts("grip", { tap }, [
        Math.sign(tap) * 0.0585 * Math.SQRT1_2,
        0,
        0.0585 * (Math.SQRT1_2 - 1),
      ]);
    // The lift turns about the back of the body, 82.5 mm behind the grip and 16 mm under it.
    const cosine = Math.sqrt(0.75);
    mixer.shifts("grip", { lift: 30 }, [
      0,
      0.016 * cosine + 0.0825 * 0.5 - 0.016,
      0.0825 * cosine - 0.016 * 0.5 - 0.0825,
    ]);
    mixer.shifts("mouth", { tap: 45, lift: 30 }, [0, 0, 0]);
    mixer.refuses({ tap: 45.1 }, { lift: 30.1 });
    mixer.omits("pouring");
  }));

test("changes one deck without its sibling", (): void => {
  const weights: number[] = [];
  const place = (x: number, accepts: "base" | "support"): IAutoMoviePartPort => ({
    frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] },
    accepts,
  });
  for (const width of [0.9, 1.2])
    readPart(
      AutoMovieArchetypePart.assemble({
        base: "bay",
        uses: {
          bay: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame({
              base: place(0, "base"),
              near: place(0, "support"),
              far: place(1.5, "support"),
            }),
          ),
          washbasin: AutoMovieArchetypePart.use(AutoMovieArchetypeMixer.deck({ width: 0.55, depth: 0.45 })),
          kitchen: AutoMovieArchetypePart.use(AutoMovieArchetypeMixer.deck({ width, depth: 0.55 })),
        },
        joins: {
          washbasin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bay", "near"), AutoMovieArchetypePart.ref("washbasin", "base")),
          kitchen: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bay", "far"), AutoMovieArchetypePart.ref("kitchen", "base")),
        },
        ports: { base: AutoMovieArchetypePart.ref("bay", "base"), mouth: AutoMovieArchetypePart.ref("washbasin", "mouth") },
      }),
      (bay) => {
        // The mouth is 0.11 m over the slab of 0.04 m, on whose foot the deck stands.
        bay.stands("mouth", [0, 0.15, -0.025], [0, -1, 0]);
        weights.push(bay.weigh().mass);
      },
    );
  // The slab grows by 0.3 by 0.04 by 0.55 m of 2400 kilograms per cubic metre.
  assert.ok(Math.abs(weights[1]! - weights[0]! - 15.84) <= 1e-9);
});

test("binds a replacement mixer to a changed slab and reports the missing connection", () => {
  const mixer = AutoMovieArchetypeMixer.compose({
    leverTurn: 54, leverLift: 20, spoutReach: 0.19, outletHeight: 0.13,
    stream: { flow: 0.00009, speed: 1.1, falls: 0.3 },
  });
  const deck = AutoMovieArchetypeMixer.deck({
    mixer, depth: 0.56, thickness: 0.08, mixerInset: 0.07, hasStream: true,
  });
  readPart(deck, (part) => {
    part.stands("mouth", [0, 0.17, -0.02], [0, -1, 0]);
    for (const tap of [-54, 0, 54])
      part.shifts("mouth", { tap, lift: 20, pouring: 0.5 }, [0, 0, 0]);
    part.refuses({ tap: 54.01 }, { lift: 20.01 }, { pouring: 1.01 });
  });
  const { mount: _mount, ...ports } = mixer.ports!;
  refusePart(AutoMovieArchetypeMixer.deck({ mixer: { ...mixer, ports } }), /mount/);
  refusePart(AutoMovieArchetypeMixer.deck({ mixer: AutoMovieArchetypeMixer.compose(), hasStream: true }), /pouring/);
});
