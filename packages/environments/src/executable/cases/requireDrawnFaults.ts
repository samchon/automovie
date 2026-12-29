import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

/** A defective place still supplies a result. Missing finishes alone do not witness the fault. */
export function requireDrawnFaults<E extends IAutoMovieError>(
  result: IAutoMovieResult<unknown, E, unknown>,
  label: string = "place",
): readonly E[] {
  assert.ok(result.value !== null, label);
  const findings = [
    ...(result.success ? [] : result.errors),
    ...(result.warnings ?? []).filter(({ path }) => !/\.(?:roughness|color)$/.test(path)),
  ];
  assert.ok(findings.length, label);
  return findings;
}
