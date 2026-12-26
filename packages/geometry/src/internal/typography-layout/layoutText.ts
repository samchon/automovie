import type {
  IAutoMovieConstraintError,
  IAutoMovieLayoutText,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFontFace } from "./IFontFace";
import { breakTextLines } from "./breakTextLines";
import { codePointName } from "./codePointName";
import { composeMarks } from "./composeMarks";
import { fontFaces } from "./fontFaces";
import { needsShaping } from "./needsShaping";

/**
 * Set a text in its box, one glyph for each code point from left to right.
 *
 * Text that does not fit is set past the box, and a code point that no font maps
 * is left out, each with a finding. Only a size, box or alignment without
 * meaning gives no layout.
 */
export function layoutText(
  props: IAutoMovieLayoutText.IProps,
): IAutoMovieResult<
  IAutoMovieLayoutText.IResult,
  IAutoMovieConstraintError,
  IAutoMovieLayoutText.IResult | null
> {
  function finding(
    kind: "range" | "type",
    field: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): IAutoMovieConstraintError {
    return {
      domain: "constraint",
      kind,
      severity: "error",
      path: `$input.${field}`,
      value,
      expected,
      reason,
      fix,
    };
  }
  const errors: IAutoMovieConstraintError[] = [];
  const { font, box }: IAutoMovieLayoutText.IProps = props;
  const lineHeight: number = props.lineHeight ?? 1;
  const align: "start" | "center" | "end" = props.align ?? "start";
  for (const [field, label, value] of [
    ["size", "text size", props.size],
    ["box.width", "box width", box.width],
    ["box.height", "box height", box.height],
    ["lineHeight", "line height", lineHeight],
  ] as const)
    if (!Number.isFinite(value) || value <= 0)
      errors.push(finding("range", field, value, `A positive ${label}`,
        `Text ${label} must be positive, not ${value}`,
        `Use a positive ${label}.`));
  if (align !== "start" && align !== "center" && align !== "end")
    errors.push(finding("type", "align", align, "Start, center or end",
      `Text align must be start, center or end, not ${String(align)}`,
      "Choose one of the declared text alignments.",
    ));
  if (errors.length !== 0) return { success: false, value: null, errors };

  if (needsShaping(props.text))
    errors.push(finding("type", "text", props.text,
      "A writing that needs no shaping",
      "The text has letters that join, run from right to left or carry separate marks; each is set as its own glyph from left to right",
      "Draw this text as a layer of a surface graphic, where the browser shapes it in the same font, or write it in another script.",
    ));
  const faces: IFontFace[] = fontFaces(props);
  const lines: ISetLine[] = breakTextLines(
    composeMarks(props.text),
    ({ text }: IAutoMovieLayoutText.ITextLine): boolean =>
      fits(setLine(text, faces), box.width),
  ).map(({ text }: IAutoMovieLayoutText.ITextLine): ISetLine => {
    const line: ISetLine = setLine(text, faces);
    const word: ISetLine = setLine(text.trimEnd(), faces);
    if (!fits(word, box.width))
      errors.push(finding("range", "text", { word: text, width: word.width },
        `A word at most ${box.width} m wide`,
        `The word "${text.trimEnd()}" is wider than the ${box.width} m box and is set past it`,
        "Use a wider box, a smaller font size or a shorter word.",
      ));
    return line;
  });
  for (const codePoint of new Set(
    lines.flatMap(({ missing }: ISetLine): readonly number[] => missing),
  ))
    errors.push(finding("type", "text",
      { character: String.fromCodePoint(codePoint), codePoint },
      "A glyph for each authored code point",
      `The font maps no glyph to ${codePointName(codePoint)}, nor does a fallback, so it is left out`,
      "Add a fallback font that covers this code point or replace the character.",
    ));

  const scale: number = faces[0]!.scale;
  const pitch: number =
    lineHeight * (font.ascender - font.descender + font.lineGap) * scale;
  const first: number = box.height - font.ascender * scale;
  const height: number =
    (font.ascender - font.descender) * scale + (lines.length - 1) * pitch;
  // Ten operations round this height and the one the author worked out.
  if (height > box.height * (1 + 10 * Number.EPSILON))
    errors.push(finding("range", "text",
      { lines: lines.length, height },
      `Lines requiring at most ${box.height} m of height`,
      `The text's ${lines.length} lines need ${height} m and overflow the ${box.height} m box height`,
      "Increase the box height or reduce the font size, line spacing, or line count.",
    ));

  const value: IAutoMovieLayoutText.IResult = {
    glyphs: [],
    lines: [],
    scales: faces.map(({ scale }: IFontFace): number => scale),
  };
  for (const [index, { glyphs, width }] of lines.entries()) {
    const baseline: number = first - index * pitch;
    const start: number =
      align === "start"
        ? 0
        : align === "center"
          ? (box.width - width) / 2
          : box.width - width;
    for (const { codePoint, font, x } of glyphs)
      value.glyphs.push({
        codePoint,
        font,
        x: start + x,
        y: baseline,
        line: index,
      });
    value.lines.push({ width, baseline });
  }
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** One line from its own start, metres. */
interface ISetLine {
  glyphs: { codePoint: number; font: number; x: number }[];
  width: number;
  missing: number[];
}

/** Whether a line is no wider than the box but for the rounding of its sum. */
function fits({ glyphs, width }: ISetLine, room: number): boolean {
  // Every advance and every kerning is scaled and added.
  return width <= room * (1 + 4 * (glyphs.length + 1) * Number.EPSILON);
}

/** Set code points side by side, each from the first font that maps it. */
function setLine(text: string, faces: readonly IFontFace[]): ISetLine {
  const line: ISetLine = { glyphs: [], width: 0, missing: [] };
  for (const character of text) {
    // A joiner, a soft hyphen or a variation selector has no picture of its own.
    if (/\p{Default_Ignorable_Code_Point}/u.test(character)) continue;
    const codePoint: number = character.codePointAt(0)!;
    const font: number = faces.findIndex(({ glyphs }: IFontFace): boolean =>
      glyphs.has(codePoint),
    );
    if (font === -1) {
      line.missing.push(codePoint);
      continue;
    }
    const { glyphs, kerning, scale }: IFontFace = faces[font]!;
    const before: ISetLine["glyphs"][number] | undefined = line.glyphs.at(-1);
    if (before?.font === font)
      line.width +=
        (kerning.get(`${before.codePoint},${codePoint}`) ?? 0) * scale;
    line.glyphs.push({ codePoint, font, x: line.width });
    line.width += glyphs.get(codePoint)!.glyph.advance * scale;
  }
  return line;
}
