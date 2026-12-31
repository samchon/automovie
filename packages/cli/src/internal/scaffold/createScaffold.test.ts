import assert from "node:assert/strict";
import { describe, test } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parse } from "yaml";

import { createScaffold } from "./createScaffold";
import { planScaffoldFiles } from "./planScaffoldFiles";

describe("createScaffold", (): void => {
  test("Verify emitted scaffold settings against independent workspace fixtures", () => {
    const member = createScaffold({
      kind: "workspace-production", member: "ads/spring/show", name: "spot", title: "Spot",
    });
    const config = JSON.parse(member["tsconfig.json"]!);
    assert.deepEqual(config.include, ["evidence.config.ts", "lint.config.ts", "vite.config.ts", "src", "test"]);
    assert.equal(config.compilerOptions.outDir, "lib");
    assert.equal(config.compilerOptions.rewriteRelativeImportExtensions, true);
    assert.doesNotMatch(member["evidence.config.ts"]!, /\brequireSatisfied\b/u);
    assert.match(member["PROJECT.md"]!, /\(\.\.\/\.\.\/\.\.\/\.agents\/skills\/production\/project-context\.md\)/u);
    assert.match(member["lint.config.ts"]!, /export default AutoMovieCliLint\.PRESET;/u);
    assert.deepEqual(
      [...member["evidence.config.ts"]!.matchAll(/"(!?src\/[^"]+)"/gu)].map((match) => match[1]),
      ["src/composition/scenes/**/*.ts", "!src/composition/scenes/catalog/**", "src/entities/**/*.ts"],
    );
    assert.equal(JSON.parse(member["package.json"]!).name, "spot");
    assert.equal(member["pnpm-workspace.yaml"], undefined);
  });

  /**
   * A package root whose instructions hold a source note between blank lines
   * and two shared-skill placeholders, one for a file and one for a folder;
   * whose production and workspace layers hold a `_gitignore` and a manifest
   * written with CRLF; and whose generated settings list no catalog entry.
   */
  const PACKAGE: Readonly<Record<string, string>> = {
    "package.json": `{"version":"1.2.3"}`,
    "generated/pnpm-workspace.json": `{"automovie":[],"catalogs":{},"allowBuilds":{}}`,
    "generated/skills/guide.md": "<!-- Source: SDK guide. -->\nguide {{name}}\n",
    "generated/skills/prompting/SKILL.md": "prompting\n",
    "generated/skills/prompting/sub/page.md": "page\n",
    "scaffold/instructions/AGENTS.md":
      "# {{name}}\r\n\r\n<!-- Source: SDK manual. -->\r\n\r\nSee {{skills}}/guide.md.\r\n",
    "scaffold/instructions/.agents/skills/$guide.md": "",
    "scaffold/instructions/.agents/skills/$prompting": "",
    "scaffold/production/_gitignore": "node_modules\n",
    "scaffold/production/README.md":
      "<!-- @reference kept -->\n# {{title}}\n{{skills}}\n",
    "scaffold/production/package.json": `{"name":"{{name}}"}\r\n`,
    "scaffold/workspace/_gitignore": "lib\n",
    "scaffold/workspace/package.json": `{"name":"{{name}}"}\r\n`,
  };

  /** Run `body` on a fresh copy of `PACKAGE` plus `extra`, then remove it. */
  function withPackage(
    extra: Readonly<Record<string, string>>,
    body: (root: string) => void,
  ): void {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-create-scaffold-"),
    );
    try {
      const authored: Readonly<Record<string, string>> = { ...PACKAGE, ...extra };
      const below = (folder: string): string[] =>
        Object.keys(authored)
          .filter((file: string): boolean => file.startsWith(folder))
          .map((file: string): string => file.slice(folder.length));
      const files: Readonly<Record<string, string>> = {
        ...authored,
        "generated/scaffold.json": JSON.stringify(
          planScaffoldFiles(below("scaffold/"), below("generated/skills/")),
        ),
      };
      for (const [file, content] of Object.entries(files)) {
        const full: string = path.join(root, ...file.split("/"));
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content);
      }
      body(root);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  test("assembles a production from its instructions, shared skills and production layer", (): void => {
    withPackage({}, (root: string): void => {
      const files: Record<string, string> = createScaffold(
        { kind: "production", name: "film", title: "비 오는 날" },
        root,
      );
      // Files are listed in code-unit order: ".agents" < "AGENTS.md",
      // "README.md" < "_gitignore" < "package.json".
      assert.deepEqual(Object.keys(files), [
        ".agents/skills/guide.md",
        ".agents/skills/prompting/SKILL.md",
        ".agents/skills/prompting/sub/page.md",
        "AGENTS.md",
        "README.md",
        ".gitignore",
        "package.json",
        "pnpm-workspace.yaml",
      ]);
      // The instruction note goes with one of its blank lines; the production
      // layer's note stays; CRLF becomes LF.
      assert.equal(files["AGENTS.md"], "# film\n\nSee .agents/skills/guide.md.\n");
      assert.equal(files[".agents/skills/guide.md"], "guide film\n");
      assert.equal(
        files["README.md"],
        "<!-- @reference kept -->\n# 비 오는 날\n.agents/skills\n",
      );
      assert.equal(files[".gitignore"], "node_modules\n");
      assert.equal(files["package.json"], `{"name":"film"}\n`);
      assert.equal(parse(files["pnpm-workspace.yaml"] ?? "").packages, undefined);
    });
  });

  test("gives a workspace member no instructions or settings, and the root's skills", (): void => {
    withPackage({}, (root: string): void => {
      // Replacement-like text in the title stays literal.
      const files: Record<string, string> = createScaffold(
        {
          kind: "workspace-production",
          name: "film",
          title: "$&-{{skills}}",
          member: "ads/film",
        },
        root,
      );
      assert.deepEqual(Object.keys(files), [
        "README.md",
        ".gitignore",
        "package.json",
      ]);
      assert.equal(
        files["README.md"],
        "<!-- @reference kept -->\n# $&-{{skills}}\n../../.agents/skills\n",
      );
      assert.equal(files["package.json"], `{"name":"film"}\n`);
    });
  });

  test("assembles a workspace root from its instructions and workspace layer", (): void => {
    withPackage({}, (root: string): void => {
      const files: Record<string, string> = createScaffold(
        { kind: "workspace", name: "studio", title: "studio" },
        root,
      );
      assert.deepEqual(Object.keys(files), [
        ".agents/skills/guide.md",
        ".agents/skills/prompting/SKILL.md",
        ".agents/skills/prompting/sub/page.md",
        "AGENTS.md",
        ".gitignore",
        "package.json",
        "pnpm-workspace.yaml",
      ]);
      assert.equal(files[".gitignore"], "lib\n");

    });
  });

  test("refuses two layers that write the same file", (): void => {
    withPackage(
      { "scaffold/production/AGENTS.md": "production\n" },
      (root: string): void => {
        assert.throws(
          (): Record<string, string> =>
            createScaffold({ kind: "production", name: "film", title: "film" }, root),
          /scaffold sources collide at "AGENTS\.md"/u,
        );
      },
    );
  });

  test("normalizes lone carriage returns to LF", (): void => {
    withPackage(
      { "scaffold/production/notes.txt": "line1\rline2\r\nline3\r" },
      (root: string): void => {
        const files: Record<string, string> = createScaffold(
          { kind: "production", name: "film", title: "film" },
          root,
        );
        assert.equal(files["notes.txt"], "line1\nline2\nline3\n");
      },
    );
  });
});
