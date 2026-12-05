import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshBand } from "./humanLoftMeshBand";

describe("humanLoftMeshBand", () => {
  test("closes two rings into a band of two triangles a quad, facing outward", () => {
    // Four phases round +Y at heights 0 and 1, turning from +X toward +Z.
    const ring = (y: number): number[] => [0, 1, 2, 3].flatMap((k: number): number[] => [Math.cos((k * Math.PI) / 2), y, Math.sin((k * Math.PI) / 2)]);
    const context: IAutoMovieHumanLoftMesh.IContext = { positions: [...ring(0), ...ring(1)], indices: [], groups: [] };
    humanLoftMeshBand(context, [0, 1, 2, 3], [4, 5, 6, 7]);
    assert.equal(context.indices.length, 8 * 3);
    // The quad from phase 3 wraps round to phase 0.
    assert.deepEqual(context.indices.slice(18), [3, 7, 0, 0, 7, 4]);
    for (let t: number = 0; t < context.indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((i: number): number[] => context.positions.slice(3 * context.indices[t + i]!, 3 * context.indices[t + i]! + 3));
      const u: number[] = b!.map((x: number, k: number): number => x - a![k]!);
      const v: number[] = c!.map((x: number, k: number): number => x - a![k]!);
      const n: number[] = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const centre: number[] = [0, 1, 2].map((k: number): number => (a![k]! + b![k]! + c![k]!) / 3);
      // The face normal points away from the axis.
      assert.ok(n[0]! * centre[0]! + n[2]! * centre[2]! > 0);
    }
  });

  test("refuses rings of different sizes", () => {
    const context: IAutoMovieHumanLoftMesh.IContext = { positions: [], indices: [], groups: [] };
    assert.throws(() => humanLoftMeshBand(context, [0, 1, 2], [3, 4]), /one shared phase set/);
    assert.deepEqual(context.indices, []);
  });
});
