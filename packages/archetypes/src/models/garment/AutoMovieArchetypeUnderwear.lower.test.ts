import { AutoMovieCompilerModel } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentRim,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeUnderwear as Underwear } from "./AutoMovieArchetypeUnderwear";

const lower: Underwear.IBlockDraft = {
  measures: {
    waist: 0.76, hips: 0.96, seat: 1, upperLeg: 0.55, chest: 1, neck: 0.38,
    shoulderToShoulder: 0.42, shoulderSlopeFront: 20, shoulderSlopeBack: 20, hpsToBust: 0.28, hpsToWaistFront: 0.42, hpsToWaistBack: 0.42,
    waistToArmpit: 0.2, waistToUnderbust: "block", waistToHips: 0.2, waistToSeat: 0.25,
    waistToUpperLeg: 0.3, crossSeam: 0.7, crossSeamFront: 0.35,
  },
  segments: 8,
  allowance: 0.006,
};

function draft(input: Underwear.IBlockDraft): IAutoMovieGarmentDeclaration {
  return G.draft(undefined, {
    id: "base", density: 0.2, spacing: 0.06,
    parts: [Underwear.block("boxerBriefs", input, { id: "shorts" })],
  });
}

/** Measure the cut edges of the three panels that meet at one hem. */
function checkHem(cut: IAutoMovieGarmentCut, side: "left" | "right", girth: number): void {
  const name: string = `shorts.${side}.leg`;
  const edges: IAutoMovieGarmentEdge[] = cut.pattern.panels.flatMap(({ edges }: IAutoMovieGarmentPanel): IAutoMovieGarmentEdge[] =>
    edges.filter(({ opening }: IAutoMovieGarmentEdge): boolean => opening === name));
  assert.equal(edges.length, 3);
  let length: number = 0;
  for (const { points } of edges)
    for (let i: number = 1; i < points.length; ++i)
      length += AutoMovieGeometryMath.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  // The block's knit reaches the stated thigh at 40% extension.
  assert.ok(nclose(length * 1.4, girth, 1e-9), JSON.stringify({ side, length, girth }));
}

test("keeps a common waist while either thigh changes its own sewn opening", (): void => {
  for (const [left, right] of [[0.54, 0.56], [0.56, 0.54], [0.54, 0.54]] as const) {
    const result: ReturnType<typeof cutGarment> = cutGarment(draft({
      ...lower, measures: { ...lower.measures, thighs: { left, right } },
    }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { topology }: IAutoMovieGarmentCut = result.value;
    assert.ok(topology);
    assert.deepEqual(topology.rims.map(({ names }: IAutoMovieGarmentRim): string => names[0]!).sort(), [
      "shorts.left.leg", "shorts.right.leg", "shorts.waist",
    ]);
    for (const seam of topology.seams)
      for (const [i, row] of seam.a.entries())
        assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
    checkHem(result.value, "left", left);
    checkHem(result.value, "right", right);
  }
});

test.each(["left", "right"] as const)("cuts a 420 mm %s thigh without altering the opposite leg or the waist", (side: "left" | "right"): void => {
  const other: "left" | "right" = side === "left" ? "right" : "left";
  function cut(thighs: Underwear.IThighs): IAutoMovieGarmentCut {
    const result: ReturnType<typeof cutGarment> = cutGarment(draft({
      ...lower, measures: { ...lower.measures, thighs },
    }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(
      result.errors.map(({ reason }: IAutoMovieCompilerFinding): string => reason),
    ));
    return result.value;
  }
  const even: IAutoMovieGarmentCut = cut({ left: 0.54, right: 0.54 });
  const changed: IAutoMovieGarmentCut = cut({ left: 0.54, right: 0.54, [side]: 0.42 });
  checkHem(changed, side, 0.42);
  checkHem(changed, other, 0.54);
  for (const panel of changed.pattern.panels) {
    const before: IAutoMovieGarmentPanel = even.pattern.panels.find(({ id }: IAutoMovieGarmentPanel): boolean => id === panel.id)!;
    if (panel.id !== `shorts.${side}.side`) assert.deepEqual(panel, before);
    else {
      function waist(p: IAutoMovieGarmentPanel): IAutoMovieGarmentEdge["points"] {
        return p.edges.find(({ opening }: IAutoMovieGarmentEdge): boolean => opening === "shorts.waist")!.points;
      }
      assert.deepEqual(waist(panel), waist(before));
    }
  }
});

test("reads a different section of the dressing for each thigh", (): void => {
  const compiler: AutoMovieCompilerModel = new AutoMovieCompilerModel();
  try {
    // Rectangular sections of depth 160 mm and widths 110 and 120 mm.
    type Pair = readonly [number, number];
    const corners: readonly Pair[] = ([[0.015, 0.125], [-0.135, -0.015]] as const).flatMap(
      ([a, b]: Pair): readonly Pair[] => [[a, -0.08], [a, 0.08], [b, 0.08], [b, -0.08]],
    );
    const positions: number[] = [0.4, 0.75].flatMap((y: number): number[] =>
      corners.flatMap(([x, z]: Pair): number[] => [x, y, z]));
    const indices: number[] = corners.flatMap((_: Pair, i: number): number[] => {
      const j: number = i % 4 === 3 ? i - 3 : i + 1;
      return [i, j, j + 8, i, j + 8, i + 8];
    });
    const added: ReturnType<AutoMovieCompilerModel["add"]> = compiler.add({
      type: "dressing", id: "pair", layers: [], wearer: {
        type: "surface", positions, indices, joints: {},
        sections: { a: { x: 0.07, y: 0.6, z: 0 }, b: { x: -0.075, y: 0.6, z: 0 } },
      },
    });
    assert.ok(added.success);
    const dressing: IAutoMovieCompilerSelection<"dressing"> = { target: "dressing", id: "pair" };
    const result: ReturnType<typeof cutGarment> = compiler.product(draft({
      ...lower, measures: { ...lower.measures, thighs: { left: "a", right: "b" } },
    }), { type: "cut", dressing });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    checkHem(result.value, "left", 0.54);
    checkHem(result.value, "right", 0.56);
  } finally {
    compiler.close();
  }
});

test("names both leg supports independently of the trunk and of the block prefix", (): void => {
  for (const kind of ["boxerBriefs", "briefs"] as const) {
    function cut(rings?: Underwear.IRings): ReturnType<typeof cutGarment> {
      return cutGarment(G.draft(undefined, {
        id: "set", density: 0.2,
        parts: [Underwear.block(kind, { ...lower, rings }, { id: "bottom" })],
      }));
    }
    const trunk: ReturnType<typeof cutGarment> = cut({ trunk: "body" });
    const pair: ReturnType<typeof cutGarment> = cut({ trunk: "body", leftLeg: "a", rightLeg: "b" });
    assert.ok(trunk.success && pair.success);
    assert.deepEqual(pair.value.topology, trunk.value.topology);
    for (const panel of pair.value.pattern.panels) {
      assert.equal(trunk.value.placements[panel.id]!.around, undefined);
      assert.equal(pair.value.placements[panel.id]!.around, panel.id.startsWith("bottom.left.") ? "a" : "b");
    }
  }
});
