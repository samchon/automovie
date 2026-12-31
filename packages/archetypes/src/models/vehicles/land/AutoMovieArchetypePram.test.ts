import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePram } from "./AutoMovieArchetypePram";

describe("AutoMovieArchetypePram", (): void => {
  test("its wheels turn freely, except those a brake can hold", (): void => {
    readPart(AutoMovieArchetypePram.part(), (pram) => {
      for (const wheel of ["frontLeftSpin", "frontRightSpin", "backLeftSpin", "backRightSpin"])
        pram.port("base", { [wheel]: 90 });
    });
    readPart(
      AutoMovieArchetypePram.part({ brake: { travel: 25, pedalLength: 0.08, pedalWidth: 0.07 } }),
      (pram) => {
        // With the brake engaged, the rear wheels lock while the front wheels turn freely.
        pram.locks({ brake: 25 }, { brake: 25, backLeftSpin: 15 });
        pram.locks({ brake: 25 }, { brake: 25, backRightSpin: 15 });
        pram.port("base", { brake: 25, frontLeftSpin: 90, frontRightSpin: 90 });
      },
    );
  });

  test("honors explicit tyreDepth, wheelRim, castorTrail and build", (): void => {
    const part = AutoMovieArchetypePram.part({
      tyreDepth: 0.022,
      wheelRim: 0.014,
      castorTrail: 0.035,
      brake: { travel: 25, pedalLength: 0.08, pedalWidth: 0.07 },
      build: { hold: 0.5, pedal: 0.012, beside: 0.018, hub: 0.009, head: 2.5 },
    });
    readPart(part, (pram) => {
      assert.ok(pram.weigh().mass > 0);
      assert.ok(pram.sites().includes("brakePedal"));
    });
    assertPartDetail(part, { ports: ["grip", "brakePedal"], label: "pram-custom" });
  });
});
