import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

/**
 * Apple's MacBook Air M4 (support.apple.com 122209 and 122210): the 13-inch
 * 30.41 by 21.5 cm and 1.24 kg, the 15-inch 34.04 by 23.76 cm and 1.51 kg.
 */
const MODELS = [
  ["air13", 0.3041, 0.215, 1.24],
  ["air15", 0.3404, 0.2376, 1.51],
] satisfies [AutoMovieArchetypeLaptop.Model, number, number, number][];

const COMMON = {
  lidThickness: KEYBOARD_INPUTS.laptop.lidThickness,
  lidMass: KEYBOARD_INPUTS.laptop.lidMass,
  opening: KEYBOARD_INPUTS.laptop.opening,
  margin: KEYBOARD_INPUTS.laptop.margin,
} as const;

describe("AutoMovieArchetypeLaptop", (): void => {
  test("builds each Air's deck at Apple's footprint and weight", (): void => {
    for (const [model, width, depth, mass] of MODELS) {
      readObjects(
        { laptop: AutoMovieArchetypeLaptop.part({ model, kg: mass, ...COMMON }) },
        ({ extent, weigh }) => {
          const bounds = extent("laptop");
          assert.ok(Math.abs(bounds.max.x - bounds.min.x - width) <= 1e-9, `${model} width`);
          assert.ok(Math.abs(bounds.max.z - bounds.min.z - depth) <= 1e-9, `${model} depth`);
          assert.ok(Math.abs(weigh("laptop").mass - mass) <= 1e-9, `${model} mass`);
        },
      );
    }
  });

  test("leans the screen back from the deck's rear edge at its hinge's stop, centred half a deck depth up the lid", (): void => {
    const build = { display: { width: 0.8, height: 0.75 } };
    const travel = COMMON.opening;
    readObjects(
      { laptop: AutoMovieArchetypeLaptop.part({ ...COMMON, model: "air15", build }) },
      ({ compiler, extent, site }) => {
        const bounds = extent("laptop");
        const deckTop = bounds.max.y - COMMON.lidThickness;
        const pivot: IAutoMovieVector3 = { x: 0, y: deckTop, z: bounds.min.z };
        const screen = site("laptop", "face", { hinge: travel });
        const normal: IAutoMovieVector3 = { x: screen.out[0], y: screen.out[1], z: screen.out[2] };
        assert.ok(
          Math.abs((AutoMovieGeometryMath.acos(normal.y) * 180) / Math.PI - (180 - travel)) <= 1e-9,
          "the lid stands open by the hinge's whole travel",
        );
        assert.ok(normal.z > 0, "the screen faces the typist at +Z");
        const pos: IAutoMovieVector3 = { x: screen.at[0], y: screen.at[1], z: screen.at[2] };
        const up = AutoMovieGeometryVector3.subtract(pos, pivot);
        assert.ok(
          Math.abs(AutoMovieGeometryVector3.dot(up, normal)) <= 1e-12,
          "the screen's centre on the lid's face plane through the hinge",
        );
        assert.ok(
          Math.abs(AutoMovieGeometryVector3.length(up) - 0.2376 / 2) <= 1e-9,
          "half a deck depth up the lid",
        );
        const face = requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id: "laptop" },
            { type: "affordances" },
          ),
        ).find((entry) => entry.id === "face")!;
        assert.ok(face.surface?.type === "patch", "display patch");
        const faceXs = face.surface.outline.map((p) => p.x);
        const faceZs = face.surface.outline.map((p) => p.z);
        assert.ok(
          Math.abs(Math.max(...faceZs) - Math.min(...faceZs) - 0.75 * 0.2376) <= 1e-9,
          "the display's share of a lid as tall as the deck is deep",
        );
        assert.ok(
          Math.abs(Math.max(...faceXs) - Math.min(...faceXs) - 0.8 * 0.3404) <= 1e-9,
          "the display's share of the deck's width",
        );
      },
    );
  });

  test("rests with the lid on the deck and opens without moving the deck's keys, the hinge on the deck's rear top edge", (): void => {
    readObjects(
      { laptop: AutoMovieArchetypeLaptop.part({ ...COMMON, model: "air13" }) },
      ({ compiler, extent, site }) => {
        const bounds = extent("laptop");
        assert.ok(Math.abs(bounds.max.y - bounds.min.y - 0.0113) <= 1e-9, "1.13 cm high when shut");
        const open = { hinge: COMMON.opening };
        const affordances = requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id: "laptop" },
            { type: "affordances" },
          ),
        );
        const keys = affordances.find((entry) => entry.id === "keys")!;
        assert.ok(keys.surface?.type === "patch", "keys patch");
        const keysXs = keys.surface.outline.map((p) => p.x);
        const keysWidth = Math.max(...keysXs) - Math.min(...keysXs);
        for (const key of affordances.filter(({ id }) => id.length === 1)) {
          assert.ok(key.surface?.type === "patch", key.id);
          const keyXs = key.surface.outline.map((p) => p.x);
          const keyWidth = Math.max(...keyXs) - Math.min(...keyXs);
          assert.ok(
            Math.abs(key.frame.translation.x) + keyWidth / 2 <= keysWidth / 2 + 1e-9,
            key.id,
          );
        }
        for (const id of ["keys", "homeRow", "a", " "] as const) {
          assert.deepEqual(site("laptop", id, open), site("laptop", id), id);
        }
        assert.ok(site("laptop", "face", open).at[1] > site("laptop", "face").at[1], "screen rises");
      },
    );
  });

  test("adds the trackpad and palm rest only when the palm rest is stated", (): void => {
    const palmRest = { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 } as const;
    readObjects(
      {
        plain: AutoMovieArchetypeLaptop.part({ ...COMMON, model: "air13" }),
        rested: AutoMovieArchetypeLaptop.part({ ...COMMON, model: "air13", palmRest }),
      },
      ({ site, sites }) => {
        assert.equal(sites("plain").includes("trackpad"), false);
        assert.equal(sites("plain").includes("palmRestSteady"), false);
        assert.ok(site("rested", "trackpad").at[2] > site("plain", "homeRow").at[2]);
        assert.ok(site("rested", "palmRestSteady").at[2] > site("plain", "homeRow").at[2]);
        for (const id of ["keys", "homeRow", "a", " "] as const) {
          assert.ok(
            Math.abs(site("plain", id).at[2] - site("rested", id).at[2] - palmRest.depth) <= 1e-9,
            `${id} stands behind the palm rest`,
          );
        }
      },
    );
    assertPartDualDetail({ air13: AutoMovieArchetypeLaptop.part({ model: "air13" }) });
  });
});
