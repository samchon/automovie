import type {
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { getGltfPath } from "./getGltfPath";
import { indexGltfAnimation } from "./indexGltfAnimation";

test("reads each animation row once and keeps repeated measurements in order", () => {
  let entries = 0;
  let sources = 0;
  const paths = Array.from({ length: 2048 }, (_, i) => [
    "shot", String(i % 2), "clip", "take", "part", String(i), "rotation",
  ]);
  const channels = paths.map((path, node): IAutoMovieFilmDeliveryPlan.IChannel => ({
    get entryId() {
      ++entries;
      return path[1]!;
    },
    type: "node", node, path, property: "rotation", interpolation: "LINEAR",
    times: [0], values: [[0, 0, 0, 1]],
  }));
  const outcomes = [...paths, paths[0]!].map((source): IAutoMovieExportOutcome => ({
    get source() {
      ++sources;
      return source;
    },
    feature: "animation", status: "preserved", destination: null,
    evidence: [{ type: "unknown", metric: null, reason: "Synthetic channel" }],
  }));
  const index = indexGltfAnimation(channels, outcomes);
  for (const [i, path] of paths.entries()) {
    assert.equal(index.channels.get(path[1]!)![Math.floor(i / 2)], channels[i]);
    const matches = getGltfPath(index.outcomes, path)!;
    assert.equal(matches.length, i === 0 ? 2 : 1);
    assert.equal(matches[0], outcomes[i]);
    if (i === 0) assert.equal(matches[1], outcomes.at(-1));
  }
  assert.equal(entries, channels.length);
  assert.equal(sources, outcomes.length);
});
