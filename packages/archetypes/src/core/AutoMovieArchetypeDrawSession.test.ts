import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "./AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "./IAutoMovieArchetypeBand";

type Dimension = "width" | "depth" | "height";

/** A width of 1 to 3 m and a depth of 0.25 to 0.75 m, whose unseeded draws are their exact midpoints. */
const BANDS: Readonly<Record<"width" | "depth", IAutoMovieArchetypeBand>> = {
  width: AutoMovieArchetypeBand.metres(1, 3, "hand"),
  depth: AutoMovieArchetypeBand.metres(0.25, 0.75, "hand"),
};

function session(fixed?: Partial<Record<Dimension, number>>): AutoMovieArchetypeDrawSession<Dimension> {
  return new AutoMovieArchetypeDrawSession<Dimension>("crate", { width: "m", depth: "m", height: "m" }, undefined, fixed);
}

test("infers a number for each dimension a complete band map declares", (): void => {
  const drawn: { width: number; depth: number } = session().dimensions(BANDS);
  assert.deepEqual(drawn, { width: 2, depth: 0.5 });
});

test("keeps the complete map's v0.5.0 result for a call naming its dimensions", (): void => {
  const drawn: Record<"width" | "depth", number> = session({ width: 2.5 }).dimensions<"width" | "depth">(BANDS);
  assert.deepEqual(drawn, { width: 2.5, depth: 0.5 });
});

test("keeps the partial map's v0.5.0 result for a call naming its dimensions", (): void => {
  const partial: Readonly<Partial<Record<"width" | "depth", IAutoMovieArchetypeBand>>> = { depth: BANDS.depth };
  const drawn: Partial<Record<"width" | "depth", number>> = session().dimensions<"width" | "depth">(partial);
  assert.deepEqual(drawn, { depth: 0.5 });
});

test("moves a derived dimension's provenance off its band or figure, keeping the catalogue choice and every other source", (): void => {
  const draw = new AutoMovieArchetypeDrawSession<Dimension | "mass">("crate", { width: "m", depth: "m", height: "m", mass: "kg" }, undefined);
  draw.dimensions(BANDS);
  assert.equal(draw.model<"tall" | "low", { height: number }>("size", "tall", { tall: { height: 2 }, low: { height: 1 } }).name, "tall");
  const before = draw.provenance;
  assert.deepEqual(before.bands, BANDS);
  assert.deepEqual(before.figures, { height: "size" });
  assert.notEqual(before.bands.depth, BANDS.depth);
  before.bands.depth!.minimum = -1;
  assert.ok(Object.is(draw.provenance.bands.depth!.minimum, 0.25));
  assert.ok(Object.is(BANDS.depth.minimum, 0.25));

  assert.equal(draw.derive("width", 1.75), 1.75);
  assert.equal(draw.derive("height", 1.2), 1.2);
  // A derived kilogram figure with no earlier source records its own unit.
  assert.equal(draw.derive("mass", 40), 40);

  assert.deepEqual(draw.values, { width: 1.75, depth: 0.5, height: 1.2, mass: 40 });
  const after = draw.provenance;
  assert.deepEqual(after.bands, { depth: BANDS.depth });
  assert.deepEqual(after.figures, {});
  assert.deepEqual(after.models, { size: "tall" });
  assert.equal(after.units.width, "m");
  assert.equal(after.units.height, "m");
  assert.equal(after.units.mass, "kg");
  // The snapshot read before deriving is the caller's own copy.
  assert.deepEqual(before.figures, { height: "size" });
});
