import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieCliScaffoldProps } from "../../scaffold/IAutoMovieCliScaffoldProps";
import { SCAFFOLD_PACKAGE_ROOT } from "./SCAFFOLD_PACKAGE_ROOT";
import { assertPackageName } from "./assertPackageName";
import { listFiles } from "./listFiles";
import { removeMarkdownReferences } from "./removeMarkdownReferences";
import { renderScaffoldWorkspace } from "./renderScaffoldWorkspace";
import { sharedSkillPath } from "./sharedSkillPath";

/** Assemble the shipped scaffold texts for the requested installation. */
export function createScaffold(
  props: IAutoMovieCliScaffoldProps,
  packageRoot: string = SCAFFOLD_PACKAGE_ROOT,
): Record<string, string> {
  const tokens: Readonly<Record<string, string>> = {
    name: assertPackageName(props.name),
    title: props.title,
    skills:
      props.kind === "workspace-production"
        ? path.posix.relative(`/${props.member}`, "/.agents/skills")
        : ".agents/skills",
  };
  const files: Record<string, string> = Object.create(null) as Record<
    string,
    string
  >;
  function add(relative: string, content: string): void {
    if (relative in files)
      throw new Error(`scaffold sources collide at "${relative}"`);
    files[relative] = content
      .replace(/\r\n?/gu, "\n")
      .replaceAll(
        /\{\{(name|title|skills)\}\}/gu,
        (_match: string, token: string): string => tokens[token]!,
      );
  }

  if (props.kind !== "workspace-production")
    readLayer(packageRoot, "instructions", add);
  readLayer(
    packageRoot,
    props.kind === "workspace" ? "workspace" : "production",
    add,
  );
  if (props.kind !== "workspace-production")
    add(
      "pnpm-workspace.yaml",
      renderScaffoldWorkspace({ type: "create", kind: props.kind }, packageRoot),
    );
  return files;
}

/**
 * Pass every file of one scaffold layer to `add`, expanding shared-skill
 * placeholders and renaming the root `_gitignore`.
 */
function readLayer(
  packageRoot: string,
  layer: "instructions" | "production" | "workspace",
  add: (relative: string, content: string) => void,
): void {
  const root: string = path.join(packageRoot, "scaffold", layer);

  /**
   * Read a layer file, without the authored `@reference` notes of instruction
   * Markdown.
   */
  function read(file: string): string {
    const text: string = fs.readFileSync(file, "utf8");
    return layer === "instructions" && file.endsWith(".md")
      ? removeMarkdownReferences(text)
      : text;
  }

  for (const relative of listFiles(root)) {
    const shared: string | null = sharedSkillPath(relative);
    if (shared === null) {
      add(
        relative === "_gitignore" ? ".gitignore" : toPosix(relative),
        read(path.join(root, relative)),
      );
      continue;
    }
    const item: string = path.join(packageRoot, "generated", "skills", shared);
    const target: string = `.agents/skills/${shared}`;
    if (fs.statSync(item).isDirectory())
      for (const file of listFiles(item))
        add(`${target}/${toPosix(file)}`, read(path.join(item, file)));
    else add(target, read(item));
  }
}

/**
 * Spell a platform-relative path with the forward slashes scaffold keys use.
 */
function toPosix(relative: string): string {
  return relative.split(path.sep).join("/");
}
