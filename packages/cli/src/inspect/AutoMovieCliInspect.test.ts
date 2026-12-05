import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { formatInspectorUrl } from "../internal/inspect/formatInspectorUrl";
import { readInspectHostOptions } from "../internal/inspect/readInspectHostOptions";
import { AutoMovieCliInspect } from "./AutoMovieCliInspect";

describe("AutoMovieCliInspect", () => {
  test("delegates option reading and URL formatting to their internal owners", () => {
    const values: ReadonlyMap<string, string> = new Map([
      ["module", "src/scene.ts"],
      ["port", "5173"],
      ["subject", "opening"],
    ]);
    assert.deepEqual(
      AutoMovieCliInspect.readHostOptions(values),
      readInspectHostOptions(values),
    );
    const every: ReadonlyMap<string, string> = new Map([
      ...AutoMovieCliInspect.OPTIONS.map(
        (key: string): [string, string] => [key, key === "port" ? "8080" : "value"],
      ),
      ["subject", "opening"],
    ]);
    assert.deepEqual(
      [...AutoMovieCliInspect.readHostOptions(every).request.keys()],
      ["subject"],
    );
    const pairs: readonly [string, string][] = [
      ["subject", "opening scene"],
      ["at", "1.5"],
    ];
    assert.equal(
      AutoMovieCliInspect.formatUrl("http://127.0.0.1:5173/", pairs),
      formatInspectorUrl("http://127.0.0.1:5173/", pairs),
    );
  });
});
