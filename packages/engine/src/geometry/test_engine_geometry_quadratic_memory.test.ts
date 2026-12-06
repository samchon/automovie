import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * A quadratic solve receives fresh, aligned workspace views.
 *
 * Scenarios:
 *
 * 1. Eight bytes give address zero and two views of a zeroed buffer.
 * 2. Nine bytes round to sixteen. A larger workspace has an addressable
 *    last integer slot, and invalid byte counts cannot allocate it.
 * 3. Separate solves have independent buffers even when previous views remain.
 */
export function test_engine_geometry_quadratic_memory(): void {
  const first = AutoMovieEngineMath.createQuadraticMemory(8);
  const other = AutoMovieEngineMath.createQuadraticMemory(8);
  TestValidator.equals("first site", first.address, 0);
  TestValidator.equals("zeroed", first.heap.floats[0], 0);
  TestValidator.predicate(
    "float and integer views share storage",
    first.heap.floats.buffer === first.heap.integers.buffer,
  );
  first.heap.floats[0] = 1.25;
  TestValidator.equals("written value", first.heap.floats[0], 1.25);
  TestValidator.equals("second solve starts clear", other.heap.floats[0], 0);

  const aligned = AutoMovieEngineMath.createQuadraticMemory(9).heap;
  TestValidator.equals("aligned length", aligned.floats.byteLength, 16);
  const bytes = new Uint8Array(aligned.floats.buffer);
  bytes[8] = 123;
  TestValidator.equals("last requested byte", bytes[8], 123);
  for (const size of [0, -1, 0x100000000])
    TestValidator.predicate(
      `reject byte count ${size}`,
      throwsError(() => AutoMovieEngineMath.createQuadraticMemory(size), "integer byte count"),
    );

  const larger = AutoMovieEngineMath.createQuadraticMemory(65553).heap;
  TestValidator.equals("large aligned length", larger.floats.byteLength, 65560);
  larger.integers[16384] = 12345;
  TestValidator.equals("far integer slot", larger.integers[16384], 12345);
  first.heap.floats[0] = 999;
  other.heap.floats[0] = 2.5;
  const next = AutoMovieEngineMath.createQuadraticMemory(8).heap;
  TestValidator.predicate(
    "fresh again",
    next.floats[0] === 0 && other.heap.floats[0] === 2.5,
  );
}
