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

test("prepareArchive passes host brands to its compiler and refuses unknown producers cleanly", (): void => {
  // Default production path without overrides constructs and closes its own compiler cleanly.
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

  let opened: AutoMovieCompiler | undefined;
  const declaration: IAutoMovieSequence = {
    type: "sequence",
    id: "host-brands",
    name: "host-brands",
    rate: { numerator: 24, denominator: 1 },
    entries: [],
  };
  assert.equal(
    countRefusals(() => {
      assert.throws(() =>
        prepareArchive(
          { producer: "unknown-archive", preparation: { identity: "sha256:0" } },
          {
            openCompiler(props) {
              assert.equal(props.brands, types);
              const compiler = new AutoMovieCompiler(props);
              opened = compiler;
              const added = compiler.add(declaration);
              if (!added.success) compiler.close();
              assert.ok(added.success);
              return compiler;
            },
          },
        ), /"kind":"unsupported"/,
      );
    }),
    0,
  );
  assert.ok(opened);
  const after = opened.add(declaration);
  assert.equal(after.success, false);
  assert.equal(after.errors[0]?.kind, "stale");
});
