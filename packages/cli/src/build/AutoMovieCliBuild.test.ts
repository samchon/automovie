import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { AutoMovieCliBuild } from "./AutoMovieCliBuild";

describe("AutoMovieCliBuild.build", () => {
  test("delegates the production build and its refusal to buildProductionPage", async () => {
    const roots: string[] = [];
    const vite = {
      build: async (config: { root: string }): Promise<void> => {
        roots.push(config.root);
      },
    };
    const root: string = path.resolve("production");
    assert.equal(await AutoMovieCliBuild.build({ root, args: [], vite }), 0);
    assert.deepEqual(roots, [root]);
    await assert.rejects(
      AutoMovieCliBuild.build({ root, args: ["--watch"], vite }),
      /takes no arguments/u,
    );
  });
});
