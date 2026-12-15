import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballSupport } from "./IMetaballSupport";
import { extractMetaball } from "./extractMetaball";

describe("extractMetaball", (): void => {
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
