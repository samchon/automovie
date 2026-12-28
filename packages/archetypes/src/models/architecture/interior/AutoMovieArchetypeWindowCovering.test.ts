import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

const REFERENCE = AutoMovieArchetypeWindowCovering.REFERENCE;

describe("AutoMovieArchetypeWindowCovering", (): void => {
  test("lays each cloth's heading on the hooks of the closed rod", (): void => {
    const fixture = openPartFixture({
      rod: AutoMovieArchetypeWindowCovering.part({
        kind: "curtain",
        ...REFERENCE.curtain,
      }),
      cloth: AutoMovieArchetypeWindowCovering.part({
        kind: "curtainPanel",
        ...REFERENCE.curtainPanel,
      }),
    });
    try {
      for (const side of ["left", "right"] as const) {
        const first = fixture.port("rod", `${side}Hook0`).at;
        const last = fixture.port("rod", `${side}Hook10`).at;
        const root = [
          0.5 * (first[0] + last[0]),
          0.5 * (first[1] + last[1]),
          0.5 * (first[2] + last[2]),
        ] as const;
        const near = (held: string, hook: string): void => {
          const p = fixture.port("cloth", held).at;
          const q = fixture.port("rod", hook).at;
          const apart = Math.hypot(
            root[0] + p[0] - q[0],
            root[1] + p[1] - q[1],
            root[2] + p[2] - q[2],
          );
          assert.ok(apart < 1e-6, `${hook} is ${apart} m from ${held}`);
        };
        // The eyelets count from the heading's +X end.
        for (let index = 0; index <= 10; ++index)
          near(
            `eyelet${index}`,
            `${side}Hook${side === "left" ? 10 - index : index}`,
          );
        near(side === "left" ? "rightCorner" : "leftCorner", `${side}HemFoot`);
      }
    } finally {
      fixture.close();
    }
  });

  test("builds venetian blinds from their own layout with dual detail", (): void => {
    const part = AutoMovieArchetypeWindowCovering.part({
      kind: "blinds",
      ...REFERENCE.blinds,
    });
    readPart(part, (blinds) => {
      assert.ok(blinds.weigh().mass > 0);
      assert.ok(blinds.sites().includes("tiltWand"));
      assert.ok(blinds.sites().includes("liftCord"));
    });
    assertPartDetail(part, {
      ports: ["tiltWand", "liftCord"],
      label: "windowCovering-blinds",
    });
  });

  test("refuses a blind with non-positive head width", (): void => {
    refusePart(
      AutoMovieArchetypeWindowCovering.part({
        kind: "blinds",
        ...REFERENCE.blinds,
        width: 0,
      }),
      /positive/i,
    );
  });
});
