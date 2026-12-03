import type {
  AutoMovieVector2Tuple,
  IAutoMovieAssetProvenance,
  IAutoMovieAssetUse,
  IAutoMovieBuildTextGeometry,
  IAutoMovieFontGlyph,
  IAutoMovieFontKerning,
  IAutoMovieFontSegment,
  IAutoMovieFontSource,
  IAutoMovieLayoutText,
  IAutoMovieMesh,
  IAutoMoviePlanarRegion,
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieTessellation,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEnginePlanarRegion } from "../geometry/AutoMovieEnginePlanarRegion";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";

/** Deterministic font layout, glyph geometry and font-source admission. */
export namespace AutoMovieEngineTypography {
  /** Asset ledger context used to admit adopted font-source references. */
  export interface IFontSourceLedger {
    /** Production id whose asset uses authorize the font files. */
    production: string;

    /** Project asset provenance and use records. */
    assets: readonly IAutoMovieAssetProvenance[];
  }

  /** Extrudes a laid-out text run into closed raised lettering. */
  export function buildRaisedLettering(
    props: IAutoMovieBuildTextGeometry.IRaisedProps,
  ): IAutoMovieMesh {
    if (props.depth <= 0)
      throw new Error(
        `Raised lettering depth must be positive, not ${props.depth}`,
      );
    const tolerance: number = props.tolerance ?? TOLERANCE;
    const layout: IAutoMovieLayoutText.IResult = layoutText(props);
    const glyphs: Map<number, IAutoMovieFontGlyph> = new Map(
      props.font.glyphs.map(
        (glyph: IAutoMovieFontGlyph): [number, IAutoMovieFontGlyph] => [
          glyph.codePoint,
          glyph,
        ],
      ),
    );
    const solids: Map<number, IAutoMovieMesh[]> = new Map();
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const lift: number = props.depth / 2;
    for (const placed of layout.glyphs) {
      let solid: IAutoMovieMesh[] | undefined = solids.get(placed.codePoint);
      if (solid === undefined) {
        const glyph: IAutoMovieFontGlyph = glyphs.get(placed.codePoint)!;
        solid = regionsOfGlyph(glyph, layout.scale, tolerance).map(
          (region: IAutoMoviePlanarRegion): IAutoMovieMesh => {
            try {
              return AutoMovieEnginePlanarRegion.extrude({
                outer: region.outer,
                ...(region.holes === undefined ? {} : { holes: region.holes }),
                depth: props.depth,
              });
            } catch (error) {
              throw new Error(
                `Glyph U+${glyph.codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(glyph.codePoint)}" cannot be extruded: ${(error as Error).message}`,
                { cause: error },
              );
            }
          },
        );
        solids.set(placed.codePoint, solid);
      }
      for (const mesh of solid) {
        const base: number = positions.length / 3;
        for (let at: number = 0; at < mesh.positions.length; at += 3)
          positions.push(
            placed.x + mesh.positions[at]!,
            placed.y + mesh.positions[at + 1]!,
            lift + mesh.positions[at + 2]!,
          );
        normals.push(...mesh.normals!);
        uvs.push(...mesh.uvs!);
        for (const index of mesh.indices!) indices.push(base + index);
      }
    }
    return { positions, normals, uvs, indices, skin: null };
  }

