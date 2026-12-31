import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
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

  test("spans a custom heading end to end and refuses a fractional eyelet interval", () => {
    const cloth = {
      kind: "curtainPanel" as const,
      ...REFERENCE.curtainPanel,
      width: 1.2,
      spacings: 3,
    };
    const model = prepareArchetype(AutoMovieArchetypeWindowCovering.create(cloth));
    readPart(AutoMovieArchetypeWindowCovering.part(cloth), (part) => {
      for (const [index, x] of [0.6, 0.2, -0.2, -0.6].entries()) {
        const site = `eyelet${index}` as const;
        assertNear(model.site(site).x, x, site);
        assertNear(part.port(site).at[0], x, site);
      }
      assert.ok(!part.sites().includes("eyelet4"));
      assert.ok(!model.model.affordances.some(({ id }) => id === "eyelet4"));
    });
    const invalid = { ...cloth, spacings: 2.5 };
    const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeWindowCovering.create(invalid));
    assert.ok(
      !result.success && result.errors.some(
        (error) => error.segments.includes("spacings") || error.reason.includes("spacings"),
      ),
      JSON.stringify(result.success ? [] : result.errors),
    );
    refusePart(AutoMovieArchetypeWindowCovering.part(invalid), /spacings/i);
    assert.ok(result.value);
    assert.deepEqual(result.errors.map(({ segments, value }) => [segments.at(-1), value]), [["spacings", 2.5]]);
    const session = new AutoMovieCompiler();
    try {
      const part = buildPart(session, AutoMovieArchetypeWindowCovering.part(invalid));
      assert.deepEqual(part.told, [["spacings", 2.5]]);
      for (const names of [result.value.model.affordances.map(({ id }) => id), part.sites]) {
        assert.ok(names.every((id) => !id.startsWith("eyelet")));
        for (const name of ["heading", "lowerHem", "leftCorner", "rightCorner"])
          assert.ok(names.includes(name), name);
      }
    } finally {
      session.close();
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

  test("retains the rod and the blind controls after rejecting an invalid group", () => {
    const session = new AutoMovieCompiler();
    try {
      const rod = buildPart(session, AutoMovieArchetypeWindowCovering.part({ kind: "curtain", spacings: 0 }));
      assert.deepEqual(rod.told, [["spacings", 0]]);
      assert.ok(rod.sites.every((site) => !/Hook\d+$/.test(site)));
      for (const site of ["leftHemFoot", "rightHemFoot", "wand"]) assert.ok(rod.sites.includes(site), site);
      const blind = buildPart(session, AutoMovieArchetypeWindowCovering.part({ kind: "blinds", slatCount: 1.5 }));
      assert.deepEqual(blind.told, [["slatCount", 1.5]]);
      assert.ok(blind.parts.every((name) => !/slat\d+-slat/.test(name)));
      for (const site of ["bottomBar", "liftCord", "tiltWand"]) assert.ok(blind.sites.includes(site), site);
    } finally {
      session.close();
    }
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
