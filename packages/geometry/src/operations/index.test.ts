import assert from "node:assert/strict";
import { test } from "vitest";

import * as operations from "./index";
import { PUBLIC_OPERATIONS } from "../internal/test/PUBLIC_OPERATIONS";

test("every operation that was public before still is", () => {
  const spaces: Readonly<Record<string, Readonly<Record<string, unknown>>>> = operations;
  const missing: string[] = Object.entries(PUBLIC_OPERATIONS).flatMap(
    ([space, names]: [string, readonly string[]]): string[] =>
      names
        .filter((name: string): boolean => spaces[space]?.[name] === undefined)
        .map((name: string): string => `${space}.${name}`),
  );
  assert.deepEqual(missing, []);
});

test("no name of a namespace leads to nothing", () => {
  const empty: string[] = Object.entries(operations).flatMap(
    ([space, members]: [string, object]): string[] =>
      Object.entries(members)
        .filter(([, value]: [string, unknown]): boolean => value === undefined)
        .map(([name]: [string, unknown]): string => `${space}.${name}`),
  );
  assert.deepEqual(empty, []);
});
