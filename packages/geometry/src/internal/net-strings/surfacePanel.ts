import type {
  IAutoMovieModelShapePattern,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { loftSection } from "../model-form/loftSection";
import { cross } from "../vectors/vector3/cross";
import { distance } from "../vectors/vector3/distance";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { INetPanel } from "./INetPanel";
import { netGaps } from "./netGaps";

/**
 * Strings on the ruled surface through some sections, by the share along a section and the
 * share from the first section to the last.
 */
export function surfacePanel(
  { sections, closed = false }: IAutoMovieModelShapePattern.ISurface,
): INetPanel {
  const rows: readonly IAutoMovieVector3[][] = sections.map((row) =>
    loftSection(row, sections),
  );
  const count: number = rows[0]?.length ?? 0;
  if (rows.length < 2 || count < 2 || rows.some((row) => row.length !== count))
    throw new RangeError("A net needs two sections or more with equal counts of two points or more");
  const columns: number = closed ? count : count - 1;
  const stretches: number = rows.length - 1;
  /** The four points around a place and its shares between them. */
  const patch = ({ x, y }: IAutoMovieVector2) => {
    const along: number = (closed ? x - Math.floor(x) : x) * columns;
    const up: number = y * stretches;
    const i: number = Math.max(0, Math.min(columns - 1, Math.floor(along)));
    const j: number = Math.max(0, Math.min(stretches - 1, Math.floor(up)));
    const next: number = (i + 1) % count;
    return {
      a: rows[j]![i]!,
      b: rows[j]![next]!,
      c: rows[j + 1]![next]!,
      d: rows[j + 1]![i]!,
      s: along - i,
      t: up - j,
    };
  };
  return {
    at: (place) => {
      const { a, b, c, d, s, t } = patch(place);
      return between(between(a, b, s), between(d, c, s), t);
    },
    normal: (place) => {
      const { a, b, c, d, s, t } = patch(place);
      const normal: IAutoMovieVector3 = normalize(cross(
        between(subtract(b, a), subtract(c, d), t),
        between(subtract(d, a), subtract(c, b), s),
      ));
      if (!normal.x && !normal.y && !normal.z)
        throw new RangeError("The surface of a net has no area between two of its sections");
      return normal;
    },
    bends: [(p) => p.x * columns, (p) => p.y * stretches],
    lay: (family) => {
      const { x, y } = family.along;
      if (y === 0) {
        if (x === 0) throw new RangeError("Strings need a way to run along");
        const widest: number = rows.slice(1).reduce((most, row, j) =>
          row.reduce((far, p, i) => Math.max(far, distance(rows[j]![i]!, p)), most), 0);
        const gaps: number = netGaps(family, widest * stretches);
        return {
          number: (p) => p.y * gaps,
          strings: Array.from({ length: gaps + 1 }, (_, i): INetPanel.IString =>
            ({ from: { x: 0, y: i / gaps }, to: { x: 1, y: i / gaps }, closed })),
          knotted: false,
        };
      }
      /** Share of a section by which a string goes on from the first section to the last. */
      const lean: number = x / y;
      const widest: number = rows.reduce((most, row) => row.reduce((
        far,
        p,
        i,
      ) =>
        i < columns ? Math.max(far, distance(p, row[(i + 1) % count]!)) : far, most), 0);
      const gaps: number = netGaps(family, widest * columns, 1 + Math.abs(lean));
      const strings: INetPanel.IString[] = [];
      if (closed) for (let i: number = 0; i < gaps; ++i)
        strings.push({ from: { x: i / gaps, y: 0 }, to: { x: i / gaps + lean, y: 1 }, closed: false });
      else for (
        let i: number = Math.ceil(Math.min(0, -lean) * gaps);
        i <= Math.floor(Math.max(1, 1 - lean) * gaps);
        ++i
      ) {
        // The string is on the panel while its share along the sections is from 0 to 1.
        const start: number = i / gaps;
        const [enter, leave] = lean === 0
          ? [0, 1]
          : [-start / lean, (1 - start) / lean].sort((a, b) => a - b) as [number, number];
        const low: number = Math.max(0, enter);
        const high: number = Math.min(1, leave);
        if (high - low > weldDistance(1)) strings.push({
          from: { x: start + lean * low, y: low },
          to: { x: start + lean * high, y: high },
          closed: false,
        });
      }
      return { number: (p) => (p.x - lean * p.y) * gaps, strings, knotted: lean !== 0 };
    },
  };
}

function between(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  share: number,
): IAutoMovieVector3 {
  if (share === 0 || share === 1) return share === 0 ? a : b;
  return {
    x: a.x + (b.x - a.x) * share,
    y: a.y + (b.y - a.y) * share,
    z: a.z + (b.z - a.z) * share,
  };
}
