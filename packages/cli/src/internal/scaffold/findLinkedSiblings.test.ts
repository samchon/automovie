import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, vi } from "vitest";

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
    // Two links into one folder find each package once, in the protocol of the first link.
    assert.deepEqual(
      [...findLinkedSiblings(film, ["link:../sdk/cli", "file:../sdk/compiler", "file:../packages/shared"])].sort(),
      [
        ["@automovie/compiler", "link:../sdk/compiler"], ["@studio/gear", "link:../sdk/장비"],
        ["automovie", "link:../sdk/cli"], ["shared", "file:../packages/shared"],
      ],
    );
    const reads = vi.spyOn(fs, "readFileSync");
    try {
      const found = findLinkedSiblings(film, ["link:../sdk/cli", "file:../sdk/compiler"]);
      assert.equal(found.get("@automovie/compiler"), "link:../sdk/compiler");
      const manifests = reads.mock.calls.map(([file]) => String(file))
        .filter((file) => file.startsWith(root) && file.endsWith("package.json"));
      assert.equal(manifests.length, 4);
      assert.equal(new Set(manifests).size, 4);
    } finally {
      reads.mockRestore();
    }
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
