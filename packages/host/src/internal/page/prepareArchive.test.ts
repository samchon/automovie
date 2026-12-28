import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { prepareArchive } from "./prepareArchive";

/** Count how often a value is asked for an intrinsic collection/buffer brand it does not have. */
function countRefusals(work: () => void): number {
  let count: number = 0;
  const getters = (
    [
      [ArrayBuffer, "byteLength"],
      [Map, "size"],
      [Set, "size"],
    ] as const
  ).map(([{ prototype }, name]) =>
    Object.getOwnPropertyDescriptor(prototype, name)!.get!,
  );
  for (const getter of getters)
    Object.defineProperty(getter, "call", {
      configurable: true,
      value: (value: unknown): unknown => {
        try {
          return Reflect.apply(getter, value, []);
        } catch (error) {
          ++count;
          throw error;
        }
      },
    });
  try {
    work();
  } finally {
    for (const getter of getters) Reflect.deleteProperty(getter, "call");
  }
  return count;
}

test("prepareArchive refuses unknown archive producers cleanly and host brands avoid intrinsic getter throws", (): void => {
  assert.throws(
    () =>
      prepareArchive({
        producer: "unknown-archive",
        preparation: { identity: "sha256:0" },
      }),
    (error: unknown): boolean => {
      if (!(error instanceof Error)) return false;
      const parsed: unknown = JSON.parse(error.message);
      return (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        (parsed[0] as { readonly kind?: string }).kind === "unsupported"
      );
    },
  );

  // Verify the same host `brands: types` contract used by `prepareArchive` and other host callers.
  const declaration: IAutoMovieSequence = {
    type: "sequence",
    id: "host-brands",
    name: "host-brands",
    rate: { numerator: 24, denominator: 1 },
    entries: [],
  };
  assert.equal(
    countRefusals(() => {
      const compiler = new AutoMovieCompiler({ brands: types });
      try {
        assert.ok(compiler.add(declaration).success);
      } finally {
        compiler.close();
      }
    }),
    0,
  );
  assert.ok(
    countRefusals(() => {
      const compiler = new AutoMovieCompiler();
      try {
        assert.ok(compiler.add(declaration).success);
      } finally {
        compiler.close();
      }
    }) > 0,
  );
});
