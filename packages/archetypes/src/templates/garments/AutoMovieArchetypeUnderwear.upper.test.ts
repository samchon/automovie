import { AutoMovieCompilerModel } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerSelection,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";

const top: AutoMovieArchetypeUnderwear.IBlockDraft = {
  measures: {
    waist: 0.76, hips: 0.96, seat: 1, upperLeg: 0.55, chest: 1, neck: 0.38,
    shoulderToShoulder: 0.32, shoulderSlopeFront: 20, shoulderSlopeBack: 20, hpsToBust: 0.28, hpsToWaistFront: 0.42, hpsToWaistBack: 0.42,
    waistToArmpit: 0.2, waistToUnderbust: 0.08, waistToHips: 0.2, waistToSeat: 0.25,
    waistToUpperLeg: 0.3, crossSeam: 0.7, crossSeamFront: 0.35,
  },
  segments: 8,
  allowance: 0,
};

function shell(params: AutoMovieArchetypeUnderwear.IBlockDraft): IAutoMovieGarmentDeclaration {
  return AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "top", density: 0.2, parts: [AutoMovieArchetypeUnderwear.block("bra", params, { id: "shell" })],
  });
}

test("follows each measured bust arc through a mirrored fitted top and its sewn band", (): void => {
  const compiler: AutoMovieCompilerModel = new AutoMovieCompilerModel();
  try {
    for (const sign of [1, -1]) {
      const id: string = sign > 0 ? "left" : "right";
      const points: readonly [number, number][] = [[0.15, 0], [0, -0.16], [-0.12, 0], [0, 0.2]];
      const positions: number[] = [0, 2].flatMap((y: number): number[] =>
        points.flatMap(([x, z]: [number, number]): number[] => [sign * x, y, z]));
      const indices: number[] = points.flatMap((_: [number, number], i: number): number[] => {
        const j: number = (i + 1) % points.length;
        const face: number[] = [i, j, j + 4, i, j + 4, i + 4];
        return sign > 0 ? face : face.reverse();
      });
      const added: ReturnType<AutoMovieCompilerModel["add"]> = compiler.add({
        type: "dressing", id, layers: [],
        wearer: {
          type: "surface", positions, indices, joints: {},
          sections: { bust: { x: 0, y: 1.14, z: 0 }, belt: { x: 0, y: 1, z: 0 } },
        },
      });
      assert.ok(added.success);
      const dressing: IAutoMovieCompilerSelection<"dressing"> = { target: "dressing", id };
      const result: ReturnType<typeof cutGarment> = compiler.product(shell({
        ...top, measures: { ...top.measures, chest: "bust", waist: "belt" },
        cut: { bra: { chest: 1, waist: 1, bandLength: 1 } },
      }), { type: "cut", dressing });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      const { pattern, topology }: IAutoMovieGarmentCut = result.value;
      // The 15-20-25 and 12-16-20 triangles exchange sides on reflection.
      const other: string = sign > 0 ? "right" : "left";
      for (const [piece, width] of [
        [id + ".front", 0.25], [id + ".back", Math.sqrt(0.0481)],
        [other + ".front", Math.sqrt(0.0544)], [other + ".back", 0.2],
      ] as const) {
        for (const [suffix, run] of [["", "side.chest"], [".band", "rim"]]) {
          const panel: IAutoMovieGarmentPanel = pattern.panels.find((p: IAutoMovieGarmentPanel): boolean => p.id === "shell." + piece + suffix)!;
          const edge: IAutoMovieGarmentEdge = panel.edges.find((e: IAutoMovieGarmentEdge): boolean => e.id === "shell." + run)!;
          const reach: number = Math.max(...edge.points.map(({ x }: IAutoMovieVector2): number => Math.abs(x)));
          assert.ok(nclose(reach, width, 1e-9), JSON.stringify({ piece, run, reach, width }));
        }
      }
      for (const seam of topology!.seams)
        for (const [i, row] of seam.a.entries())
          assert.equal(topology!.particles[row], topology!.particles[seam.b[i]!]);
    }
  } finally {
    compiler.close();
  }
});

test("lengthens only the front by a longer way over the bust", (): void => {
  /** Metres from the high point of the shoulder down to the hem, and along the side seam. */
  function lengths(front: number): Record<"front" | "back", { down: number; side: number }> {
    const cut: ReturnType<typeof cutGarment> = cutGarment(shell({
      ...top, measures: { ...top.measures, hpsToBust: front - 0.14, hpsToWaistFront: front },
    }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    function read(face: "front" | "back"): { down: number; side: number } {
      const { edges }: IAutoMovieGarmentPanel = cut.value!.pattern.panels.find(({ id }: IAutoMovieGarmentPanel): boolean => id === `shell.left.${face}`)!;
      const along = (id: string): readonly IAutoMovieVector2[] => edges.find((edge: IAutoMovieGarmentEdge): boolean => edge.id === `shell.${id}`)!.points;
      const top: number = Math.max(...along("shoulder").map(({ y }: IAutoMovieVector2): number => y));
      return {
        down: top - along("hem")[0]!.y,
        side: ["side", "side.chest"].reduce((sum: number, id: string): number => along(id).reduce(
          (length: number, { x, y }: IAutoMovieVector2, i: number, points: readonly IAutoMovieVector2[]): number =>
            i === 0 ? length : length + AutoMovieGeometryMath.hypot(x - points[i - 1]!.x, y - points[i - 1]!.y), sum), 0),
      };
    }
    return { front: read("front"), back: read("back") };
  }
  const flat: ReturnType<typeof lengths> = lengths(0.42);
  const full: ReturnType<typeof lengths> = lengths(0.46);
  assert.ok(nclose(flat.front.down, flat.back.down, 1e-9), JSON.stringify(flat));
  // The bust line stays 14 cm above the waist, so the 4 cm lie over the bust.
  assert.ok(nclose(full.front.down - flat.front.down, 0.04, 1e-9), JSON.stringify({ flat, full }));
  assert.ok(nclose(full.back.down, flat.back.down, 1e-9), JSON.stringify({ flat, full }));
  assert.ok(nclose(full.front.side, full.back.side, 1e-9), JSON.stringify(full));
});

test("places the whole sports top around one named support without recutting the flat panels", (): void => {
  const ring: AutoMovieArchetypeUnderwear.IBlockDraft = { ...top, rings: { trunk: "post" } };
  const flat: ReturnType<typeof cutGarment> = cutGarment(shell(top));
  const wrapped: ReturnType<typeof cutGarment> = cutGarment(shell(ring));
  assert.ok(flat.success && wrapped.success);
  assert.deepEqual(wrapped.value.topology, flat.value.topology);
  for (const { id } of wrapped.value.pattern.panels) {
    assert.equal(flat.value.placements[id]!.around, undefined);
    assert.equal(wrapped.value.placements[id]!.around, "post", id);
    if (id.endsWith(".band")) {
      const bodice: string = id.slice(0, -".band".length);
      assert.equal(wrapped.value.placements[id]!.translation.y, wrapped.value.placements[bodice]!.translation.y, id);
      assert.ok(flat.value.placements[id]!.translation.y < flat.value.placements[bodice]!.translation.y, id);
    }
  }
  assert.deepEqual(wrapped.value.holds, []);
});
