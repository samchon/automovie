import { AutoMovieGeometryTypography } from "@automovie/geometry";
import type {
  IAutoMovieFontSource,
  IAutoMovieFontSourceAsset,
  IAutoMovieFontSourceEmbedded,
} from "@automovie/interface";

import type { IFindings } from "../diagnostics/IFindings";
import { filmFinding } from "../diagnostics/filmFinding";

/**
 * What is wrong with the fonts of a shot: ids without a visible character first,
 * then the records that font admission refuses. Every font stays in the view.
 *
 * Without a ledger the licence, use and bytes of a font file are unknown, which one
 * warning tells for all of them.
 */
export function fontFindings(
  fonts: readonly IAutoMovieFontSource[],
  ledger?: AutoMovieGeometryTypography.IFontSourceLedger,
): IFindings {
  const found: IFindings = { errors: [], warnings: [] };
  function refuse(
    segments: readonly (string | number)[],
    field: IField,
    expected: string,
    value: unknown,
  ): void {
    const [reason, fix] = ADVICE[field];
    found.errors.push(
      filmFinding("film.graphics", "presentation", ["fonts", ...segments], value, expected, reason, fix),
    );
  }
  const blanks: Set<string> = new Set();
  for (const [i, { id }] of fonts.entries()) {
    if (id.trim() || blanks.has(id)) continue;
    blanks.add(id);
    refuse([i, "id"], "id", "A unique font id", id);
  }
  AutoMovieGeometryTypography.validateFontSources(fonts, "", {
    push(_kind, path, expected, value): void {
      const [, index, field] = /^\[(\d+)\]\.(\w+)$/u.exec(path)!;
      refuse([Number(index), field!], field as IField, expected, value);
    },
  }, ledger);
  if (ledger !== undefined) return found;
  const files: string[] = fonts
    .filter(({ kind }): boolean => kind === "asset")
    .map(({ id }): string => id);
  if (files.length)
    found.warnings.push({
      ...filmFinding("film.graphics", "presentation", ["fonts"], files, "The asset records of the production",
        "No asset ledger reaches this shot, so the licence, use and bytes of these font files cannot be checked, and a film draws their text with the font of the system.",
        "Prepare the shot in a sequence whose `ledger` names the production and its asset records."),
      severity: "warning",
    });
  return found;
}

/** The fields of a font source that admission can refuse. */
type IField = Exclude<
  keyof IAutoMovieFontSourceAsset | keyof IAutoMovieFontSourceEmbedded,
  "kind"
>;

/** What follows from each refused field, and how to correct it. */
const ADVICE: Readonly<Record<IField, readonly [reason: string, fix: string]>> = {
  id: [
    "The font cannot be selected by id. The first font of this id is taken.",
    "Name each font once.",
  ],
  data: [
    "The bytes of the font cannot be read.",
    "Embed the font file as padded standard base64.",
  ],
  digest: [
    "The bytes of the font cannot be compared with those that were built.",
    "Write the SHA-256 of the decoded bytes behind sha256: in lowercase hexadecimal digits.",
  ],
  origin: [
    "Nothing tells how the font was built.",
    "Name the source file and function that build the font.",
  ],
  asset: [
    "The asset records do not admit this font file for the production.",
    "Record the file with its path, digest and licence, and with a font use of this id in the production.",
  ],
};
