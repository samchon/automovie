import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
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
  const pile: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "lower",
    uses: { lower: AutoMovieArchetypePart.use(part), upper: AutoMovieArchetypePart.use(part) },
    joins: { pile: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lower", "top"), AutoMovieArchetypePart.ref("upper", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("lower", "base") },
    sites: { lower: AutoMovieArchetypePart.ref("lower", face.site), upper: AutoMovieArchetypePart.ref("upper", face.site) },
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
