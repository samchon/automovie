import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";

import { findLinkedSiblings } from "./findLinkedSiblings";

test("finds siblings by manifest name for every local protocol, whatever their folders are called", () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-siblings-"));
  try {
    const film: string = path.join(root, "film");
    for (const [folder, manifest] of [
      ["sdk/compiler", { name: "@automovie/compiler" }],
      // A launcher whose folder is not its name.
      ["sdk/cli", { name: "automovie" }],
      ["sdk/장비", { name: "@studio/gear" }],
      ["sdk/unnamed", {}],
      ["packages/shared", { name: "shared" }],
    ] as const) {
      fs.mkdirSync(path.join(root, folder), { recursive: true });
      fs.writeFileSync(path.join(root, folder, "package.json"), JSON.stringify(manifest));
    }
    fs.mkdirSync(path.join(root, "sdk", "docs"));
    fs.writeFileSync(path.join(root, "sdk", "notes.txt"), "");
    for (const protocol of ["link", "file", "workspace"])
      assert.deepEqual(
        Object.fromEntries(
          findLinkedSiblings(film, [`${protocol}:../sdk/compiler`]),
        ),
        {
          "@automovie/compiler": `${protocol}:../sdk/compiler`,
          automovie: `${protocol}:../sdk/cli`,
          "@studio/gear": `${protocol}:../sdk/장비`,
        },
      );
    // Ranges, archives and folders without a package point to no siblings.
    assert.equal(
      findLinkedSiblings(film, [
        "^1.2.3", "workspace:^", "file:../sdk/notes.txt", "link:../sdk/gone", "npm:other@1",
      ]).size,
      0,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
