import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltConnector } from "@automovie/interface";


import { connectorStops } from "./connectorStops";

void test("lists the start, each landing in order and the end", (): void => {
  assert.deepEqual(
    connectorStops({
      from: "ground",
      to: "roof",
      landings: [{ space: "first" }, { space: "second" }],
    } as unknown as IAutoMovieBuiltConnector),
    ["ground", "first", "second", "roof"],
  );
  assert.deepEqual(
    connectorStops({ from: "ground", to: "first" } as IAutoMovieBuiltConnector),
    ["ground", "first"],
  );
});
