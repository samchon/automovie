import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionSplitCompose as C } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionSplitCompose";

/**
 * The composed split's skin is watertight.
 *
 * Fixture: `ConstructionSplitCompose` with lean 0.3, three children and the
 * host, realized with its skin at chord 1e-4 m, at 32 columns: the skin is the
 * one reading the fixture's fewest columns (8) cannot carry, since its mesher
 * records a diagnostic there.
 *
 * Scenarios:
 *
 * 1. Every edge of the skin is used by exactly two triangles, except the edges on
 *    the four free ends (the host's bottom at z = 0.06 m and each child's far
 *    end 60 mm along its axis from the end plane), and by none in more.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the 32-column skin, expected free ends and required edge incidence.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the actual composed skin and counts triangle incidences for each edge in relation to its free ends.
 * @evidence contracts/development/testing.md#independent-expectations A watertight interior edge needs exactly two incident triangles. Only the four authored free ends permit an unmatched edge.
 */
export function test_engine_geometry_split_compose_skin(): void {
  const real = C.realize({ ...C.split({ lean: C.LEAN }), count: 32 }, true);
  TestValidator.equals("diagnostics", real.diagnostics.length, 0);
  const uses: Map<string, number> = new Map();
  const ix: number[] = real.mesh.indices;
  for (let i: number = 0; i + 2 < ix.length; i += 3)
    for (let e: number = 0; e < 3; ++e) {
      const p: number = ix[i + e]!;
      const q: number = ix[i + ((e + 1) % 3)]!;
      const key: string = p < q ? `${p},${q}` : `${q},${p}`;
      uses.set(key, (uses.get(key) ?? 0) + 1);
    }
  const leans: [number, number][] = [
    [15, C.LEAN],
    [0, 0],
    [-15, -C.LEAN],
  ];
  function free(v: number): boolean {
    const p: number[] = [0, 1, 2].map(
      (a: number): number => 1000 * real.mesh.positions[3 * v + a]!,
    );
    return (
      Math.abs(p[2]! - 60) < 1e-4 ||
      leans.some(
        ([x, lean]: [number, number]): boolean =>
          Math.abs(
            C.dot(
              [Math.sin(lean), 0, -Math.cos(lean)],
              [p[0]! - x, p[1]!, p[2]! + 30],
            ) - 60,
          ) < 1e-4,
      )
    );
  }
  let open: number = 0;
  let over: number = 0;
  for (const [key, count] of uses) {
    if (count > 2) ++over;
    if (
      count === 1 &&
      !key.split(",").every((v: string): boolean => free(Number(v)))
    )
      ++open;
  }
  TestValidator.equals("open edges", open, 0);
  TestValidator.equals("over-used edges", over, 0);
}
