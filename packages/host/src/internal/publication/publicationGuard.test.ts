import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IPublicationGuard } from "./IPublicationGuard";
import { assertUnlinkedDirectory } from "./assertUnlinkedDirectory";
import { preparePublicationGuard } from "./preparePublicationGuard";
import { verifyPublicationGuard } from "./verifyPublicationGuard";

describe("shared publication guard", (): void => {
  test("refuses a linked parent directory both with and without root, using junctions", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-pub-link-"),
    );
    const outside: string = path.join(root, "outside");
    const production: string = path.join(root, "production");
    const redirect: string = path.join(production, "redirect");
    try {
      await fs.mkdir(outside, { recursive: true });
      await fs.mkdir(production, { recursive: true });
      await fs.symlink(outside, redirect, "junction");
      try {
        await assert.rejects(
          assertUnlinkedDirectory(path.join(redirect, "nested"), {
            root: production,
            create: true,
          }),
          /linked or is not a directory/u,
        );
        await assert.rejects(
          assertUnlinkedDirectory(path.join(redirect, "nested"), {
            create: true,
          }),
          /linked or is not a directory/u,
        );
        // Nothing was created inside the linked target.
        assert.deepEqual(await fs.readdir(outside), []);
      } finally {
        await fs.unlink(redirect);
      }
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("allows sibling staging writes while refusing destination changes since staging", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-pub-change-"),
    );
    const out: string = path.join(root, "out");
    const target: string = path.join(out, "film.mp4");
    const absent: string = path.join(out, "report.json");
    try {
      await fs.mkdir(out, { recursive: true });
      await fs.writeFile(target, "original");
      const guard: IPublicationGuard = await preparePublicationGuard({
        root,
        parent: out,
        targets: [target, absent],
      });
      // Sibling staging creation inside the parent does not invalidate the guard.
      const stage: string = await fs.mkdtemp(path.join(out, ".stage-"));
      await fs.writeFile(path.join(stage, "film.mp4"), "candidate");
      await verifyPublicationGuard(guard);

      // Replacing or editing a snapshotted target invalidates publication.
      await fs.writeFile(target, "competing write");
      await assert.rejects(
        verifyPublicationGuard(guard),
        /changed since staging/u,
      );

      // An absent target appearing after staging also invalidates publication.
      const second: IPublicationGuard = await preparePublicationGuard({
        root,
        parent: out,
        targets: [absent],
      });
      await fs.writeFile(absent, "{}");
      await assert.rejects(
        verifyPublicationGuard(second),
        /changed since staging/u,
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("refuses publication when a parent directory is swapped for a link after staging", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-pub-swap-"),
    );
    const out: string = path.join(root, "out");
    const moved: string = path.join(root, "moved");
    const target: string = path.join(out, "artifact.bin");
    try {
      await fs.mkdir(out, { recursive: true });
      const guard: IPublicationGuard = await preparePublicationGuard({
        root,
        parent: out,
        targets: [target],
      });
      await fs.rename(out, moved);
      await fs.symlink(moved, out, "junction");
      try {
        await assert.rejects(
          verifyPublicationGuard(guard),
          /linked or is not a directory/u,
        );
      } finally {
        await fs.unlink(out);
      }
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
