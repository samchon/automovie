import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("AutoMovieArchetypeDoubleScull vehicle", (): void => {
  test("has two sculling stations, each with a slide, two oars and its places", (): void => {
    const ids: ReadonlySet<string> = new Set(
      requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeDoubleScull.create({ }, 1)),
      ).model.affordances.map(({ id }) => id),
    );
    for (const station of ["bow", "stroke"])
      for (const place of [
        "Slide", "Seat", "LeftFoot", "RightFoot",
        ...["Left", "Right"].flatMap((side) =>
          ["Sweep", "Dip", "Feather", "Grip", "Tip"].map((part) => `${side}${part}`),
        ),
      ])
        assert.ok(ids.has(`${station}${place}`), `${station}${place}`);
  });

  test("catches shaft-to-shell and handle-crossing collisions that occur only away from rest", (): void => {
    // Identical rest geometry, but raising the blade 22 degrees drives the inboard shaft into the gunwale.
    requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeDoubleScull.create({ oarRaise: 15 }, 1)),
    );
    const gunwale = compiler.model.compile(
      AutoMovieArchetypeDoubleScull.create({ oarRaise: 22 }, 1),
    );
    assert.equal(gunwale.success, false);
    assert.ok(
      gunwale.errors.some(
        ({ reason }) =>
          reason.includes("into shell") && reason.includes("Dip at 22"),
      ),
      gunwale.errors.map(({ reason }) => reason).join("; "),
    );

    // Identical rest geometry, but a narrow sweep keeps handles overlapping when blades dip +15 deg.
    requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeDoubleScull.create({ oarSweep: 60 }, 1),
      ),
    );
    const crossed = compiler.model.compile(
      AutoMovieArchetypeDoubleScull.create({ oarSweep: 10 }, 1),
    );
    assert.equal(crossed.success, false);
    assert.ok(
      crossed.errors.some(
        ({ reason }) =>
          reason.includes("Left-") &&
          reason.includes("Right-") &&
          reason.includes("Dip at"),
      ),
      crossed.errors.map(({ reason }) => reason).join("; "),
    );
  });
});
