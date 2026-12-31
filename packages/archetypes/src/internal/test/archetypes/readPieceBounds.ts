import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";

import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Read the extent of the selected pieces in a registered model's rest pose. */
export function readPieceBounds(
  compiler: AutoMovieCompiler,
  id: string,
): (parts: readonly { readonly id: string }[]) => IAutoMovieModelProducts.IExtent {
  const reader = requireArchetypeFixture(compiler.model.prepare(
    { target: "part-model", id }, { tables: ["extent"], sites: [] },
  ));
  return (pieces) => {
    const parts = pieces.map((piece) => piece.id);
    assert.ok(parts.length > 0, id);
    const along = (axis: "x" | "y" | "z") => requireArchetypeFixture(reader.read({
      type: "extent", parts, state: {}, along: { x: 0, y: 0, z: 0, [axis]: 1 },
    }));
    const x = along("x");
    const y = along("y");
    const z = along("z");
    return {
      min: { x: x.min, y: y.min, z: z.min },
      max: { x: x.max, y: y.max, z: z.max },
    };
  };
}
