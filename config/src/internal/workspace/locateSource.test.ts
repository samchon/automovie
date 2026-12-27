import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";

import { locateSource } from "../../../../test/src/benchmarks/motion/internal/locateSource.ts";

test("a sampled bundle and its encoded file URL share one source map", () => {
  const file = path.resolve("staging #1", "src", "index.ts");
  const url = pathToFileURL(file).href;
  let reads = 0;
  const locate = locateSource(new Map([[file, {
    get map() {
      ++reads;
      return JSON.stringify({ version: 3, sources: ["internal/solve.ts"], names: [], mappings: ";AAEA" });
    },
  }]]));
  for (const request of [url, file, url])
    assert.deepEqual(locate(request, 1, 0), { url: path.join(path.dirname(file), "internal/solve.ts"), line: 2 });
  assert.deepEqual(locate(url, -1, -1), { url, line: -1 });
  assert.deepEqual(locate("node:module", 7, 0), { url: "node:module", line: 7 });
  assert.deepEqual(locate(url + ".other", 1, 0), { url: url + ".other", line: 1 });
  assert.equal(reads, 1);
});
