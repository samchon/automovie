import type { AutoMovieVector3Tuple, IAutoMovieMark } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../internal/profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../../internal/profile-loft/IHumanSurface";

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
  surface?: Pick<IHumanSurface, "positions" | "boundaries" | "openBoundaries">,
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
  if (surface?.boundaries) {
    const lines = asks("boundary");
    const rows = asks("boundary/point");
    const openBoundaries: ReadonlySet<string> | undefined =
      surface.openBoundaries && new Set(surface.openBoundaries);
    if (lines || rows) for (const [name, ids] of Object.entries(surface.boundaries)) {
      const points: number[] = [];
      for (const [index, v] of ids.entries()) {
        const n = 3 * v;
        if (v < 0 || n + 2 >= surface.positions.length)
          throw new RangeError(`Missing physical row ${v} on ${name}.`);
        // These points are already in skin metres, including the actual
        // right side. The camera axes are left, up, forward.
        const world = [-surface.positions[n + 2]!, surface.positions[n + 1]!, surface.positions[n]!];
        if (lines) points.push(...world);
        if (rows) marks.push({
          path: `${name}/${index}/${v}`, kind: "boundary/point", label: `physical row ${v}`,
          color: 0x9d4edd, flagged: false, anchor: null, shape: { type: "points", points: world },
        });
      }
      if (lines) {
        // A web, nail bank or margin can have both ends on the same
        // closed loop. Joining these ends invents a chord across the skin.
        const closed = !openBoundaries?.has(name);
        marks.push({
          path: name, kind: "boundary", label: name, color: 0x00866d, flagged: false, anchor: null,
          shape: { type: "polyline", points, closed },
        });
      }
    }
  }
  return { marks, count };
}
