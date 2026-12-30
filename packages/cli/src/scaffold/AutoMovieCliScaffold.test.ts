import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "vitest";
import { parse } from "yaml";

import { PACKAGE_ROOT } from "../internal/PACKAGE_ROOT";
import type { IScaffoldFile } from "../internal/scaffold/IScaffoldFile";
import { instructionNavigation } from "../internal/test/scaffold/instructionNavigation";
import { AutoMovieCliScaffold } from "./AutoMovieCliScaffold";

/**
 * Every relative Markdown link in the agents' instructions reaches a file, and
 * every heading anchor reaches a heading in the instruction tree a new
 * production receives.
 *
 * A link is read as `remark-validate-links` reads it: a URL with a scheme is
 * external, a query is dropped, an image's `#` is no anchor, and the rest
 * resolves from the page's folder. A heading's anchor is GitHub's,
 * `github-slugger` over the heading's text, numbered on repeats.
 *
 * Every SDK package a page names is one the installation's catalog offers.
 *
 * Scenarios:
 *
 * 1. The files `AutoMovieCliScaffold.create` returns for a production
 *    and for a workspace with one member production in a nested folder hold
 *    no broken link. Every installed skill page is reachable from `AGENTS.md`
 *    and no chain of links leads back to a page already on it.
 */
describe("AutoMovieCliScaffold.create", (): void => {
  const fixtures = {
    production: AutoMovieCliScaffold.create({ kind: "production", name: "links", title: "links" }),
    workspace: AutoMovieCliScaffold.create({ kind: "workspace", name: "links", title: "links" }),
  };

  test("offers every SDK package its pages name, and leaves no source note or token in them", (): void => {
    const { instructions }: { instructions: IScaffoldFile[] } = JSON.parse(
      fs.readFileSync(path.join(PACKAGE_ROOT, "generated/scaffold.json"), "utf8"),
    );
    for (const { source, target } of instructions)
      if (target.endsWith(".md"))
        assert.doesNotMatch(fs.readFileSync(path.join(PACKAGE_ROOT, source), "utf8"), /@reference\b/u, source);
    for (const kind of ["production", "workspace"] as const) {
      const files = fixtures[kind];
      const settings: { catalogs: { automovie: Record<string, string> } } =
        parse(files["pnpm-workspace.yaml"]!);
      const defects: string[] = [];
      for (const [file, text] of Object.entries(files)) {
        if (!file.endsWith(".md")) continue;
        for (const [name] of text.matchAll(/@automovie\/[a-z-]+/gu))
          if (!Object.hasOwn(settings.catalogs.automovie, name))
            defects.push(`${file}: ${name} is in no catalog`);
        if (/<!-- (?:Source:|@reference)|\{\{\w+\}\}/u.test(text))
          defects.push(`${file}: a source note or token remains`);
      }
      assert.deepEqual(defects, []);
    }
  });

  test("installs instructions with no broken link, unreachable page or cycle in a production", (): void => {
    assert.deepEqual(
      instructionNavigation(fixtures.production),
      [],
    );
  });

  test("installs instructions with no broken link, unreachable page or cycle in a workspace and its member", (): void => {
    const workspace: Record<string, string> = {
      ...fixtures.workspace,
    };
    const member: string = "ads/spring/member";
    for (const [file, text] of Object.entries(
      AutoMovieCliScaffold.create({
        kind: "workspace-production",
        name: "member",
        title: "member",
        member,
      }),
    ))
      workspace[`${member}/${file}`] = text;
    assert.deepEqual(instructionNavigation(workspace), []);
  });

  test("refuses an invalid package name or unsafe workspace member path", (): void => {
    for (const name of ["", "Bad Name", "../escape"])
      assert.throws(
        (): Record<string, string> =>
          AutoMovieCliScaffold.create({
            kind: "production",
            name,
            title: "demo",
          }),
        /npm refuses the package name/u,
      );
    for (const member of [
      "",
      "../outside",
      "ads/../outside",
      "a\\b",
      "/abs",
      "C:/abs",
      "ads//film",
      "ads/",
      ".",
      "con",
    ])
      assert.throws(
        (): Record<string, string> =>
          AutoMovieCliScaffold.create({
            kind: "workspace-production",
            name: "demo",
            title: "demo",
            member,
          }),
        /Invalid workspace member/u,
      );
  });
});

describe("AutoMovieCliScaffold.isInstruction", (): void => {
  test("recognizes AGENTS.md and paths under .agents/ while rejecting unrelated paths and near misses", (): void => {
    for (const owned of [
      "AGENTS.md",
      ".agents/automovie.json",
      ".agents/skills/motion/SKILL.md",
    ])
      assert.equal(AutoMovieCliScaffold.isInstruction(owned), true, owned);
    for (const project of [
      "package.json",
      "README.md",
      ".agents",
      "agents/x.md",
      "AGENTS.md.bak",
      "movies/.agents/x.md",
      "movies/AGENTS.md",
    ])
      assert.equal(AutoMovieCliScaffold.isInstruction(project), false, project);
  });
});

describe("AutoMovieCliScaffold.renderWorkspace", (): void => {
  test("refuses unsafe member paths when completing workspace settings", (): void => {
    const source: string = "packages:\n  - movies/*\n";
    for (const member of ["", "../outside", "a\\b", "/abs", "ads//film", "con"])
      assert.throws(
        (): string =>
          AutoMovieCliScaffold.renderWorkspace({
            type: "complete",
            directory: process.cwd(),
            source,
            member,
          }),
        /Invalid workspace member/u,
      );
  });
});

describe("AutoMovieCliScaffold.deriveProjectName", (): void => {
  test("names an installation from its folder alone and avoids taken names", (): void => {
    assert.equal(AutoMovieCliScaffold.deriveProjectName("films/My Film"), "my-film");
    assert.equal(
      AutoMovieCliScaffold.deriveProjectName(path.resolve("films", "장면") + path.sep),
      "jangmyeon",
    );
    assert.equal(
      AutoMovieCliScaffold.deriveProjectName("films/harbor", new Set(["harbor"])),
      "harbor-2",
    );
  });

  test("resolves the working directory's own name", (): void => {
    assert.equal(
      AutoMovieCliScaffold.deriveProjectName("."),
      AutoMovieCliScaffold.deriveProjectName(process.cwd()),
    );
  });
});
