import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreGeometry } from "../index";
import type { IAutoMovieMesh } from "@automovie/interface";


test("revolved profiles emits a shared seam with the expected pole and band triangles", (): void => {
  const profile = [
    { x: 0, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  const revolved: IAutoMovieMesh = AutoMovieCoreGeometry.revolveProfile({
    profile,
    segments: 8,
  });
  assert.deepStrictEqual(
    [
      revolved.positions.length,
      revolved.indices!.length,
      AutoMovieCoreGeometry.inspectMeshTopology(revolved).degenerate,
    ],
    [9 * 4 * 3, 8 * 3 * 2 * 3, 8 * 2],
    "counts",
  );
  assert.deepStrictEqual(
    AutoMovieCoreGeometry.revolveProfile({ profile, segments: 8 }),
    revolved,
    "deterministic",
  );

  for (const [label, input, message] of [
    ["one point", { profile: [{ x: 1, y: 0 }], segments: 8 }, "revolve profile needs at least two points"],
    ["two segments", { profile, segments: 2 }, "revolve segments must be a safe integer >= 3"],
    [
      "negative radius",
      { profile: [{ x: -1, y: 0 }, { x: 1, y: 1 }], segments: 8 },
      "revolve profile[0] radius must be >= 0",
    ],
  ] satisfies [string, Parameters<typeof AutoMovieCoreGeometry.revolveProfile>[0], string][])
    assert(
      throwsError((): unknown => AutoMovieCoreGeometry.revolveProfile(input), message),
      label,
    );
});
