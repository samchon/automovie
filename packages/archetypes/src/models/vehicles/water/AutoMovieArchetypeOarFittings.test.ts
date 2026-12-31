import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

const hull = { length: 4, beam: 1.2, depth: 0.5, draft: 0.15, mass: 60 };

test("removing the oars removes their fit constraints without moving the thwarts", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const shape of [
      { kind: "rowboat", ...hull },
      { kind: "launch", length: 6, beam: 1.8, depth: 0.7, draft: 0.25, mass: 640, thwarts: 3 },
    ] as const) {
      const short = { oarLength: 0.2, oarInboard: 1.1, bladeLength: 0.5, bladeWidth: 0.12 };
      for (const entry of ["create", "part"] as const) {
        const compile = (oars: "none" | "fitted", sizes: Partial<typeof short>) => {
          const params = { ...shape, oars, ...sizes };
          return compiler.model.compile(entry === "create"
            ? AutoMovieArchetypeBoat.create(params, 7) : AutoMovieArchetypePart.model("hull", AutoMovieArchetypePart.use(AutoMovieArchetypeBoat.part(params))));
        };
        const reference = requireArchetypeFixture(compile("none", {}));
        const bare = requireArchetypeFixture(compile("none", short));
        assert.deepEqual(bare.model.properties, reference.model.properties);
        assertNear(bare.model.properties!.mass, shape.mass, entry);
        assert.deepEqual(bare.model.affordances, reference.model.affordances);
        assert.ok(bare.model.affordances.some(({ id }) => id === "thwart0"));
        assert.ok(bare.model.affordances.every(({ id }) => !/Oar|Tip|Grip|Feather/.test(id)));
        const fitted = compile("fitted", short);
        assert.ok(!fitted.success);
        assert.ok(fitted.errors.some(({ reason }) => reason.includes("blade stands outboard")),
          JSON.stringify(fitted.errors));
        if (shape.kind === "launch")
          assert.ok(fitted.errors.some(({ reason }) => reason.includes("neither handle")));
      }
    }
  } finally {
    compiler.close();
  }
});

test("literal and named oar rises select the same mirror and independent travel", () => {
  const lock = { dimension: "rise" } as const;
  const grip = { dimension: "step" } as const;
  for (const [rise, step] of [[0, 0], [0, 0.046], [0.015, 0.046], [0.015, 0]] as const) {
    const rowboat = { kind: "rowboat", ...hull, oarLength: 2.6, oarInboard: 0.6 } as const;
    const fixture = openPartFixture({
      row: AutoMovieArchetypeBoat.part({ ...rowboat, lockStep: rise }),
      namedRow: AutoMovieArchetypePart.use(AutoMovieArchetypeBoat.part({ ...rowboat, lockStep: lock }), {
        draw: { family: "row", units: { rise: "m" }, fixed: { rise } },
      }),
      race: AutoMovieArchetypeDoubleScull.part({ workStep: rise, handleStep: step }),
      namedRace: AutoMovieArchetypePart.use(AutoMovieArchetypeDoubleScull.part({ workStep: lock, handleStep: grip }), {
        draw: { family: "race", units: { rise: "m", step: "m" }, fixed: { rise, step } },
      }),
    });
    try {
      const mirrors = (id: string) => requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "statedRig" },
      ))?.symmetries ?? [];
      for (const [direct, named, left, right, control, level] of [
        ["row", "namedRow", "leftTip", "rightTip", "leftOarlock", rise === 0],
        ["race", "namedRace", "bowLeftTip", "bowRightTip", "bowLeftSweep", rise === 0 && step === 0],
      ] as const) {
        const paired = mirrors(direct).filter(({ parts }) =>
          parts.some(({ from, to }) => from.endsWith(left) && to.endsWith(right)));
        assert.equal(paired.length, level ? 1 : 0);
        assert.deepEqual(mirrors(named), mirrors(direct));
        for (const angle of [-30, 0, 30]) {
          const state = { [control]: angle };
          const moved = fixture.port(named, left, state);
          assertTriple(moved.at, fixture.port(direct, left, state).at, left);
          assertTriple(moved.out, fixture.port(direct, left, state).out, left);
          assert.deepEqual(fixture.port(named, right, state), fixture.port(named, right));
          if (angle !== 0) assert.notDeepEqual(moved.at, fixture.port(named, left).at);
        }
      }
    } finally {
      fixture.close();
    }
  }
});
