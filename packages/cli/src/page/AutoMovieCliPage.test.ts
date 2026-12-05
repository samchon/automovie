import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { AutoMovieCliPage } from "./AutoMovieCliPage";

describe("AutoMovieCliPage", () => {
  test("delegates port finding and draw page serving to their internal owners", async () => {
    const port: number = await AutoMovieCliPage.findFreePort();
    assert.ok(Number.isInteger(port) && port > 0 && port < 65_536);

    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-page-facade-"));
    try {
      fs.mkdirSync(path.join(root, "src"));
      fs.writeFileSync(path.join(root, "src", "index.ts"), "export const subjects = [];\n");
      const page: AutoMovieCliPage.IServeDrawPageHandle = await AutoMovieCliPage.serveDrawPage({
        root,
        module: path.join("src", "index.ts"),
        vite: {
          build: async (): Promise<void> => {},
          preview: async () => ({
            resolvedUrls: null,
            httpServer: {
              close: (done: (error?: Error) => void): void => done(),
            },
          }),
        },
      });
      assert.match(page.url, /^http:\/\/127\.0\.0\.1:\d+\/index\.html$/u);
      await page.close();
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  });
});
