import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypePullUpBar } from "./AutoMovieArchetypePullUpBar";

const low = {
  kind: "gym", height: 1.4, length: 0.9, diameter: 0.04, upright: 0.045, massKg: 22, plate: 0.3, plateThickness: 0.006,
} as const;

describe("AutoMovieArchetypePullUpBar", (): void => {
  test("holds gym and horizontal bars level on floor plates and sags under barSag", (): void => {
    const parts = {
      low: AutoMovieArchetypePullUpBar.part(low),
      sag: AutoMovieArchetypePullUpBar.part({ ...low, sag: 0.02 }),
      horizontal: AutoMovieArchetypePullUpBar.part({
        kind: "horizontalBar",
        top: 2.8,
        diameter: 0.028,
        length: 2.4,
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      assertNear(fixture.extent("low").min.y, 0, "low floor");
      assertNear(fixture.port("low", "bar").at[1], low.height, "low bar height");
      assertNear(fixture.weigh("low").mass, low.massKg, "low mass");
      assertNear(
        fixture.port("sag", "bar", { barSag: 0.015 }).at[1],
        low.height - 0.015,
        "bar sags down",
      );
      assertNear(fixture.port("horizontal", "bar").at[1], 2.8 - 0.014, "horizontal axis under top");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ low: parts.low, horizontal: parts.horizontal });
  });
});
