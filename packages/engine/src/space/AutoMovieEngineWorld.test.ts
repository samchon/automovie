import type {
  IAutoMovieWorldHeightfield,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineWorld } from "../index";

test("world heightfield construction bakes a callback into a complete lattice", (): void => {
  const visited: IAutoMovieWorldHeightfield.IInput["origin"][] = [];
  const input: IAutoMovieWorldHeightfield.IInput = {
    id: "ridge",
    polygon: [
      { x: -4, z: -6 },
      { x: 4, z: -6 },
      { x: 4, z: -4 },
      { x: -4, z: -4 },
    ],
    origin: { x: -4, z: -6 },
    spacing: { x: 4, z: 2 },
    columns: 3,
    rows: 2,
    height: ({ x, z }): number => {
      visited.push({ x, z });
      return 2 * z + x / 4 + Math.abs(x) / 8;
    },
    walkable: true,
  };
  const field: IAutoMovieWorldSurface = AutoMovieEngineWorld.heightfield(input);
  const cells: readonly (readonly [number, number, number])[] = [
    [-4, -6, -12.5],
    [0, -6, -12],
    [4, -6, -10.5],
    [-4, -4, -8.5],
    [0, -4, -8],
    [4, -4, -6.5],
  ];
  assert.equal(
    visited.length === cells.length &&
      cells.every(
        ([x, z], at): boolean =>
          nclose(visited[at]!.x, x, 0) && nclose(visited[at]!.z, z, 0),
      ),
    true,
    "the callback is visited exactly once per cell in row-major world order",
  );
  assert.equal(
    field.height.kind === "heightfield" &&
      field.height.columns === 3 &&
      field.height.rows === 2 &&
      nclose(field.height.originX, -4, 0) &&
      nclose(field.height.originZ, -6, 0) &&
      nclose(field.height.spacingX, 4, 0) &&
      nclose(field.height.spacingZ, 2, 0) &&
      field.height.samples.length === cells.length &&
      field.height.samples.every((value, at): boolean =>
        nclose(value, cells[at]![2], 0),
      ),
    true,
    "the output lattice records the authored header and ordered heights",
  );
  const coarseOrigin: number = 2 ** 53;
  const rounded: IAutoMovieWorldSurface = AutoMovieEngineWorld.heightfield({
    ...input,
    origin: { x: coarseOrigin, z: -6 },
    spacing: { x: 3, z: 2 },
    height: ({ x }): number => x - coarseOrigin,
  });
  // Nearest-even rounds the first step of 3 m to 4 m at this origin.
  const offsets: readonly number[] = [0, 4, 6, 0, 4, 6];
  assert.equal(
    rounded.height.kind === "heightfield" &&
      rounded.height.samples.length === offsets.length &&
      rounded.height.samples.every((sample, index): boolean =>
        nclose(sample, offsets[index]!, 0),
      ),
    true,
    "each stored sample reflects the rounded world coordinate it was given",
  );

  const malformed: readonly [
    string,
    Partial<IAutoMovieWorldHeightfield.IInput>,
    string,
  ][] = [
    ["zero pitch", { spacing: { x: 0, z: 1 } }, "positive"],
    [
      "rounded-together X positions",
      { origin: { x: 2 ** 54, z: -6 }, spacing: { x: 1, z: 2 } },
      "positive representable spacing",
    ],
    ["one column", { columns: 1 }, "at least two sample"],
    ["fractional rows", { rows: 2.5 }, "at least two sample"],
  ];
  const invalidHeaders: string[] = [];
  for (const [label, fields, reason] of malformed) {
    let calls: number = 0;
    const refused: boolean = throwsError(
      () =>
        AutoMovieEngineWorld.heightfield({
          ...input,
          ...fields,
          height: (): number => {
            ++calls;
            return 0;
          },
        }),
      reason,
    );
    if (!refused || calls !== 0) invalidHeaders.push(label);
  }
  assert.deepEqual(
    invalidHeaders,
    [],
    "all malformed headers refuse before sampling",
  );

  let sampled: number = 0;
  const refused: boolean = throwsError(
    () =>
      AutoMovieEngineWorld.heightfield({
        ...input,
        height: ({ x, z }): number => {
          ++sampled;
          return x === 0 && z === -6 ? Number.MAX_VALUE * 2 : 0;
        },
      }),
    "overflowed height at column 1, row 0",
  );
  assert.equal(
    refused && sampled === 2,
    true,
    "the first overflowed result refuses at its cell and stops traversal",
  );
});
