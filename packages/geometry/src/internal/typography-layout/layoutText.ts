import type {
  IAutoMovieConstraintError,
  IAutoMovieLayoutText,
  IAutoMovieResult,
} from "@automovie/interface";

import { CODE_POINT_COUNT } from "./CODE_POINT_COUNT";
import { FORCED_LINE_BREAK } from "./FORCED_LINE_BREAK";
import type { IFontFace } from "./IFontFace";
import { LINE_END_SPACES } from "./LINE_END_SPACES";
import { codePointName } from "./codePointName";
import { composeMarks } from "./composeMarks";
import { cutTextPieces } from "./cutTextPieces";
import { fontFaces } from "./fontFaces";
import { needsShaping } from "./needsShaping";
import { trimTextLine } from "./trimTextLine";

/**
 * Set a text in its box, one glyph for each code point from left to right.
 *
 * Text that does not fit is set past the box, and a code point that no font maps
 * is left out, each with a finding. Only a size, box or alignment without
 * meaning gives no layout.
 */
export function layoutText(
  props: IAutoMovieLayoutText.IProps,
  onFaces?: (faces: readonly IFontFace[]) => void,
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
    if (value <= 0)
      errors.push(finding("range", field, value, `A positive ${label}`,
        `Text ${label} must be positive, not ${value}`,
        `Use a positive ${label}.`));
  if (align !== "start" && align !== "center" && align !== "end")
    errors.push(finding("type", "align", align, "Start, center or end",
      `Text align must be start, center or end, not ${String(align)}`,
      "Choose one of the declared text alignments.",
    ));
  if (errors.length !== 0) return { success: false, value: null, errors };

  const composed: string = composeMarks(props.text);
  if (needsShaping(props.text, composed))
    errors.push(finding("type", "text", props.text,
      "A writing that needs no shaping",
      "The text has letters that join, run from right to left or carry separate marks; each is set as its own glyph from left to right",
      "Draw this text as a layer of a surface graphic, where the browser shapes it in the same font, or write it in another script.",
    ));
  const faces: readonly IFontFace[] = fontFaces(props);
  onFaces?.(faces);
  const lines: ISetLine[] = [];
  /** Tell a line that is wider than the box, which only a single piece is. */
  function checkWidth(extent: ILineExtent, word: string): void {
    if (fitsRoom(extent, box.width)) return;
    errors.push(finding("range", "text", { word, width: extent.width },
      `A word at most ${box.width} m wide`,
      `The word "${word.trimEnd()}" is wider than the ${box.width} m box and is set past it`,
      "Use a wider box, a smaller font size or a shorter word.",
    ));
  }
  for (const paragraph of composed.split(FORCED_LINE_BREAK)) {
    let text: string = "";
    let line: ISetLine = startLine();
    // Where the line ends if it breaks after the pieces set so far.
    let end: ILineExtent = extentOf(line);
    for (const piece of cutTextPieces(paragraph)) {
      const body: string = piece.replace(LINE_END_SPACES, "");
      appendText(line, body, faces);
      let bodyEnd: ILineExtent = extentOf(line);
      if (text !== "") {
        // Only a line that breaks at a soft hyphen draws it.
        if (body.endsWith("\u00AD")) appendText(line, "\u2010", faces);
        if (fitsRoom(extentOf(line), box.width)) rewindLine(line, bodyEnd);
        else {
          rewindLine(line, end);
          const broken: string = trimTextLine(text);
          if (text.replace(LINE_END_SPACES, "").endsWith("\u00AD"))
            appendText(line, "\u2010", faces);
          checkWidth(extentOf(line), broken);
          lines.push(line);
          text = "";
          line = startLine();
          appendText(line, body, faces);
          bodyEnd = extentOf(line);
        }
      }
      text += piece;
      end = bodyEnd;
      appendText(line, piece.slice(body.length), faces);
    }

    // The last line keeps its spaces, but they do not count against the box.
    const shown: string = text.replace(/\u200B/gu, "");
    const word: string = shown.trimEnd();
    if (word !== text.replace(LINE_END_SPACES, "").replace(/\u200B/gu, "")) {
      // A space no line breaks at, such as a no-break space, ends it here.
      const alone: ISetLine = startLine();
      appendText(alone, word, faces);
      end = extentOf(alone);
    }
    checkWidth(end, shown);
    lines.push(line);
  }
  const missing = new Set<number>();
  for (const line of lines)
    for (const codePoint of line.missing) missing.add(codePoint);
  for (const codePoint of missing)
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
  missing: number[];
  width: number;
  /** The largest width it had while it was set, which kerning can take back. */
  widest: number;
}

/** How far a line is set, to which it can be taken back. */
interface ILineExtent {
  readonly glyphs: number;
  readonly missing: number;
  readonly width: number;
  readonly widest: number;
}

function startLine(): ISetLine {
  return { glyphs: [], missing: [], width: 0, widest: 0 };
}

function extentOf({ glyphs, missing, width, widest }: ISetLine): ILineExtent {
  return { glyphs: glyphs.length, missing: missing.length, width, widest };
}

function rewindLine(line: ISetLine, extent: ILineExtent): void {
  line.glyphs.length = extent.glyphs;
  line.missing.length = extent.missing;
  line.width = extent.width;
  line.widest = extent.widest;
}

/**
 * Whether a line is no wider than the box but for the rounding of its sum.
 *
 * A glyph adds one advance and one kerning, each at most twice the largest width
 * passed. Scaling them rounds twice, and adding them once more, by half an
 * epsilon each, which makes five epsilons of that width. One more glyph covers
 * the comparison.
 */
function fitsRoom(
  { glyphs, width, widest }: ILineExtent,
  room: number,
): boolean {
  return width <= room + 5 * (glyphs + 1) * Number.EPSILON * Math.max(room, widest);
}

/** Append code points side by side onto `line`, each from the first font that maps it. */
function appendText(
  line: ISetLine,
  text: string,
  faces: readonly IFontFace[],
): void {
  const faceCount: number = faces.length;
  for (const character of text) {
    const codePoint: number = character.codePointAt(0)!;
    // Printable ASCII code points are never Default_Ignorable_Code_Point.
    if (
      (codePoint < 0x20 || codePoint > 0x7e) &&
      DEFAULT_IGNORABLE.test(character)
    )
      continue;
    let font: number = 0;
    let entry: ReturnType<IFontFace["glyphs"]["get"]>;
    for (let f: number = 0; f < faceCount; ++f) {
      entry = faces[f]!.glyphs.get(codePoint);
      if (entry !== undefined) {
        font = f;
        break;
      }
    }
    if (entry === undefined) {
      line.missing.push(codePoint);
      continue;
    }
    const { kerning, scale }: IFontFace = faces[font]!;
    const before: ISetLine["glyphs"][number] | undefined =
      line.glyphs.length > 0 ? line.glyphs[line.glyphs.length - 1] : undefined;
    if (before !== undefined && before.font === font && kerning.size > 0) {
      const kern: number | undefined = kerning.get(
        before.codePoint * CODE_POINT_COUNT + codePoint,
      );
      if (kern !== undefined) {
        line.width += kern * scale;
        line.widest = Math.max(line.widest, Math.abs(line.width));
      }
    }
    line.glyphs.push({ codePoint, font, x: line.width });
    line.width += entry.glyph.advance * scale;
    line.widest = Math.max(line.widest, Math.abs(line.width));
  }
}

const DEFAULT_IGNORABLE: RegExp = /\p{Default_Ignorable_Code_Point}/u;
