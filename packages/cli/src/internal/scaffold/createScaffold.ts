import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieCliScaffoldProps } from "../../scaffold/IAutoMovieCliScaffoldProps";
import { PACKAGE_ROOT } from "../PACKAGE_ROOT";
import type { IScaffoldFile } from "./IScaffoldFile";
import type { ScaffoldLayer } from "./ScaffoldLayer";
import { assertMemberPath } from "./assertMemberPath";
import { assertPackageName } from "./assertPackageName";
import { removeMarkdownReferences } from "./removeMarkdownReferences";
import { renderScaffoldWorkspace } from "./renderScaffoldWorkspace";

/** Assemble the shipped scaffold texts for the requested installation. */
export function createScaffold(
  props: IAutoMovieCliScaffoldProps,
  packageRoot: string = PACKAGE_ROOT,
): Record<string, string> {
  const member: string | undefined =
    props.kind === "workspace-production"
      ? assertMemberPath(props.member)
      : undefined;
  const tokens: Readonly<Record<string, string>> = {
    name: assertPackageName(props.name),
    title: props.title,
    skills:
      member !== undefined
        ? path.posix.relative(`/${member}`, "/.agents/skills")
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

  const layers: Readonly<Record<ScaffoldLayer, readonly IScaffoldFile[]>> =
    JSON.parse(
      fs.readFileSync(
        path.join(packageRoot, "generated", "scaffold.json"),
        "utf8",
      ),
    );
  // Keep maintainer source notes out of installed instructions.
  if (props.kind !== "workspace-production")
    for (const { source, target } of layers.instructions) {
      const text: string = fs.readFileSync(
        path.join(packageRoot, source),
        "utf8",
      );
      add(
        target,
        target.endsWith(".md") ? removeMarkdownReferences(text) : text,
      );
    }
  for (const { source, target } of layers[
    props.kind === "workspace" ? "workspace" : "production"
  ])
    add(target, fs.readFileSync(path.join(packageRoot, source), "utf8"));
  if (props.kind !== "workspace-production")
    add(
      "pnpm-workspace.yaml",
      renderScaffoldWorkspace({ type: "create", kind: props.kind }, packageRoot),
    );
  return files;
}
