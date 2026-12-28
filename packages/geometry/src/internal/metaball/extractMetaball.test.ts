import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballSupport } from "./IMetaballSupport";
import { extractMetaball } from "./extractMetaball";

describe("extractMetaball", (): void => {
  test("invalid spacing is a caller error before either empty-field or budget findings", (): void => {
    const ball: IMetaballSupport = {
      centre: [0, 0, 0],
      low: [-1, -1, -1],
      high: [1, 1, 1],
      radius: 1, strength: 8, derivative: -48,
    };
    for (const supports of [[], [ball]]) {
      const root = buildMeshQueryHierarchy(supports);
      for (const spacing of [0, -1])
        assert.throws(
          () => extractMetaball(root, supports, { spacing, maxCells: 0 }),
          { name: "RangeError", message: /spacing/ },
        );
      const refused = extractMetaball(root, supports, { spacing: 0.25, maxCells: 0 });
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]!.type, supports.length ? "budget" : "empty");
    }
  });

  test("skips interleaved duplicate centres after the hierarchy sorts another axis", (): void => {
    for (const count of [16, 64]) {
      let reads: number = 0;
      const balls: IMetaballSupport[] = Array.from(
        { length: count + 1 },
        (_: unknown, index: number): IMetaballSupport => {
          const x: number = index === count ? 10 : 0;
          const y: number = (index % 2) / 4;
          return {
            centre: [x, y, 0],
            low: [x - 1, y - 1, -1],
            high: [x + 1, y + 1, 1],
            radius: 1,
            derivative: -48,
            get strength(): number {
              ++reads;
              return 8;
            },
          };
        },
      );
      const result: ReturnType<typeof extractMetaball> = extractMetaball(
        buildMeshQueryHierarchy(balls), balls,
        { spacing: 0.25, maxEvaluations: 2 * balls.length },
      );
      assert.ok(!result.success);
      assert.match(result.errors[0]!.message, /interval subdivision/);
      assert.ok(reads >= 2 * count && reads <= 3 * balls.length);
    }
  });

  test("looks for a hidden gap where the outer surface can enter and not in a closed hollow", (): void => {
    const ball = (x: number, y: number, z: number): IMetaballSupport => ({
      centre: [x, y, z],
      low: [x - 0.8, y - 0.8, z - 0.8],
      high: [x + 0.8, y + 0.8, z + 0.8],
      radius: 0.8, strength: 30, derivative: -225,
    });
    const grid = (places: number[]): number[][] =>
      places.flatMap((x) => places.flatMap((y) => places.map((z) => [x, y, z])));
    /**
     * Three cells of one metre each way. A ball on each corner and one in the middle fill a cell, and
     * the cell without a middle ball is empty there though its eight corners are inside.
     */
    const hiddenIn = (...hollow: number[]): boolean => {
      const balls: IMetaballSupport[] = [
        ...grid([0.5, -0.5, -1.5, 1.5]),
        ...grid([-1, 0, 1]).filter((at) => at.join() !== hollow.join()),
      ].map(([x, y, z]) => ball(x!, y!, z!));
      const result = extractMetaball(buildMeshQueryHierarchy(balls), balls, { spacing: 1 });
      return !result.success && result.errors.some((error) => error.message.includes("hidden crossing"));
    };
    assert.equal(hiddenIn(0, 0, 0), false);
    // The same hollow in a cell beside the surface can be a crack from outside.
    for (const at of [[1, 0, 0], [0, -1, 0], [0, 0, 1], [1, 1, 1]])
      assert.equal(hiddenIn(...at), true, at.join());
    // With no hollow at all nothing stays open.
    assert.equal(hiddenIn(), false);
  });

  test("charges both peak queries but visits coincident kernels only once", (): void => {
    for (const count of [1, 12, 13, 64]) {
      let reads: number = 0;
      let derivatives: number = 0;
      const balls: IMetaballSupport[] = Array.from(
        { length: count },
        (): IMetaballSupport => ({
          centre: [0, 0, 0],
          low: [-1, -1, -1],
          high: [1, 1, 1],
          radius: 1,
          get strength(): number {
            ++reads;
            return 8;
          },
          get derivative(): number {
            ++derivatives;
            return -48;
          },
        }),
      );
      const root: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
        buildMeshQueryHierarchy(balls);
      for (const remaining of [-1, 0]) {
        reads = 0;
        derivatives = 0;
        const result: ReturnType<typeof extractMetaball> = extractMetaball(root, balls, {
          spacing: 0.25,
          maxEvaluations: 2 * count + remaining,
        });
        assert.ok(!result.success);
        assert.equal(result.errors[0]!.type, "budget");
        assert.match(result.errors[0]!.message, remaining ? /point sampling/ : /interval subdivision/);
        assert.equal(reads, count);
        assert.equal(derivatives, 0);
      }
    }
  });
});
