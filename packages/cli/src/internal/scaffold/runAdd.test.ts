import assert from "node:assert/strict";
import * as fs from "node:fs";
import filesystem from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";
import { parse } from "yaml";

import { runAdd } from "./runAdd";
import { writeScaffold } from "./writeScaffold";

describe("runAdd", (): void => {
  test("reads an unchanged workspace once per add and keeps its member patterns", () => {
    withWorkspace((root) => {
      runAdd({ command: "add", directory: "films/rain", force: false }, root);
      const file = path.join(root, "pnpm-workspace.yaml");
      for (const size of [8, 16]) {
        const read = vi.spyOn(filesystem, "readFileSync");
        syncBuiltinESMExports();
        try {
          for (let i = 0; i < size; ++i)
            runAdd({ command: "add", directory: "films/rain", force: true }, root);
          assert.equal(read.mock.calls.filter(([name]) => name === file).length, size);
        } finally {
          read.mockRestore();
          syncBuiltinESMExports();
        }
        assert.deepEqual(readPatterns(root), ["films/*"]);
        assert.equal(readManifestName(path.join(root, "films/rain")), "rain");
      }
    });
  });

  test("places members anywhere, lists each once and names them apart", (): void => {
    withWorkspace((root: string): void => {
      for (const directory of ["장면", "ads/spring/장면", "films/rain"])
        runAdd({ command: "add", directory, force: false }, root);
      assert.deepEqual(readPatterns(root), ["films/*", "장면", "ads/spring/장면"]);
      assert.deepEqual(
        ["장면", "ads/spring/장면", "films/rain"].map(
          (member: string): string => readManifestName(path.join(root, member)),
        ),
        ["jangmyeon", "jangmyeon-2", "rain"],
      );
      assert.equal(readTitle(path.join(root, "장면")), "# 장면");
    });
  });

  test("links a member to the root's skills from its own depth", (): void => {
    withWorkspace((root: string): void => {
      for (const directory of ["rain", "a/b/c/d"]) {
        runAdd({ command: "add", directory, force: false }, root);
        const folder: string = path.join(root, directory);
        const link: string | undefined = /\]\((.*?)\/production\//u.exec(
          fs.readFileSync(path.join(folder, "PROJECT.md"), "utf8"),
        )?.[1];
        assert.ok(link);
        assert.equal(
          path.resolve(folder, link),
          path.join(root, ".agents", "skills"),
        );
      }
    });
  });

  test("keeps an existing member's name and every file it holds", (): void => {
    withWorkspace((root: string): void => {
      const film: string = path.join(root, "films", "rain");
      fs.mkdirSync(film, { recursive: true });
      fs.writeFileSync(path.join(film, "package.json"), `{"name":"kept"}`);
      runAdd({ command: "add", directory: "films/rain", force: true }, root);
      assert.equal(readManifestName(film), "kept");
      assert.equal(readTitle(film), "# rain");
    });
  });

  test("refuses an excluded folder before writing anything", (): void => {
    withWorkspace((root: string): void => {
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const source: string = "packages:\n  - films/*\n  - '!films/old'\n";
      fs.writeFileSync(file, source);
      assert.throws(
        (): string => runAdd({ command: "add", directory: "films/old", force: false }, root),
        /excludes films\/old/u,
      );
      assert.equal(fs.readFileSync(file, "utf8"), source);
      assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);
    });
  });

  test("refuses add inside a standalone production without modifying pnpm-workspace.yaml", (): void => {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-add-standalone-")),
    );
    try {
      writeScaffold(
        root,
        { kind: "production", name: "solo-film", title: "solo film" },
        false,
      );
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const before: string = fs.readFileSync(file, "utf8");
      assert.throws(
        (): string => runAdd({ command: "add", directory: "movies/two", force: false }, root),
        /declares no packages list/u,
      );
      assert.equal(fs.readFileSync(file, "utf8"), before);
      assert.equal(fs.existsSync(path.join(root, "movies")), false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("refuses add --force targeting an existing regular file before updating pnpm-workspace.yaml", (): void => {
    withWorkspace((root: string): void => {
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const before: string = fs.readFileSync(file, "utf8");
      const notes: string = path.join(root, "notes.txt");
      fs.writeFileSync(notes, "keep");
      assert.throws(
        (): string => runAdd({ command: "add", directory: "notes.txt", force: true }, root),
        /not a directory/u,
      );
      assert.equal(fs.readFileSync(file, "utf8"), before);
      assert.equal(fs.readFileSync(notes, "utf8"), "keep");
    });
  });

  test("refuses add over a damaged pnpm-workspace.yaml and names the file", (): void => {
    withWorkspace((root: string): void => {
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const broken: string = "packages: [\n";
      fs.writeFileSync(file, broken);
      assert.throws(
        (): string => runAdd({ command: "add", directory: "films/rain", force: false }, root),
        /pnpm-workspace\.yaml/u,
      );
      assert.equal(fs.readFileSync(file, "utf8"), broken);
      assert.equal(fs.existsSync(path.join(root, "films")), false);
    });
  });
});

/** The member patterns the workspace file lists. */
function readPatterns(root: string): unknown {
  return parse(fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"))
    .packages;
}

/** The package name in a folder's `package.json`. */
function readManifestName(directory: string): string {
  return JSON.parse(
    fs.readFileSync(path.join(directory, "package.json"), "utf8"),
  ).name;
}

/** The first line of a folder's README. */
function readTitle(directory: string): string | undefined {
  return fs
    .readFileSync(path.join(directory, "README.md"), "utf8")
    .split("\n")[0];
}

/** Run with a workspace whose members live under `films/`, then remove it. */
function withWorkspace(run: (root: string) => void): void {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-add-")),
  );
  try {
    fs.writeFileSync(
      path.join(root, "pnpm-workspace.yaml"),
      "packages:\n  - films/*\n",
    );
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
