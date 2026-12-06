import { AutoMovieEngineCanonicalBoundary64 } from "@automovie/engine";
import type {
  IAutoMovieCanonicalBoundary64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineCanonicalBoundary64 keeps rational boundary anchors, finite enclosures and exact interval ownership", (): void => {
  const boundary = AutoMovieEngineCanonicalBoundary64;
  const zero = boundary.phase(-0, 1, 0);
  const half = boundary.phase(0, Number.MIN_VALUE, 0.5);
  assert(
    Object.is(zero.value, -0) && zero.key === "d:0p0",
    "signed zero at the input endpoint",
  );
  assert.deepStrictEqual(
    [
      half,
      boundary.compare(half, zero),
      boundary.local(0, Number.MIN_VALUE, half),
      boundary.local(Number.MIN_VALUE, 0, half),
    ],
    [{ value: 0, key: "d:1p-1075" }, 1, 0.5, 0.5],
    "exact interior address below the smallest positive binary64",
  );

  function decreasing(local: number): IAutoMovieCanonicalBoundaryPhase64 {
    return boundary.phase(1, 0, local);
  }
  const anchors: IAutoMovieCanonicalBoundary64.IInverseAnchors = [
    0, 0.25, 1,
  ].map((local: number) => ({ local, phase: decreasing(local) }));
  assert.deepStrictEqual(
    [
      boundary.inverse(decreasing, { value: 0.75, key: "d:3p-2" }, anchors),
      boundary.inverse(decreasing, { value: 0.25, key: "d:1p-2" }, anchors),
    ],
    [0.25, 0.75],
    "decreasing inverse at an anchor and a foreign phase",
  );

  const uses: IAutoMovieCanonicalBoundary64.IPartitionUses = [
    { id: "right", authority: "seam", start: 1, end: 0.5, walk: 1 },
    { id: "coarse", authority: "seam", start: 0, end: 1, walk: 1 },
    { id: "left", authority: "seam", start: 0.5, end: 0, walk: 1 },
  ];
  assert.deepStrictEqual(
    boundary.partition(uses),
    {
      atoms: [
        {
          authority: "seam",
          start: 0,
          end: 0.5,
          uses: ["coarse", "left"],
          walks: [1, -1],
        },
        {
          authority: "seam",
          start: 0.5,
          end: 1,
          uses: ["coarse", "right"],
          walks: [1, -1],
        },
      ],
      diagnostics: [],
    },
    "coarse and two fine intervals",
  );
  const gap = boundary.partition([
    { id: "first", authority: " a ", start: 0, end: 0.25, walk: 1 },
    { id: "second", authority: " a ", start: 0.75, end: 1, walk: -1 },
  ]);
  assert(
    gap.atoms[1]?.authority === " a " &&
      gap.atoms[1].start === 0.25 &&
      gap.atoms[1].end === 0.75 &&
      gap.atoms[1].uses.length === 0 &&
      gap.diagnostics[0]?.includes("Uncovered boundary atom") === true,
    "exact authority name and explicit interior gap",
  );
  assert.deepStrictEqual(
    boundary.partition([]),
    {
    atoms: [],
    diagnostics: [],
  },
    "empty partition",
  );

  const middle: IAutoMovieCanonicalBoundaryPhase64 = {
    value: 0.5,
    key: "d:1p-1",
  };
  const first = uses[0]!;
  const unitDomain: string = "must lie in [0,1]";
  const invalid: [string, () => unknown, string][] = [
    ["phase fraction above one", () => boundary.phase(0, 1, 1.5), unitDomain],
    ["negative phase start", () => boundary.phase(-1, 1, 0.5), unitDomain],
    ["phase end above one", () => boundary.phase(0, 2, 0.5), unitDomain],
    [
      "local interval above one",
      () => boundary.local(0, 2, middle),
      unitDomain,
    ],
    [
      "partition endpoint above one",
      () => boundary.partition([{ ...first, start: 2 }]),
      unitDomain,
    ],
    [
      "empty use id",
      () => boundary.partition([{ ...first, id: "" }]),
      "nonempty IDs",
    ],
    [
      "empty authority",
      () => boundary.partition([{ ...first, authority: "" }]),
      "nonempty IDs",
    ],
    [
      "duplicate use across authorities",
      () => boundary.partition([first, { ...first, authority: "other" }]),
      "unique IDs",
    ],
    [
      "noncanonical key",
      () => boundary.compare({ value: 0.5, key: "d:2p-2" }, middle),
      "Noncanonical",
    ],
    [
      "unmatched view",
      () => boundary.local(0, 1, { value: 0.75, key: "d:1p-1" }),
      "key and numeric value disagree",
    ],
  ];
  assert.deepStrictEqual(
    invalid
      .filter(([, attempt, message]) => !throwsError(attempt, message))
      .map(([name]) => name),
    [],
    "admission refusals",
  );
});
