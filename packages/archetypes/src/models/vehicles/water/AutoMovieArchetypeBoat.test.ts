import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBoat as Boat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe as Canoe } from "./AutoMovieArchetypeCanoe";

test("a canoe selects its mass from the stated layup", (): void => {
  const fixture = openPartFixture({
    fiberglass: Canoe.part({ model: "prospector16", layup: "fiberglass" }),
    aramidLite: Canoe.part({ model: "prospector16", layup: "aramidLite" }),
  });
  try {
    assert.ok(fixture.weigh("aramidLite").mass < fixture.weigh("fiberglass").mass);
  } finally {
    fixture.close();
  }
});

for (const kind of ["canoe", "rowboat", "launch"] as const)
  test(`strakes meet the two ends without moving the seats or oars (${kind})`, (): void => {
    const part = Boat.part({ kind });
    assertPartDetail(part, {
      ports: kind === "rowboat" ? ["bow", "stern", "leftGrip"] : ["bow", "stern"],
      state: kind === "rowboat" ? { leftFeather: 45 } : {},
      label: `boat-${kind}`,
    });
    if (kind === "rowboat") {
      assertPartDetail(part, {
        ports: ["bow", "stern", "leftGrip"],
        state: { leftFeather: 90 },
        label: "boat-rowboat-90",
      });
    }
    readPart(part, (boat) => {
      const bow = boat.port("bow").at[2];
      const stern = boat.port("stern").at[2];
      assert.ok(bow - stern > 2, `${kind}: bow ahead of stern`);
    });
  });