  /** Triangulates a laid-out text run as flat glyph geometry. */
  export function buildTextGeometry(
    props: IAutoMovieBuildTextGeometry.IProps,
  ): IAutoMovieTessellation {
    const tolerance: number = props.tolerance ?? TOLERANCE;
    const layout: IAutoMovieLayoutText.IResult = layoutText(props);
    const glyphs: Map<number, IAutoMovieFontGlyph> = new Map(
      props.font.glyphs.map(
        (glyph: IAutoMovieFontGlyph): [number, IAutoMovieFontGlyph] => [
          glyph.codePoint,
          glyph,
        ],
      ),
    );
    const shapes: Map<number, IAutoMovieRegionTriangulation[]> = new Map();
    const out: IAutoMovieTessellation = {
      positions: [],
      normals: [],
      indices: [],
    };
    for (const placed of layout.glyphs) {
      let shape: IAutoMovieRegionTriangulation[] | undefined = shapes.get(
        placed.codePoint,
      );
      if (shape === undefined) {
        const glyph: IAutoMovieFontGlyph = glyphs.get(placed.codePoint)!;
        shape = regionsOfGlyph(glyph, layout.scale, tolerance).map(
          (region: IAutoMoviePlanarRegion): IAutoMovieRegionTriangulation => {
            try {
              return AutoMovieEnginePlanarRegion.triangulate(region);
            } catch (error) {
              throw new Error(
                `Glyph U+${glyph.codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(glyph.codePoint)}" cannot be triangulated: ${(error as Error).message}`,
                { cause: error },
              );
            }
          },
        );
        shapes.set(placed.codePoint, shape);
      }
      for (const triangulation of shape) {
        const base: number = out.positions.length / 3;
        for (const point of triangulation.points) {
          out.positions.push(placed.x + point.x, placed.y + point.y, 0);
          out.normals.push(0, 0, 1);
        }
        for (const index of triangulation.triangles)
          out.indices.push(base + index);
      }
    }
    return out;
  }

  /** Flattens a quadratic arc within a positive maximum chord error. */
  export function flattenQuadratic(
    start: Readonly<AutoMovieVector2Tuple>,
    control: Readonly<AutoMovieVector2Tuple>,
    end: Readonly<AutoMovieVector2Tuple>,
    tolerance: number,
  ): AutoMovieVector2Tuple[] {
    if (tolerance <= 0)
      throw new Error(
        `Curve flattening tolerance must be positive, not ${tolerance}`,
      );
    const bend: number = Math.hypot(
      start[0] - 2 * control[0] + end[0],
      start[1] - 2 * control[1] + end[1],
    );
    const steps: number = Math.max(
      1,
      Math.ceil(Math.sqrt(bend / (4 * tolerance))),
    );
    const points: AutoMovieVector2Tuple[] = [[start[0], start[1]]];
    for (let step: number = 1; step < steps; ++step) {
      const t: number = step / steps;
      const u: number = 1 - t;
      points.push([
        u * u * start[0] + 2 * t * u * control[0] + t * t * end[0],
        u * u * start[1] + 2 * t * u * control[1] + t * t * end[1],
      ]);
    }
    points.push([end[0], end[1]]);
    return points;
  }

  /** Lays out text in a decoded font and a metre-sized box. */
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
              `The font maps no glyph to ${name(codePoint)}; it is never substituted`,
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

