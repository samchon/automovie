import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PLAYGROUND_INPUTS } from "../../../executable/cases/internal/PLAYGROUND_INPUTS";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";

describe("AutoMovieArchetypeRoundabout", (): void => {
  for (const radius of [0.8, 1.5]) {
    const inputs = { ...PLAYGROUND_INPUTS.roundabout, radius };
    const part = AutoMovieArchetypeRoundabout.part(inputs);

    test(`spins the roundabout's own platform, its top at the roundabout's height (radius ${radius})`, (): void => {
      readPart(part, (roundabout) => {
        assert.ok(Math.abs(roundabout.weigh().mass - inputs.mass) <= 1e-6);
        assert.ok(Math.abs(roundabout.port("platform").at[1] - inputs.height) <= 1e-6);
        const startBar = roundabout.port("bar0").at;
        const turnedBar = roundabout.port("bar0", { disc: 90 }).at;
        assert.ok(Math.hypot(turnedBar[0] - startBar[0], turnedBar[2] - startBar[2]) > 0.5);
      });
    });

    test(`stands its four grab bars a quarter turn apart inside the rim, the first toward +Z (radius ${radius})`, (): void => {
      readPart(part, (roundabout) => {
        for (const k of [0, 1, 2, 3]) {
          const at = roundabout.port(`bar${k}`).at;
          const turn: number = (k * Math.PI) / 2;
          const out: number = Math.hypot(at[0], at[2]);
          assert.ok(out < radius, `bar${k} inside the rim`);
          assert.ok(
            Math.abs(at[0] - out * Math.sin(turn)) <= 1e-6 &&
              Math.abs(at[2] - out * Math.cos(turn)) <= 1e-6,
            `bar${k} heading`,
          );
        }
      });
    });

    test(`preserves dual detail invariance (radius ${radius})`, (): void => {
      assertPartDetail(part, {
        ports: ["platform", "bar0", "bar1"],
        state: { disc: 45 },
        label: `roundabout-${radius}`,
      });
    });
  }
});
