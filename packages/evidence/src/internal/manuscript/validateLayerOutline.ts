import fs from "node:fs";
import path from "node:path";

import { compareReadingOrder } from "../selection/compareReadingOrder";
import { selectFiles } from "../selection/selectFiles";
import type { IMarkdownHeading } from "./IMarkdownHeading";
import type { IStoryLayer } from "./IStoryLayer";
import { layerEntryAnchor } from "./layerEntryAnchor";
import { readHeadings } from "./readHeadings";

/**
 * Checks that a layer's outline names every file of the layer once.
 *
 * Entry anchors encode the relative file path and entry labels equal the H1.
 * Numbered files and folders of one folder must appear in ascending order with
 * distinct numbers. Others have no order of their own, so the outline gives
 * them one. A file directly in the layer's folder without a number may be left
 * out.
 *
 * This checks the authored layout, not evidence rows: the graph owns citation
 * cardinality and the semantic reviewer owns whether grouping and explanations
 * work.
 *
 * @throws With the outline's path and the first entry or file that differs.
 */
export function validateLayerOutline(
  location: string,
  layer: IStoryLayer,
  outline: string,
): void {
  const root: string = path.join(location, layer.root);
  const target: string = path.join(root, outline);
  if (!fs.existsSync(target))
    throw new Error(`${target}: ${layer.name} outline is required.`);
  const files: Map<string, string> = new Map();
  for (const file of selectFiles(root, layer.files)) {
    const anchor: string = layerEntryAnchor(file);
    const existing: string | undefined = files.get(anchor);
    if (existing !== undefined)
      throw new Error(
        `${target}: ${existing} and ${file} share the outline anchor #${anchor}; rename one so every file has a unique anchor.`,
      );
    files.set(anchor, file);
  }
  const listed: string[] = readEntries(target).map(
    (entry: IMarkdownHeading): string => {
      const file: string | undefined = files.get(entry.anchor ?? "");
      if (file === undefined)
        throw new Error(
          `${target}: the entry ${JSON.stringify(entry.title)} names no ${layer.name} file with its anchor ${entry.anchor ?? "(none)"}.`,
        );
      if (readTitle(path.join(root, file)) !== entry.title)
        throw new Error(
          `${target}: ${file} entry title must equal its single H1.`,
        );
      return file;
    },
  );
  const listedSet: ReadonlySet<string> = new Set(listed);
  let missing: string | undefined;
  for (const file of files.values())
    if (!listedSet.has(file) && (file.includes("/") || NUMBERED_NAME.test(file))) {
      missing = file;
      break;
    }
  if (missing !== undefined || listedSet.size !== listed.length)
    throw new Error(
      `${target}: outline entries must name every file once${missing === undefined ? "" : `, and ${missing} has none`}.`,
    );
  assertNumberOrder(target, listed);
}

/** Read the outline's H3 entries, each inside an H2 part. */
function readEntries(target: string): IMarkdownHeading[] {
  const headings: IMarkdownHeading[] = readHeadings(
    fs.readFileSync(target, "utf8"),
  );
  if (
    headings[0]?.depth !== 1 ||
    headings.filter(({ depth }): boolean => depth === 1).length !== 1
  )
    throw new Error(`${target}: the outline must start with one H1.`);
  headings.slice(1).forEach(({ depth }, index: number): void => {
    if (depth > 3)
      throw new Error(
        `${target}: outline structure uses H2 parts and H3 file entries.`,
      );
    if (depth === 3 && index === 0)
      throw new Error(`${target}: an outline entry needs an H2 part.`);
    if (depth === 2 && headings[index + 2]?.depth !== 3)
      throw new Error(`${target}: an outline part is empty.`);
  });
  if (headings.length === 1)
    throw new Error(`${target}: an outline part is empty.`);
  return headings.filter(({ depth }): boolean => depth === 3);
}

/** Read a file's title, or nothing when it does not start with one H1. */
function readTitle(file: string): string | undefined {
  const headings: IMarkdownHeading[] = readHeadings(
    fs.readFileSync(file, "utf8"),
  );
  return headings[0]?.depth === 1 &&
    headings.filter(({ depth }): boolean => depth === 1).length === 1
    ? headings[0].title
    : undefined;
}

/** Refuse numbered names that repeat a number or run backwards. */
function assertNumberOrder(target: string, listed: readonly string[]): void {
  const latest: Map<string, string> = new Map();
  for (const file of listed) {
    const names: string[] = file.split("/");
    names.forEach((name: string, depth: number): void => {
      if (!NUMBERED_NAME.test(name)) return;
      const folder: string = names.slice(0, depth).join("/");
      const before: string | undefined = latest.get(folder);
      if (
        before !== undefined &&
        before !== name &&
        (Number.parseInt(before, 10) === Number.parseInt(name, 10) ||
          compareReadingOrder(before, name) > 0)
      )
        throw new Error(
          `${target}: ${before} comes before ${name} in ${folder === "" ? "the layer" : folder}. Numbered names need distinct numbers in ascending order.`,
        );
      latest.set(folder, name);
    });
  }
}

const NUMBERED_NAME: RegExp = /^\d+-/u;
