import { slug } from "github-slugger";
import type { Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString as markdownText } from "mdast-util-to-string";
import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "vitest";
import { parse } from "yaml";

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
 * Check the packages the motion and custom model pages name against the
 * consuming manifest and its root catalog, and that those pages enter a package
 * guide at its installed `AGENTS.md`.
 *
 * Scenarios:
 *
 * 1. The files `AutoMovieCliScaffold.create` returns for a production
 *    and for a workspace with one member production in a nested folder hold
 *    no broken link. Every installed skill page is reachable from `AGENTS.md`
 *    and no chain of links leads back to a page already on it.
 */
describe("AutoMovieCliScaffold.create", (): void => {
  test("resolves production SDK dependencies and motion guidance in both layouts", (): void => {
    for (const kind of ["production", "workspace"] as const) {
      const files: Record<string, string> = AutoMovieCliScaffold.create({
        kind,
        name: "portable",
        title: "portable",
      });
      const { catalogs }: {
        catalogs: {
          automovie: Record<string, string>;
          default: Record<string, string>;
        };
      } =
        parse(files["pnpm-workspace.yaml"]!);
      const sdk: Record<string, string> = catalogs.automovie;
      assert.ok(sdk["@automovie/compiler"]);
      assert.equal(sdk["@automovie/interface"], sdk["@automovie/compiler"]);
      assert.equal(sdk["@automovie/exchange"], sdk["@automovie/compiler"]);
      const production: Record<string, string> = kind === "production"
        ? files
        : AutoMovieCliScaffold.create({
            kind: "workspace-production",
            name: "film",
            title: "film",
            member: "film",
          });
      const manifest: {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      } = JSON.parse(production["package.json"]!);
      assert.equal(manifest.dependencies?.["@automovie/compiler"], "catalog:automovie");
      assert.equal(manifest.devDependencies?.["@automovie/compiler"], undefined);
      assert.equal(manifest.dependencies?.["@automovie/exchange"], "catalog:automovie");
      assert.equal(manifest.devDependencies?.["@automovie/exchange"], undefined);
      const skill: string = ".agents/skills/motion/";
      const model: string = ".agents/skills/3d-modeling/custom-models.md";
      const entry: string = files[`${skill}SKILL.md`]!;
      for (const page of ["passage", "examples", "custom-actions", "playback", "shot"])
        assert.ok(entry.includes(`](${page}.md)`), page);
      const passage: string = files[`${skill}passage.md`]!;
      assert.match(passage, /\]\(\.\.\/development\/sdk\.md\)/u);
      assert.match(passage, /\]\(\.\.\/3d-modeling\/archetypes\.md\)/u);
      assert.match(
        files[`${skill}custom-actions.md`]!,
        /node_modules\/@automovie\/motions\/AGENTS\.md/u,
      );
      assert.match(
        files[model]!,
        /node_modules\/@automovie\/archetypes\/AGENTS\.md/u,
      );
      assert.equal(manifest.dependencies?.three, "catalog:");
      assert.ok(catalogs.default.three);
      const packages: Set<string> = new Set();
      for (const [file, text] of Object.entries(files)) {
        if (!file.startsWith(skill) && file !== model) continue;
        assert.ok(file.endsWith(".md"), file);
        for (const match of text.matchAll(/@automovie\/[a-z-]+/gu))
          packages.add(match[0]);
        assert.doesNotMatch(
          text,
          /@reference|packages\/(?:motions|archetypes)\/|@automovie\/[a-z-]+\/(?:src|lib|internal|\.agents)\/|\{\{(?:name|skills)\}\}/u,
          file,
        );
      }
      for (const name of ["motions", "interface", "archetypes"])
        assert.ok(packages.has(`@automovie/${name}`), name);
      for (const name of packages) {
        assert.equal(manifest.dependencies?.[name], "catalog:automovie", name);
        assert.equal(sdk[name], sdk["@automovie/compiler"], name);
      }
    }
  });

  test("installs instructions with no broken link, unreachable page or cycle in a production", (): void => {
    assert.deepEqual(
      instructionNavigation(
        AutoMovieCliScaffold.create({ kind: "production", name: "links", title: "links" }),
      ),
      [],
    );
  });

  test("installs instructions with no broken link, unreachable page or cycle in a workspace and its member", (): void => {
    const workspace: Record<string, string> = {
      ...AutoMovieCliScaffold.create({ kind: "workspace", name: "links", title: "links" }),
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
});

/** A tree of instruction files, with `/`-separated paths from its root. */
interface ITree {
  /** The Markdown pages whose links are checked. */
  pages: string[];

  /** A file's text, or `undefined` when the tree holds no such file. */
  read(file: string): string | undefined;

  /** Whether the tree holds this file or folder. */
  exists(target: string): boolean;
}

/** A link that does not reach its file or heading. */
interface IBroken {
  /** The page holding the link. */
  page: string;

  /** The link's line in that page, from 1. */
  line: number;

  /** The link's destination as written. */
  url: string;

  /** What the destination lacks. */
  reason: "missing file" | "missing heading" | "outside the tree";
}

/** Report broken links, cycles and unindexed pages in one installed tree. */
function instructionNavigation(files: Record<string, string>): string[] {
  const tree: ITree = mapTree(files);
  const graph: Map<string, Set<string>> = new Map(
    tree.pages
      .filter(
        (page: string): boolean =>
          page === "AGENTS.md" || page.startsWith(".agents/skills/"),
      )
      .map((page: string): [string, Set<string>] => [page, new Set()]),
  );
  return [
    ...broken(tree, graph).map(
      (link: IBroken): string =>
        `${link.page}:${link.line} ${link.url} (${link.reason})`,
    ),
    ...navigationDefects(graph),
  ];
}

/** Trace instruction links in order and report cycles and unreachable pages. */
function navigationDefects(
  graph: ReadonlyMap<string, ReadonlySet<string>>,
): string[] {
  const seen: Set<string> = new Set();
  const active: string[] = [];
  const defects: string[] = [];
  function walk(page: string): void {
    const cycle: number = active.indexOf(page);
    if (cycle !== -1) {
      defects.push(`Cycle: ${[...active.slice(cycle), page].join(" -> ")}`);
      return;
    }
    if (seen.has(page)) return;
    seen.add(page);
    active.push(page);
    for (const target of graph.get(page) ?? []) walk(target);
    active.pop();
  }
  if (graph.has("AGENTS.md")) walk("AGENTS.md");
  else defects.push("Missing AGENTS.md");
  for (const page of graph.keys())
    if (!seen.has(page)) defects.push(`Unreachable from AGENTS.md: ${page}`);
  return defects;
}

/** A tree over a `{ path: text }` file map, such as a scaffold's. */
function mapTree(files: Record<string, string>): ITree {
  const folders: Set<string> = new Set();
  for (const file of Object.keys(files))
    for (
      let folder: string = path.posix.dirname(file);
      folder !== ".";
      folder = path.posix.dirname(folder)
    )
      folders.add(folder);
  return {
    pages: Object.keys(files).filter((file: string): boolean =>
      file.endsWith(".md"),
    ),
    read: (file: string): string | undefined =>
      Object.hasOwn(files, file) ? files[file] : undefined,
    exists: (target: string): boolean => {
      const trimmed: string = target.replace(/\/+$/u, "");
      return (
        Object.hasOwn(files, trimmed) ||
        folders.has(trimmed) ||
        trimmed === ""
      );
    },
  };
}

/**
 * Every link of every page that does not reach its file or heading.
 *
 * Ported from `remark-validate-links` 13.1.0
 * (remarkjs/remark-validate-links@22799a03c5412aab5dd24e70158b1b71ff6ac971,
 * `lib/index.js`: the `visit` over each tree, `urlToPath` and `normalize`),
 * reduced to relative files.
 */
function broken(tree: ITree, graph: Map<string, Set<string>>): IBroken[] {
  const parsed: Map<string, Root> = new Map();
  const parse = (page: string): Root | undefined => {
    let root: Root | undefined = parsed.get(page);
    if (root === undefined) {
      const text: string | undefined = tree.read(page);
      if (text === undefined) return undefined;
      root = fromMarkdown(text);
      parsed.set(page, root);
    }
    return root;
  };
  const headings: Map<string, Set<string>> = new Map();
  const anchors = (page: string): Set<string> => {
    const known: Set<string> | undefined = headings.get(page);
    if (known !== undefined) return known;
    const ids: Set<string> = new Set();
    const unique: (text: string) => string = slugger();
    const root: Root | undefined = parse(page);
    if (root !== undefined)
      visit(root, (node: Nodes): void => {
        if (node.type === "heading")
          ids.add(
            unique(
              markdownText(node, {
                includeHtml: false,
                includeImageAlt: false,
              }),
            ),
          );
      });
    headings.set(page, ids);
    return ids;
  };

  const found: IBroken[] = [];
  for (const page of tree.pages) {
    const root: Root | undefined = parse(page);
    if (root === undefined) continue;
    const references: Set<string> = new Set();
    visit(root, (node: Nodes): void => {
      if (node.type === "linkReference") references.add(node.identifier);
    });
    visit(root, (node: Nodes): void => {
      if (!("url" in node) || node.url.length === 0) return;
      const reason: IBroken["reason"] | null = follow(
        tree,
        page,
        node.url,
        node.type === "image",
        anchors,
        node.type === "link" ||
          (node.type === "definition" && references.has(node.identifier))
          ? graph
          : undefined,
      );
      if (reason !== null)
        found.push({
          page,
          line: node.position?.start.line ?? 0,
          url: node.url,
          reason,
        });
    });
  }
  return found;
}

/**
 * Why a link from a page does not arrive, or `null` when it does or leaves
 * for another site.
 */
function follow(
  tree: ITree,
  page: string,
  url: string,
  image: boolean,
  anchors: (page: string) => Set<string>,
  graph: Map<string, Set<string>> | undefined,
): IBroken["reason"] | null {
  if (/^[a-z][a-z\d+.-]*:/iu.test(url) || url.startsWith("//")) return null;

  // Drop a query, but keep a `?` inside the anchor.
  let value: string = url;
  let sign: number = value.indexOf("#");
  const question: number = value.indexOf("?");
  if (question !== -1 && (sign === -1 || sign > question)) {
    value = value.slice(0, question) + (sign === -1 ? "" : value.slice(sign));
    sign = value.indexOf("#");
  }
  // An image's `#` is its own metadata, not a heading.
  if (sign !== -1 && image) {
    value = value.slice(0, sign);
    sign = -1;
  }

  const file: string = decodeURIComponent(
    sign === -1 ? value : value.slice(0, sign),
  );
  const target: string =
    file.length === 0
      ? page
      : file.startsWith("/")
        ? path.posix.normalize(file.slice(1))
        : path.posix.join(path.posix.dirname(page), file);
  if (target === ".." || target.startsWith("../")) return "outside the tree";
  if (!tree.exists(target)) return "missing file";
  if (!image && target !== page && graph?.has(target))
    graph.get(page)?.add(target);
  if (sign === -1 || !target.endsWith(".md")) return null;
  return anchors(target).has(value.slice(sign + 1).toLowerCase())
    ? null
    : "missing heading";
}

/**
 * GitHub's anchors for one page's headings, in order: each repeat of a slug
 * gets the next `-<n>`. Ported from `BananaSlug.slug` in `github-slugger`
 * (Flet/github-slugger@3461c4350868329c8530904d170358bca1d31448,
 * `index.js`).
 */
function slugger(): (text: string) => string {
  const occurrences: Map<string, number> = new Map();
  return (text: string): string => {
    const original: string = slug(text);
    let result: string = original;
    while (occurrences.has(result)) {
      const count: number = occurrences.get(original)! + 1;
      occurrences.set(original, count);
      result = `${original}-${count}`;
    }
    occurrences.set(result, 0);
    return result;
  };
}

/** Call `enter` on a node and every node below it, in document order. */
function visit(node: Nodes, enter: (node: Nodes) => void): void {
  enter(node);
  if ("children" in node)
    for (const child of node.children) visit(child, enter);
}