  /** Flattens and groups one glyph's contours into ink regions. */
  export function regionsOfGlyph(
    glyph: IAutoMovieFontGlyph,
    scale: number,
    tolerance: number,
  ): IAutoMoviePlanarRegion[] {
    const label: string = `U+${glyph.codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(glyph.codePoint)}"`;
    const rings: AutoMovieVector2Tuple[][] = glyph.contours.map(
      (contour: IAutoMovieFontSegment[]): AutoMovieVector2Tuple[] => {
        const ring: AutoMovieVector2Tuple[] = [];
        for (const segment of contour) {
          const points: AutoMovieVector2Tuple[] = flattenQuadratic(
            [segment.start[0] * scale, segment.start[1] * scale],
            [segment.control[0] * scale, segment.control[1] * scale],
            [segment.end[0] * scale, segment.end[1] * scale],
            tolerance,
          );
          // The end is the next segment's start; closure is implicit.
          for (const point of points.slice(0, -1)) {
            const last: AutoMovieVector2Tuple | undefined = ring[ring.length - 1];
            if (
              last === undefined ||
              last[0] !== point[0] ||
              last[1] !== point[1]
            )
              ring.push(point);
          }
        }
        const head: AutoMovieVector2Tuple | undefined = ring[0];
        const tail: AutoMovieVector2Tuple | undefined = ring[ring.length - 1];
        if (ring.length > 1 && head![0] === tail![0] && head![1] === tail![1])
          ring.pop();
        if (ring.length < 3)
          throw new Error(
            `Glyph ${label} has a contour that flattens to fewer than three points`,
          );
        return ring;
      },
    );

    for (let a: number = 0; a < rings.length; ++a)
      for (let b: number = a + 1; b < rings.length; ++b)
        if (ringsMeet(rings[a]!, rings[b]!))
          throw new Error(
            `Glyph ${label} has contours that touch or cross; the triangulator refuses them rather than repairing them`,
          );

    // Nesting depth by containment of each ring's first point.
    const depth: number[] = rings.map(
      (ring: AutoMovieVector2Tuple[], index: number): number =>
        rings.filter(
          (other: AutoMovieVector2Tuple[], at: number): boolean =>
            at !== index && inside(ring[0]!, other),
        ).length,
    );
    const regions: Map<number, IRegionsOfGlyphRegionsEntry> = new Map();
    function points(ring: AutoMovieVector2Tuple[]): IAutoMovieProfilePoint[] {
      return ring.map(
        ([x, y]: AutoMovieVector2Tuple): IAutoMovieProfilePoint => ({ x, y }),
      );
    }
    rings.forEach((ring: AutoMovieVector2Tuple[], index: number): void => {
      if (depth[index]! % 2 === 0)
        regions.set(index, { outer: points(ring), holes: [] });
    });
    rings.forEach((ring: AutoMovieVector2Tuple[], index: number): void => {
      if (depth[index]! % 2 === 0) return;
      const parent: number = rings.findIndex(
        (other: AutoMovieVector2Tuple[], at: number): boolean =>
          depth[at] === depth[index]! - 1 && inside(ring[0]!, other),
      );
      regions.get(parent)!.holes.push(points(ring));
    });
    return [...regions.values()];
  }

  /** Admits font-source records and appends any diagnostics to the collector. */
  export function validateFontSources(
    sources: readonly IAutoMovieFontSource[] | undefined,
    path: string,
    collector: IAutoMovieViolationAppendSink,
    ledger?: IFontSourceLedger,
  ): void {
    if (sources === undefined) return;
    const records: Map<string, IAutoMovieAssetProvenance> | undefined =
      ledger === undefined
        ? undefined
        : new Map(
            ledger.assets.map(
              (
                asset: IAutoMovieAssetProvenance,
              ): [string, IAutoMovieAssetProvenance] => [asset.path, asset],
            ),
          );
    const ids: Set<string> = new Set();
    sources.forEach((source: IAutoMovieFontSource, index: number): void => {
      const at: string = `${path}[${index}]`;
      if (ids.has(source.id))
        collector.push(
          "type",
          `${at}.id`,
          `font source id "${source.id}" must be unique among the shot's fonts`,
          source.id,
        );
      ids.add(source.id);

      if (source.kind === "embedded") {
        if (source.data.length === 0 || !BASE64.test(source.data))
          collector.push(
            "type",
            `${at}.data`,
            "embedded font data must be nonempty padded standard base64 without a data: prefix",
            source.data.slice(0, 32),
          );
        if (!AutoMovieEngineSha256DigestPattern.test(source.digest))
          collector.push(
            "type",
            `${at}.digest`,
            "embedded font digest must be sha256: and 64 lowercase hexadecimal digits",
            source.digest,
          );
        if (source.origin.trim() === "")
          collector.push(
            "type",
            `${at}.origin`,
            "embedded font origin must name the production source file and function that build the bytes",
            source.origin,
          );
        return;
      }

      if (records === undefined || ledger === undefined) return;
      const record: IAutoMovieAssetProvenance | undefined = records.get(
        source.asset,
      );
      if (record === undefined) {
        collector.push(
          "type",
          `${at}.asset`,
          `font asset "${source.asset}" is not registered in the project asset ledger; register its path, digest, licence and font use`,
          source.asset,
        );
        return;
      }
      if (record.license === undefined)
        collector.push(
          "type",
          `${at}.asset`,
          `font asset "${source.asset}" has no licence in its provenance; a font file needs a licence record`,
          source.asset,
        );
      if (
        !record.uses.some(
          (use: IAutoMovieAssetUse): boolean =>
            use.production === ledger.production &&
            use.consumer.kind === "font" &&
            use.consumer.id === source.id,
        )
      )
        collector.push(
          "type",
          `${at}.asset`,
          `font asset "${source.asset}" carries no font use for "${source.id}" in production "${ledger.production}"; add the exact typed ledger entry`,
          source.asset,
        );
    });
  }

