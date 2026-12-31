import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeShavingRazor } from "./AutoMovieArchetypeShavingRazor";

// The blades stand 0.3 mm over the head of 22.4 mm.
test.each([
  ["edwinJagger", 0.087, 0.129],
  ["gilletteMach3", 0.035, 5.4 * 0.0254],
] as const)("lays the maker's razor %s at its length and mass", (model, kg, length) =>
  assertObjectPart(AutoMovieArchetypeShavingRazor.part({ model }), { kg, size: [0.04, 0.0227, length] }),
);

test("tilts the cartridge about its lower edge and leaves the hand", () =>
  readObjects({ razor: AutoMovieArchetypeShavingRazor.part({ length: 0.14, pivot: 30 }) }, ({ site }) => {
    const root: number = 0.125;
    for (const pivot of [0, 30]) {
      const turn: number = (pivot * Math.PI) / 180;
      const face = site("razor", "face", { pivot });
      assertTriple(
        face.at,
        [
          0,
          0.0227 * Math.cos(turn) - 0.0075 * Math.sin(turn),
          root + 0.0227 * Math.sin(turn) + 0.0075 * Math.cos(turn),
        ],
        `face at ${pivot}`,
      );
      assertTriple(face.out, [0, Math.cos(turn), Math.sin(turn)], "the way it shaves");
      assertTriple(site("razor", "grip", { pivot }).at, [0, 0.007, root / 2], "grip");
    }
  }));
