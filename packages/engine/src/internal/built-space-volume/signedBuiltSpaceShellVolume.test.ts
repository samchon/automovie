import type { IAutoMovieSpaceShell } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { signedBuiltSpaceShellVolume } from "./signedBuiltSpaceShellVolume";

const SHELL: IAutoMovieSpaceShell = {
  vertices: [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ],
  triangles: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3, 9, 9, 9],
};

void test("reads an outward tetrahedron as positive and skips a missing vertex", (): void => {
  assert.equal(signedBuiltSpaceShellVolume(SHELL), 1 / 6);
});

void test("reads the reversed winding as negative and an empty shell as zero", (): void => {
  assert.equal(signedBuiltSpaceShellVolume({ ...SHELL, triangles: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2] }), -1 / 6);
  assert.equal(signedBuiltSpaceShellVolume({ vertices: [], triangles: [] }), 0);
});