  /*
   * Default chord tolerance, metres: 0.05 mm, below a pixel of any sign a frame
   * shows.
   */
  const TOLERANCE: number = 0.00005;

  /*
   * Code point of the space, the only wrap opportunity.
   */
  const SPACE: number = 0x20;

  /*
   * Rounding allowance, metres, when a measured line is compared with the box:
   * far below any drawn feature, so a run that fits exactly is not refused for
   * the last bit of a product of decimal scales.
   */
  const FIT: number = 1e-9;

  /*
   * A code point as `U+XXXX` with the character beside it.
   */
  function name(codePoint: number): string {
    return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(codePoint)}"`;
  }

  /*
   * Whether any edge of one ring touches or crosses any edge of the other.
   */
  function ringsMeet(
    a: readonly AutoMovieVector2Tuple[],
    b: readonly AutoMovieVector2Tuple[],
  ): boolean {
    for (let i: number = 0; i < a.length; ++i) {
      const p: AutoMovieVector2Tuple = a[i]!;
      const q: AutoMovieVector2Tuple = a[(i + 1) % a.length]!;
      for (let j: number = 0; j < b.length; ++j)
        if (segmentsMeet(p, q, b[j]!, b[(j + 1) % b.length]!)) return true;
    }
    return false;
  }

  /*
   * Whether two closed segments share any point, by orientation signs.
   */
  function segmentsMeet(
    p1: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    q1: AutoMovieVector2Tuple,
    q2: AutoMovieVector2Tuple,
  ): boolean {
    const o1: number = orient(p1, p2, q1);
    const o2: number = orient(p1, p2, q2);
    const o3: number = orient(q1, q2, p1);
    const o4: number = orient(q1, q2, p2);
    if (o1 * o2 < 0 && o3 * o4 < 0) return true;
    return (
      (o1 === 0 && within(p1, p2, q1)) ||
      (o2 === 0 && within(p1, p2, q2)) ||
      (o3 === 0 && within(q1, q2, p1)) ||
      (o4 === 0 && within(q1, q2, p2))
    );
  }

  /*
   * Sign of the turn from `a` to `b` to `c`.
   */
  function orient(
    a: AutoMovieVector2Tuple,
    b: AutoMovieVector2Tuple,
    c: AutoMovieVector2Tuple,
  ): number {
    return Math.sign(
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    );
  }

  /*
   * Whether `c`, collinear with `a` and `b`, lies on the closed segment between
   * them.
   */
  function within(
    a: AutoMovieVector2Tuple,
    b: AutoMovieVector2Tuple,
    c: AutoMovieVector2Tuple,
  ): boolean {
    return (
      Math.min(a[0], b[0]) <= c[0] &&
      c[0] <= Math.max(a[0], b[0]) &&
      Math.min(a[1], b[1]) <= c[1] &&
      c[1] <= Math.max(a[1], b[1])
    );
  }

  /*
   * Even-odd ray test of a point against a ring.
   */
  function inside(
    point: AutoMovieVector2Tuple,
    ring: readonly AutoMovieVector2Tuple[],
  ): boolean {
    let crossings: boolean = false;
    for (
      let i: number = 0, j: number = ring.length - 1;
      i < ring.length;
      j = i++
    ) {
      const a: AutoMovieVector2Tuple = ring[i]!;
      const b: AutoMovieVector2Tuple = ring[j]!;
      if (
        a[1] > point[1] !== b[1] > point[1] &&
        point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
      )
        crossings = !crossings;
    }
    return crossings;
  }

  interface IRegionsOfGlyphRegionsEntry {
    outer: IAutoMovieProfilePoint[];
    holes: IAutoMovieProfilePoint[][];
  }

  /*
   * RFC 4648 section 4 base64: the standard alphabet in padded four-character
   * groups.
   */
  const BASE64: RegExp =
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
}
