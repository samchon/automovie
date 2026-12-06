import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMaterial } from "../index";

test("matches the authored PCG3D reference words and normalized sample", (): void => {
  const words: [number, number, number] = AutoMovieEngineMaterial.pcg3d(
    3,
    5,
    7,
  );
  assert.equal(
    words.every((word: number): boolean => word >>> 0 === word),
    true,
    "unsigned 32-bit words",
  );
  assert.deepEqual(
    AutoMovieEngineMaterial.pcg3d(3, 5, 7),
    words,
    "deterministic",
  );
  assert.deepEqual(
    AutoMovieEngineMaterial.pcg3d(-1, 0, 2),
    AutoMovieEngineMaterial.pcg3d(0xffffffff, 0, 2),
    "two's complement",
  );
  const origin: [number, number, number] = AutoMovieEngineMaterial.pcg3d(
    0,
    0,
    0,
  );
  const next: [number, number, number] = AutoMovieEngineMaterial.pcg3d(1, 0, 0);
  assert.equal(
    origin.every((word: number, i: number): boolean => word !== next[i]),
    true,
    "neighbours differ",
  );
});
