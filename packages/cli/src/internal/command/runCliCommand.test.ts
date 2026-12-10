import { AutoMovieTemplateScaffold } from "@automovie/template";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { runCliCommand } from "./runCliCommand";

describe("runCliCommand", () => {
  test("dispatches create into the target with its typed name and exits 0", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const directory: string = path.join(root, "film");
      const status: number = await runCliCommand(
        ["node", "automovie", "create", directory, "--name", "demo-film"],
        root,
      );
      assert.equal(status, 0);
      const files: Record<string, string> = AutoMovieTemplateScaffold.create({ kind: "production", name: "demo-film" });
      assert.deepEqual(listFiles(directory), Object.keys(files).sort());
      assert.equal(fs.readFileSync(path.join(directory, "package.json"), "utf8"), files["package.json"]);
    });
  });

  test("exits 1 and writes nothing when create targets a nonempty directory without --force", async () => {
    await withRoot(async (root: string): Promise<void> => {
      fs.writeFileSync(path.join(root, "notes.txt"), "mine");
      const status: number = await runCliCommand(["node", "automovie", "create", root, "--name", "demo-film"], root);
      assert.equal(status, 1);
      assert.deepEqual(fs.readdirSync(root), ["notes.txt"]);
    });
  });

  test("names the files a reinstall adds after the installed production's package.json", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // A production whose README went missing; its directory name would derive "film".
      const film: string = path.join(root, "film");
      fs.mkdirSync(film);
      fs.writeFileSync(path.join(film, "package.json"), JSON.stringify({ name: "kept-film" }));
      assert.equal(await runCliCommand(["node", "automovie", "create", film, "--force"], root), 0);
      assert.equal(fs.readFileSync(path.join(film, "README.md"), "utf8").split("\n")[0], "# kept-film");
      assert.equal(JSON.parse(fs.readFileSync(path.join(film, "package.json"), "utf8")).name, "kept-film");
    });
  });

  test("exits 1 for an unknown command", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(await runCliCommand(["node", "automovie", "unknown-command"], root), 1);
      assert.deepEqual(fs.readdirSync(root), []);
    });
  });
});

/** Every file below a directory, as sorted forward-slash relative paths. */
function listFiles(directory: string): string[] {
  return fs
    .readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry: fs.Dirent): boolean => entry.isFile())
    .map((entry: fs.Dirent): string =>
      path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    )
    .sort();
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-cli-")));
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
