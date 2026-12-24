import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bodyGap } from "./bodyGap";
import { solidEdges } from "./solidEdges";

const transform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;
const base = { id: "solid", material: "steel", transform };

test("a body lacks its sound, or the size that its sound needs", (): void => {
  assert.deepEqual(bodyGap("cart", undefined, [1, 1, 1]), { missing: "material", subject: "cart" });
  assert.deepEqual(bodyGap("cart", "metal", undefined), { missing: "size", subject: "cart" });
  // A sheet without a thickness has no pitch, unless its substance states how stout it is.
  assert.deepEqual(bodyGap("sheet", "metal", [1, 1, 0]), { missing: "size", subject: "sheet" });
  assert.equal(bodyGap("sheet", { type: "substance", youngsModulus: 2e11, density: 7850, lossFactor: 0.001,
    contactSeconds: 0.0002, slenderness: 0.01 }, [1, 1, 0]), null);
  assert.equal(bodyGap("rug", "soft", undefined), null);
  assert.equal(bodyGap("yard", "stone", null), null);
});

test("every kind of solid gives its edges, longest first", (): void => {
  for (const [solid, edges] of [
    [{ ...base, kind: "sphere", radius: 0.5 }, [1, 1, 1]],
    [{ ...base, kind: "capsule", radius: 0.5, halfLength: 1 }, [3, 1, 1]],
    [{ ...base, kind: "cylinder", radius: 1, halfLength: 0.25 }, [2, 2, 0.5]],
    [{ ...base, kind: "box", halfExtents: { x: 0.5, y: 2, z: 1 } }, [4, 2, 1]],
    [{ ...base, kind: "hull", points: [{ x: 1, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: 0 }] }, [3, 2, 1]],
    [{ ...base, kind: "mesh", positions: Float64Array.of(0, 0, 0, 4, 0, 0, 0, 0, -2), indices: Uint32Array.of(0, 1, 2), closed: false }, [4, 2, 0]],
  ] as unknown as readonly (readonly [IAutoMovieRigSolid, readonly number[]])[])
    assert.deepEqual(solidEdges(solid), edges, solid.kind);
  assert.equal(solidEdges({ kind: "terrain", id: "yard", material: "stone" } as unknown as IAutoMovieRigSolid), null);
});
