import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeTrapBar } from "./AutoMovieArchetypeTrapBar";

const bar = GYM_INPUTS.trapBar;
const barePart = {
  between: bar.between,
  collar: bar.collar,
  loadable: bar.loadable,
  sleeve: bar.sleeve,
  width: bar.width,
  flat: bar.flat,
  tube: bar.tube,
  spacing: bar.spacing,
  handleDiameter: bar.handleDiameter,
  raise: bar.raise,
  massKg: bar.mass,
} as const satisfies AutoMovieArchetypeTrapBar.IPartParams;

describe("AutoMovieArchetypeTrapBar", (): void => {
  test("spans its frame, sleeves, low and raised handles, and weighs installed plates", (): void => {
    const disc = AutoMovieArchetypeSleeve.plate({
      outerDiameter: 0.45,
      boreDiameter: 0.05,
      thickness: 0.12,
      kg: 60,
    });
    const parts = {
      bare: AutoMovieArchetypeTrapBar.part(barePart),
      loaded: AutoMovieArchetypeTrapBar.part({
        ...barePart,
        leftPlates: [{ key: "load", part: disc }],
        rightPlates: [{ key: "load", part: disc }],
      }),
      flat: AutoMovieArchetypeTrapBar.part({ ...barePart, raise: false }),
    };
    const fixture = openPartFixture(parts);
    try {
      const bareExtent = fixture.extent("bare");
      assertNear(
        bareExtent.max.x - bareExtent.min.x,
        bar.between + 2 * (bar.collar + bar.loadable),
        "length",
      );
      assertNear(bareExtent.max.z - bareExtent.min.z, bar.width + bar.tube, "width over tubes");
      assertNear(fixture.weigh("bare").mass, bar.mass, "bare mass");
      assertNear(fixture.weigh("loaded").mass, bar.mass + 120, "loaded mass");

      for (const [low, high, side] of [
        ["leftGrip", "leftHighGrip", 1],
        ["rightGrip", "rightHighGrip", -1],
      ] as const) {
        assertNear(fixture.port("bare", low).at[0], (side * bar.spacing) / 2, low);
        assertNear(fixture.port("bare", high).at[1] - fixture.port("bare", low).at[1], bar.raise, high);
      }
      for (const id of ["leftGrip", "rightGrip", "leftHighGrip", "rightHighGrip"] as const) {
        assertNear(fixture.port("bare", id).at[2], 0, `${id} middle`);
      }

      assert.ok(fixture.sites("flat").every((id) => !id.endsWith("HighGrip")));
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
