import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { assertTriple } from "../archetypes/assertTriple";
import { readObjects } from "../parts/readObjects";

/**
 * Check that a second thing of the same kind stands on the port `top` of the first one and
 * keeps its own places there.
 *
 * @param part The thing.
 * @param height From its underside to its upper face, metres.
 * @param face The site on its upper face, that far under the upper face.
 */
export function assertStacks(
  part: IAutoMoviePartAssembly,
  height: number,
  face: { readonly site: string; readonly under?: number } = { site: "top" },
): void {
  const pile: IAutoMoviePartAssembly = A.assemble({
    base: "lower",
    uses: { lower: A.use(part), upper: A.use(part) },
    joins: { pile: A.fixed(A.ref("lower", "top"), A.ref("upper", "base")) },
    ports: { base: A.ref("lower", "base") },
    sites: { lower: A.ref("lower", face.site), upper: A.ref("upper", face.site) },
  });
  readObjects({ one: part, pile }, ({ extent, site, weigh }) => {
    const { under = 0 } = face;
    assertTriple(site("pile", "lower").at, [0, height - under, 0], "lower face");
    assertTriple(site("pile", "upper").at, [0, 2 * height - under, 0], "upper face");
    const [one, two] = [extent("one"), extent("pile")];
    const more: number = two.max.y - two.min.y - (one.max.y - one.min.y);
    assert.ok(Math.abs(more - height) <= 1e-6, `the pile is ${more} m higher`);
    assert.ok(Math.abs(weigh("pile").mass - 2 * weigh("one").mass) <= 1e-9, "mass of both");
  });
}
