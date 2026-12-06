import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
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
