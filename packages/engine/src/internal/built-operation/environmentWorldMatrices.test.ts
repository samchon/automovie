import type { IAutoMovieBuiltEnvironment, IAutoMovieVector3 } from "@automovie/interface";

import { builtOpeningTestPartition } from "../../../../../tooling/test-runner/src/support/engine/builtOpeningTestPartition";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyMatrix } from "./applyMatrix";
import { environmentWorldMatrices } from "./environmentWorldMatrices";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const at = (environment: IAutoMovieBuiltEnvironment, matrices: number[][], id: string): IAutoMovieVector3 =>
  applyMatrix(matrices[environment.elements.findIndex((element): boolean => element.id === id)]!, ORIGIN);

void test("composes each element's rest frame under its parent in the current states", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  const matrices: number[][] = environmentWorldMatrices(environment);
  assert.equal(matrices.length, environment.elements.length);
  assert.deepEqual(at(environment, matrices, "door-leaf"), { x: 1, y: 0, z: 0 });
  assert.deepEqual(at(environment, matrices, "door-fold"), { x: 2, y: 0, z: 0 });
  assert.deepEqual(at(environment, matrices, "sash"), { x: 4, y: 1, z: 0 });
});

void test("carries a parent's travel into its children for a named state", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  const matrices: number[][] = environmentWorldMatrices(environment, "open");
  assert.ok(vclose(at(environment, matrices, "door-leaf"), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(at(environment, matrices, "door-fold"), { x: 1, y: 0, z: -1 }, 1e-12));
  assert.deepEqual(at(environment, matrices, "sash"), { x: 4, y: 1, z: 0 });
});

void test("chooses each member's state through a selector", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  const matrices: number[][] = environmentWorldMatrices(environment, (member): string | null => (member.id === "hatch" ? "up" : null));
  assert.deepEqual(at(environment, matrices, "shutter"), { x: 6, y: 1, z: 0 });
  assert.deepEqual(at(environment, matrices, "door-fold"), { x: 2, y: 0, z: 0 });
});
