import type {
  IAutoMovieFontGlyph,
  IAutoMovieFontKerning,
  IAutoMovieLayoutText,
} from "@automovie/interface";

import { FIT } from "./FIT";
import { SPACE } from "./SPACE";
import { codePointName } from "./codePointName";

export function layoutText(
  props: IAutoMovieLayoutText.IProps,
): IAutoMovieLayoutText.IResult {
  const { font, box }: IAutoMovieLayoutText.IProps = props;
  const lineHeight: number = props.lineHeight ?? 1;
  const align: "start" | "center" | "end" = props.align ?? "start";
  for (const [label, value] of [
    ["text size", props.size],
    ["box width", box.width],
    ["box height", box.height],
    ["line height", lineHeight],
  ] as const)
    if (value <= 0)
      throw new Error(`Text ${label} must be positive, not ${value}`);
  if (align !== "start" && align !== "center" && align !== "end")
    throw new Error(
      `Text align must be start, center or end, not ${String(align)}`,
    );
  const scale: number = props.size / font.unitsPerEm;

  const glyphs: Map<number, IAutoMovieFontGlyph> = new Map(
    font.glyphs.map(
      (glyph: IAutoMovieFontGlyph): [number, IAutoMovieFontGlyph] => [
        glyph.codePoint,
        glyph,
      ],
    ),
  );
  const kerning: Map<string, number> = new Map(
    font.kerning.map((pair: IAutoMovieFontKerning): [string, number] => [
      `${pair.left},${pair.right}`,
      pair.value,
    ]),
  );
  function advance(glyph: number): number {
    return glyphs.get(glyph)!.advance;
  }
  function kern(left: number, right: number): number {
    return kerning.get(`${left},${right}`) ?? 0;
  }

  // Every code point must be drawable before anything is set.
  const paragraphs: number[][] = props.text
    .split("\n")
    .map((paragraph: string): number[] =>
      [...paragraph].map((character: string): number => {
        const codePoint: number = character.codePointAt(0)!;
        if (!glyphs.has(codePoint))
          throw new Error(
            `The font maps no glyph to ${codePointName(codePoint)}; it is never substituted`,
          );
        return codePoint;
      }),
    );

  // Width in metres of a run of code points, kerning between neighbours.
  function width(run: readonly number[]): number {
    let units: number = 0;
    for (let at: number = 0; at < run.length; ++at)
      units +=
        advance(run[at]!) +
        (at + 1 < run.length ? kern(run[at]!, run[at + 1]!) : 0);
    return units * scale;
  }

  // Greedy wrap: break before the character that overflows, at the last space.
  const lines: number[][] = [];
  for (const paragraph of paragraphs) {
    let line: number[] = [];
    let measured: number = 0;
    for (const codePoint of paragraph) {
      measured +=
        (line.length > 0
          ? kern(line[line.length - 1]!, codePoint) * scale
          : 0) +
        advance(codePoint) * scale;
      line.push(codePoint);
      if (measured <= box.width + FIT) continue;
      const space: number = line.lastIndexOf(SPACE);
      if (space < 0)
        throw new Error(
          `The word "${String.fromCodePoint(...line)}" is wider than the ${box.width} m box`,
        );
      lines.push(line.slice(0, space));
      line = line.slice(space + 1);
      measured = width(line);
      if (measured > box.width + FIT)
        throw new Error(
          `The word "${String.fromCodePoint(...line)}" is wider than the ${box.width} m box`,
        );
    }
    lines.push(line);
  }

  const pitch: number =
    lineHeight * (font.ascender - font.descender + font.lineGap) * scale;
  const first: number = box.height - font.ascender * scale;
  const bottom: number =
    first - (lines.length - 1) * pitch + font.descender * scale;
  if (bottom < -FIT)
    throw new Error(
      `The text's ${lines.length} lines need ${box.height - bottom} m and overflow the ${box.height} m box height`,
    );

  const placed: IAutoMovieLayoutText.IGlyph[] = [];
  const set: IAutoMovieLayoutText.ILine[] = lines.map(
    (line: number[], index: number): IAutoMovieLayoutText.ILine => {
      const lineWidth: number = width(line);
      const baseline: number = first - index * pitch;
      let x: number =
        align === "start"
          ? 0
          : align === "center"
            ? (box.width - lineWidth) / 2
            : box.width - lineWidth;
      line.forEach((codePoint: number, at: number): void => {
        placed.push({ codePoint, x, y: baseline, line: index });
        x +=
          (advance(codePoint) +
            (at + 1 < line.length ? kern(codePoint, line[at + 1]!) : 0)) *
          scale;
      });
      return { width: lineWidth, baseline };
    },
  );
  return { glyphs: placed, lines: set, scale };
}
