import type { AutoMovieVector3Tuple, IAutoMovieMark } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../internal/profile-loft/IHumanSkinSketch";

type ISketch = Pick<IHumanSkinSketch, "rows" | "start" | "end">;

interface IShapeMarks {
  readonly marks: readonly IAutoMovieMark[];
  readonly count: number;
}

/**
 * Place the original section points beside each occurrence of its solid.
 *
 * Both sides are authored in the left frame in millimetres. A right
 * occurrence takes its own sketch when supplied and is reflected once,
 * just as in the assembly. The camera sees left, up and forward in metres.
 */
export function markHumanShape(
  parts: readonly string[],
  sketches: Readonly<Record<string, ISketch>>,
  asks: (kind: string) => boolean = () => true,
): IShapeMarks {
  const marks: IAutoMovieMark[] = [];
  const curves: boolean = asks("sketch");
  const controls: boolean = asks("sketch/point");
  let count: number = 0;
  for (const name of parts) {
    const right: boolean = name.endsWith(".right");
    const sketch: ISketch | undefined =
      sketches[name] ?? (right ? sketches[name.slice(0, -".right".length)] : undefined);
    if (!sketch) throw new RangeError(`Missing sketch for ${name}.`);
    const place = (path: string, [left, up, forward]: AutoMovieVector3Tuple): number[] => {
      const point: number[] = [(right ? -left : left) / 1000, up / 1000, forward / 1000];
      if (controls) marks.push({
        path, kind: "sketch/point", label: "sketch point", color: 0xd1242f, flagged: false, anchor: null,
        shape: { type: "points", points: point },
      });
      return point;
    };
    for (const cap of ["start", "end"] as const) {
      const point = sketch[cap];
      if (!point) continue;
      ++count;
      if (controls) place(`${name}/${cap}`, point);
    }
    sketch.rows.forEach((row, i): void => {
      count += row.length;
      if (!curves && !controls) return;
      const points: number[] = [];
      const path: string = `${name}/${i}`;
      if (curves) marks.push({
        path, kind: "sketch", label: "sketch", color: 0x1f6feb, flagged: false, anchor: null,
        shape: { type: "polyline", points, closed: true },
      });
      row.forEach((point, k): void => {
        const world = place(`${path}/${k}`, point);
        if (curves) points.push(...world);
      });
    });
  }
  return { marks, count };
}
