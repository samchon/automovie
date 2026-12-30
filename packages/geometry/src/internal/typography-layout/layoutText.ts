import type {
  IAutoMovieConstraintError,
  IAutoMovieLayoutText,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFontFace } from "./IFontFace";
import { cutTextPieces } from "./cutTextPieces";
import { trimTextLine } from "./trimTextLine";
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
  const paragraphs: string[] = composed.split(
    /\r\n|[\n\r\v\f\u0085\u2028\u2029]/u,
  );
  for (let p: number = 0; p < paragraphs.length; ++p) {
    const pieces: string[] = cutTextPieces(paragraphs[p]!);
    let raw: string = "";
    let full: ISetLine = { glyphs: [], width: 0, missing: [] };
    let trimmedGlyphCount: number = 0;
    let trimmedWidth: number = 0;
    let trimmedMissingCount: number = 0;
    let endsSoftHyphen: boolean = false;

    const appendFreshPiece = (
      target: ISetLine,
      body: string,
      tail: string,
    ): {
      readonly glyphCount: number;
      readonly width: number;
      readonly missingCount: number;
    } => {
      if (body !== "") appendText(target, body, faces);
      const snap = {
        glyphCount: target.glyphs.length,
        width: target.width,
        missingCount: target.missing.length,
      };
      if (tail !== "") appendText(target, tail, faces);
      return snap;
    };

    const emitBrokenLine = (): void => {
      const brokenText: string = trimTextLine(raw);
      const emitted: ISetLine = {
        glyphs: full.glyphs.slice(0, trimmedGlyphCount),
        width: trimmedWidth,
        missing: full.missing.slice(0, trimmedMissingCount),
      };
      if (endsSoftHyphen) appendText(emitted, "\u2010", faces);
      if (!fitsCounts(emitted.glyphs.length, emitted.width, box.width))
        errors.push(finding("range", "text", { word: brokenText, width: emitted.width },
          `A word at most ${box.width} m wide`,
          `The word "${brokenText.trimEnd()}" is wider than the ${box.width} m box and is set past it`,
          "Use a wider box, a smaller font size or a shorter word.",
        ));
      lines.push(emitted);
    };

    for (let i: number = 0; i < pieces.length; ++i) {
      const piece: string = pieces[i]!;
      const body: string = piece.replace(/[ \t\u200B]+$/u, "");
      const tail: string = piece.slice(body.length);
      const pieceSoftHyphen: boolean = body.endsWith("\u00AD");

      if (raw === "") {
        raw = piece;
        const snap = appendFreshPiece(full, body, tail);
        trimmedGlyphCount = snap.glyphCount;
        trimmedWidth = snap.width;
        trimmedMissingCount = snap.missingCount;
        endsSoftHyphen = pieceSoftHyphen;
        continue;
      }

      if (body === "") {
        // Pure trailing spaces/ZWSP leave trimTextLine(raw + piece) identical to trimTextLine(raw).
        let checkCount: number = trimmedGlyphCount;
        let checkWidth: number = trimmedWidth;
        if (endsSoftHyphen) {
          // Only the preceding glyph can kern with the visible hyphen.
          const previous = full.glyphs[trimmedGlyphCount - 1];
          const probe: ISetLine = {
            glyphs: previous ? [previous] : [],
            width: trimmedWidth,
            missing: [],
          };
          appendText(probe, "\u2010", faces);
          checkCount += probe.glyphs.length - (previous ? 1 : 0);
          checkWidth = probe.width;
        }
        if (!fitsCounts(checkCount, checkWidth, box.width)) {
          emitBrokenLine();
          raw = piece;
          full = { glyphs: [], width: 0, missing: [] };
          const snap = appendFreshPiece(full, body, tail);
          trimmedGlyphCount = snap.glyphCount;
          trimmedWidth = snap.width;
          trimmedMissingCount = snap.missingCount;
          endsSoftHyphen = false;
        } else {
          raw += piece;
          if (tail !== "") appendText(full, tail, faces);
        }
        continue;
      }

      // Measure only the new piece's non-trailing-space body on top of `full` (which holds interior spaces + kerning context).
      const prevGlyphCount: number = full.glyphs.length;
      const prevWidth: number = full.width;
      const prevMissingCount: number = full.missing.length;
      if (pieceSoftHyphen) {
        // Soft hyphen at end of candidate becomes U+2010 for the fit test, but stays ignored inside `full` if accepted.
        const bodyWithoutSoft: string = body.slice(0, -1);
        appendText(full, bodyWithoutSoft, faces);
        const bodyGlyphCount: number = full.glyphs.length;
        const bodyWidth: number = full.width;
        const bodyMissingCount: number = full.missing.length;
        appendText(full, "\u2010", faces);
        const ok: boolean = fitsCounts(full.glyphs.length, full.width, box.width);
        if (ok) {
          full.glyphs.length = bodyGlyphCount;
          full.width = bodyWidth;
          full.missing.length = bodyMissingCount;
          trimmedGlyphCount = bodyGlyphCount;
          trimmedWidth = bodyWidth;
          trimmedMissingCount = bodyMissingCount;
          endsSoftHyphen = true;
          raw += piece;
          if (tail !== "") appendText(full, tail, faces);
        } else {
          full.glyphs.length = prevGlyphCount;
          full.width = prevWidth;
          full.missing.length = prevMissingCount;
          emitBrokenLine();
          raw = piece;
          full = { glyphs: [], width: 0, missing: [] };
          const snap = appendFreshPiece(full, body, tail);
          trimmedGlyphCount = snap.glyphCount;
          trimmedWidth = snap.width;
          trimmedMissingCount = snap.missingCount;
          endsSoftHyphen = true;
        }
      } else {
        appendText(full, body, faces);
        if (fitsCounts(full.glyphs.length, full.width, box.width)) {
          trimmedGlyphCount = full.glyphs.length;
          trimmedWidth = full.width;
          trimmedMissingCount = full.missing.length;
          endsSoftHyphen = false;
          raw += piece;
          if (tail !== "") appendText(full, tail, faces);
        } else {
          full.glyphs.length = prevGlyphCount;
          full.width = prevWidth;
          full.missing.length = prevMissingCount;
          emitBrokenLine();
          raw = piece;
          full = { glyphs: [], width: 0, missing: [] };
          const snap = appendFreshPiece(full, body, tail);
          trimmedGlyphCount = snap.glyphCount;
          trimmedWidth = snap.width;
          trimmedMissingCount = snap.missingCount;
          endsSoftHyphen = false;
        }
      }
    }

    // Final line of paragraph keeps trailing spaces in layout, while overflow checks text.trimEnd().
    const finalText: string = raw.replace(/\u200B/gu, "");
    const trimmedFinal: string = finalText.trimEnd();
    let checkCount: number = trimmedGlyphCount;
    let checkWidth: number = trimmedWidth;
    if (trimmedFinal !== raw.replace(/[ \t\u200B]+$/u, "").replace(/\u200B/gu, "")) {
      const word: ISetLine = { glyphs: [], width: 0, missing: [] };
      appendText(word, trimmedFinal, faces);
      checkCount = word.glyphs.length;
      checkWidth = word.width;
    }
    if (!fitsCounts(checkCount, checkWidth, box.width))
      errors.push(finding("range", "text", { word: finalText, width: checkWidth },
        `A word at most ${box.width} m wide`,
        `The word "${trimmedFinal}" is wider than the ${box.width} m box and is set past it`,
        "Use a wider box, a smaller font size or a shorter word.",
      ));
    lines.push(full);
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
  width: number;
  missing: number[];
}

/** Whether a line is no wider than the box but for the rounding of its sum. */
function fitsCounts(glyphCount: number, width: number, room: number): boolean {
  // Every advance and every kerning is scaled and added.
  return width <= room * (1 + 4 * (glyphCount + 1) * Number.EPSILON);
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
        before.codePoint * KERNING_STRIDE + codePoint,
      );
      if (kern !== undefined) line.width += kern * scale;
    }
    line.glyphs.push({ codePoint, font, x: line.width });
    line.width += entry.glyph.advance * scale;
  }
}

const KERNING_STRIDE: number = 0x110000;
const DEFAULT_IGNORABLE: RegExp = /\p{Default_Ignorable_Code_Point}/u;
