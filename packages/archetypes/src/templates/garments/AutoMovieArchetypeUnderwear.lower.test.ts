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
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";

const lower: AutoMovieArchetypeUnderwear.IBlockDraft = {
  measures: {
    waist: 0.76, hips: 0.96, seat: 1, upperLeg: 0.55, chest: 1, neck: 0.38,
    shoulderToShoulder: 0.42, shoulderSlopeFront: 20, shoulderSlopeBack: 20, hpsToBust: 0.28, hpsToWaistFront: 0.42, hpsToWaistBack: 0.42,
    waistToArmpit: 0.2, waistToUnderbust: "block", waistToHips: 0.2, waistToSeat: 0.25,
    waistToUpperLeg: 0.3, crossSeam: 0.7, crossSeamFront: 0.35,
  },
  segments: 8,
  allowance: 0.006,
};

function draft(input: AutoMovieArchetypeUnderwear.IBlockDraft): IAutoMovieGarmentDeclaration {
  return AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "base", density: 0.2, spacing: 0.06,
    parts: [AutoMovieArchetypeUnderwear.block("boxerBriefs", input, { id: "shorts" })],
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

test("briefs join the two split edges from centre to leg and leave the narrow gusset free", () => {
  // The second set reproduces the measured lower body of the average wearer.
  for (const measures of [lower.measures, {
    ...lower.measures, waist: 0.7263, hips: 0.8351, seat: 0.9654, upperLeg: 0.5991,
    waistToHips: 0.1061, waistToSeat: 0.2121, waistToUpperLeg: 0.2821,
    crossSeam: 0.7194, crossSeamFront: 0.3599,
  }]) {
    const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id: "briefs", density: 0.2, spacing: 0.02,
      parts: [AutoMovieArchetypeUnderwear.block("briefs", { ...lower, allowance: 0, measures })],
    }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { topology, solution } = result.value;
    assert.ok(topology);
    const { flat, particles, panels, seams } = topology;
    const sewn = new Set(seams.flatMap(({ a, b }) => [...a, ...b]));
    const centres = new Set<number>();
    for (const side of ["left", "right"]) {
      const split = seams.find(({ id }) => id === side + ".split");
      assert.ok(split && split.a.length >= 2);
      assert.equal(split.a.length, split.b.length);
      centres.add(particles[split.a[0]!]!);
      let width = -1;
      for (const [i, a] of split.a.entries()) {
        const b: number = split.b[i]!;
        assert.equal(particles[a], particles[b]);
        assert.equal(panels[a], side === "left" ? "left.front" : "right.back");
        assert.equal(panels[b], side === "left" ? "left.back" : "right.front");
        const x = Math.abs(flat[a]!.x);
        assert.ok(x > width && Math.abs(x - Math.abs(flat[b]!.x)) < 1e-9, JSON.stringify([flat[a], flat[b]]));
        assert.ok(Math.abs(flat[a]!.y + flat[b]!.y + 2 * solution.middle!) < 1e-9);
        width = x;
      }
      assert.ok(Math.abs(flat[split.a[0]!]!.x) < 1e-9);
      const gusset = flat.findIndex(({ x, y }, i) => panels[i] === side + ".front" &&
        Math.abs(Math.abs(x) - solution.gussetHalf!) < 1e-9 && Math.abs(y + solution.narrow!) < 1e-9);
      assert.ok(gusset >= 0 && !sewn.has(gusset));
      assert.ok(solution.splitDepth! > solution.narrow!);
    }
    assert.equal(centres.size, 1);
  }
});

test("close briefs keep the gusset parallel to the split at both default and stated widths", () => {
  for (const gusset of [AutoMovieArchetypeUnderwear.CUTS.close.briefs.gusset, 0.08]) {
    const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id: "briefs", density: 0.2, spacing: 0.02,
      parts: [AutoMovieArchetypeUnderwear.block("briefs", {
        ...lower, allowance: 0, fit: "close", cut: { briefs: { gusset } },
      })],
    }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { solution, pattern, topology } = result.value;
    assert.ok(topology);
    const half = lower.measures.crossSeam * gusset * AutoMovieArchetypeUnderwear.CUTS.close.briefs.width / 2;
    for (const { id, edges } of pattern.panels) {
      const split = [...edges.find((edge) => edge.id === "split")!.points];
      const leg = [...edges.find((edge) => edge.id === "leg.crotch")!.points];
      if (split[0]!.x !== 0) {
        split.reverse();
        leg.reverse();
      }
      assert.ok(Math.abs(Math.abs(split.at(-1)!.x) - half) < 1e-9, id);
      assert.deepEqual(leg[0], split.at(-1));
      if (id.endsWith(".front")) {
        assert.ok(leg.every(({ x }) => Math.abs(Math.abs(x) - half) < 1e-9));
        assert.ok(Math.abs(leg.at(-1)!.y + solution.narrow!) < 1e-9);
      } else assert.ok(Math.abs(leg.at(-1)!.x) > half);
    }
    for (const seam of topology.seams)
      for (const [i, row] of seam.a.entries())
        assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
  }
});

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
  function cut(thighs: AutoMovieArchetypeUnderwear.IThighs): IAutoMovieGarmentCut {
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
    function cut(rings?: AutoMovieArchetypeUnderwear.IRings): ReturnType<typeof cutGarment> {
      return cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
        id: "set", density: 0.2,
        parts: [AutoMovieArchetypeUnderwear.block(kind, { ...lower, rings }, { id: "bottom" })],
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
