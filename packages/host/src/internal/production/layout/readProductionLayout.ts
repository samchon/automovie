import * as fs from "node:fs";
import * as path from "node:path";

import { isProductionCheckPathWithin } from "../imports/isProductionCheckPathWithin";
import { readProductionSettings } from "../readProductionSettings";
import { DEFAULT_LAYOUT } from "./DEFAULT_LAYOUT";
import type { IProductionLayout } from "./IProductionLayout";
import { assertFolderName } from "./assertFolderName";

/**
 * Read where a production keeps its files, from `automovie.layout` in its
 * `package.json`:
 *
 * - `media`: films, layers, previews, reviews and stills;
 * - `cache`: everything the host can make again;
 * - `records`: acceptance records;
 * - `subjects` and `checks`: the modules commands load by default;
 * - `assets`: the module whose records a page server gives files by.
 *
 * Each is a path from the production's root that stays inside it, links
 * included. Without `cache`, frames and check receipts lie under `.cache`,
 * which a reinstall keeps, and the rest under `node_modules/.cache`, or under
 * `.cache` too when the production has no `node_modules` folder.
 *
 * @throws When a field is no such path, or `cache` holds media or records.
 */
export function readProductionLayout(root: string): IProductionLayout {
  const given: Readonly<Record<string, unknown>> = readFields(root);
  const fields: Record<Field, string> = {
    media: given.media === undefined
      ? DEFAULT_LAYOUT.media
      : admit(root, "media", given.media),
    records: given.records === undefined
      ? DEFAULT_LAYOUT.records
      : admit(root, "records", given.records),
    subjects: given.subjects === undefined
      ? DEFAULT_LAYOUT.subjects
      : admit(root, "subjects", given.subjects),
    checks: given.checks === undefined
      ? DEFAULT_LAYOUT.checks
      : admit(root, "checks", given.checks),
    assets: given.assets === undefined
      ? DEFAULT_LAYOUT.assets
      : admit(root, "assets", given.assets),
  };
  const cache: string | null =
    given.cache === undefined
      ? null
      : path.join(root, admit(root, "cache", given.cache));
  const media: string = path.join(root, fields.media);
  const records: string = path.join(root, fields.records);
  if (cache !== null)
    for (
      const [field, folder] of
      [["media", media], ["records", records]] as const
    )
      if (isProductionCheckPathWithin(cache, folder))
        throw new Error(
          `automovie.layout.${field} must lie outside automovie.layout.cache, which may be deleted at any time.`,
        );

  const kept: string = cache ?? path.join(root, ".cache", "automovie");
  const store: string =
    cache ??
    (fs.existsSync(path.join(root, "node_modules"))
      ? path.join(root, "node_modules", ".cache", "automovie")
      : kept);
  return {
    film: (name: string, delivery: string): string => {
      assertFolderName(name, "Subject");
      assertFolderName(delivery, "Delivery");
      return path.join(media, "automovie", name, delivery);
    },
    stills: (name: string): string => {
      assertFolderName(name, "Subject");
      return path.join(media, "capture", name);
    },
    reviews: path.join(media, "automovie", "review"),
    candidate: (output: string): string => {
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/u.test(output))
        throw new Error(
          `Candidate output ${JSON.stringify(output)} must be a file-safe output name.`,
        );
      assertFolderName(output, "Candidate output");
      const target: string = path.join(records, `${output}.candidate.json`);
      if (
        path.dirname(target) !== records ||
        !isProductionCheckPathWithin(records, target)
      )
        throw new Error(
          `Candidate output ${JSON.stringify(output)} must stay inside the records folder.`,
        );
      return target;
    },
    cache: (kind: string): string => path.join(store, kind),
    frames:
      cache === null
        ? path.join(root, ".cache", "render")
        : path.join(cache, "render"),
    receipts: path.join(kept, "check"),
    subjects: fields.subjects,
    checks: fields.checks,
    assets: fields.assets,
  };
}

/** The layout fields with a fixed default. */
type Field = "media" | "records" | "subjects" | "checks" | "assets";

/** The layout as written, with the names of its fields checked. */
function readFields(root: string): Readonly<Record<string, unknown>> {
  const { layout } = readProductionSettings(root);
  if (layout === undefined) return {};
  if (typeof layout !== "object" || layout === null || Array.isArray(layout))
    throw new Error("automovie.layout must be an object.");
  for (const field of Object.keys(layout))
    if (field !== "cache" && !Object.hasOwn(DEFAULT_LAYOUT, field))
      throw new Error(
        `automovie.layout.${field} is unknown; use ${[...Object.keys(DEFAULT_LAYOUT), "cache"].join(", ")}.`,
      );
  return layout as Readonly<Record<string, unknown>>;
}

/** Admit a path below the production, also after its links are resolved. */
function admit(root: string, field: Field | "cache", value: unknown): string {
  const refusal: string = `automovie.layout.${field} must be a path below the production`;
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    path.isAbsolute(value)
  )
    throw new Error(`${refusal}, such as "${field === "cache" ? ".cache/film" : DEFAULT_LAYOUT[field]}".`);
  const target: string = path.join(root, value);
  let existing: string = target;
  while (!fs.existsSync(existing) && existing !== path.dirname(existing))
    existing = path.dirname(existing);
  if (
    path.relative(root, target) === "" ||
    !isProductionCheckPathWithin(root, target) ||
    !isProductionCheckPathWithin(fs.realpathSync(root), fs.realpathSync(existing))
  )
    throw new Error(`${refusal}, not ${JSON.stringify(value)}.`);
  return value;
}
