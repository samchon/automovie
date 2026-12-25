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
          ["Sweep", "Dip", "Feather", "Handle", "BladeTip"].map((part) => `${side}${part}`),
        ),
      ])
        assert.ok(ids.has(`${station}${place}`), `${station}${place}`);
  });
});
