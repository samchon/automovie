import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IWorldRootSeal } from "./IWorldRootSeal";
import { sealWorldRoot } from "./sealWorldRoot";

describe("sealWorldRoot", () => {
  test("names the role, entity, root path, world frame and input digest before the capture", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const seal: IWorldRootSeal = await sealWorldRoot(
        root,
        ["src/film.ts", path.join(root, "props.json")],
        { role: "hero", path: "mara/pelvis", frame: "harbor" },
      );
      // Inputs are named with forward slashes relative to the production.
      const manifest: string = JSON.stringify([
        ["src/film.ts", sha256("export {};\n")],
        ["props.json", sha256("{}\n")],
      ]);
      assert.deepEqual(seal.section, {
        worldRoot: {
          role: "hero",
          entity: "mara",
          rootPath: "mara/pelvis",
          worldFrameSha256: sha256('{"id":"harbor","up":"y","metersPerUnit":1}'),
          manifestSha256: sha256(manifest),
        },
      });
    });
  });

  test("writes the manifest beside the record with the record digest and both hashes of each input", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const seal: IWorldRootSeal = await sealWorldRoot(root, ["src/film.ts", "props.json"], {
        role: "hero",
        path: "mara/pelvis",
        frame: "harbor",
      });
      // A file changed during the capture keeps its first hash and shows its new one.
      await fs.writeFile(path.join(root, "props.json"), '{"changed":true}\n');
      const recordFile: string = path.join(root, "out", "capture.json");
      const written = await seal.finish(recordFile, '{"record":1}');
      assert.equal(written.file, path.join(root, "out", "world-root.json"));
      const text: string = await fs.readFile(written.file, "utf8");
      assert.equal(written.sha256, sha256(text));
      const sealed: IAutoMovieRetainedWorldRootComparison.IManifest = JSON.parse(text);
      assert.equal(sealed.version, 1);
      assert.equal(sealed.recordSha256, sha256('{"record":1}'));
      assert.deepEqual(sealed.source, seal.section.worldRoot);
      assert.deepEqual(sealed.inputs, [
        { file: "src/film.ts", beforeSha256: sha256("export {};\n"), afterSha256: sha256("export {};\n") },
        { file: "props.json", beforeSha256: sha256("{}\n"), afterSha256: sha256('{"changed":true}\n') },
      ]);
    });
  });

  test("hashes supplied input bytes before capture and re-reads the file after", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const before: Buffer = await fs.readFile(path.join(root, "props.json"));
      const seal: IWorldRootSeal = await sealWorldRoot(
        root,
        ["src/film.ts", "props.json"],
        { role: "hero", path: "mara/pelvis", frame: "harbor" },
        new Map([["props.json", before]]),
      );
      await fs.writeFile(path.join(root, "props.json"), '{"changed":true}\n');
      const written = await seal.finish(
        path.join(root, "out", "capture.json"),
        '{"record":1}',
      );
      const sealed: IAutoMovieRetainedWorldRootComparison.IManifest = JSON.parse(
        await fs.readFile(written.file, "utf8"),
      );
      assert.deepEqual(sealed.inputs, [
        {
          file: "src/film.ts",
          beforeSha256: sha256("export {};\n"),
          afterSha256: sha256("export {};\n"),
        },
        {
          file: "props.json",
          beforeSha256: sha256("{}\n"),
          afterSha256: sha256('{"changed":true}\n'),
        },
      ]);
      assert.equal(
        sealed.source.manifestSha256,
        sha256(JSON.stringify([
          ["src/film.ts", sha256("export {};\n")],
          ["props.json", sha256("{}\n")],
        ])),
      );
    });
  });

  test("tells two sets of one production apart by the name of their frame", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const [kitchen, street, again]: IWorldRootSeal[] = await Promise.all(
        ["kitchen", "street", "kitchen"].map((frame: string): Promise<IWorldRootSeal> =>
          sealWorldRoot(root, [], { role: "prop", path: "cup", frame }),
        ),
      );
      const digestOf = (seal: IWorldRootSeal | undefined): string => seal!.section.worldRoot.worldFrameSha256;
      assert.notEqual(digestOf(kitchen), digestOf(street));
      assert.equal(digestOf(kitchen), digestOf(again));
      assert.equal(kitchen!.section.worldRoot.entity, "cup");
      assert.equal(kitchen!.section.worldRoot.manifestSha256, sha256("[]"));
    });
  });
});

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-world-root-"));
  try {
    await fs.mkdir(path.join(root, "src"));
    await fs.mkdir(path.join(root, "out"));
    await fs.writeFile(path.join(root, "src", "film.ts"), "export {};\n");
    await fs.writeFile(path.join(root, "props.json"), "{}\n");
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
