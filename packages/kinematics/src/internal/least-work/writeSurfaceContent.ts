import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContent } from "./IContent";
import type { IProblemImage } from "./IProblemImage";
import { mapDirection } from "./mapDirection";

/**
 * Write the surface of a site in the axes of its frame. `false` when it has no image, as a
 * solid whose own symmetry nobody states.
 */
export function writeSurfaceContent(
  content: IContent,
  { hand, side }: IProblemImage,
  { rig }: IAutoMovieResolvedRig,
  site: number,
): boolean {
  const { surface, on, rolls, habit }: IAutoMovieRigSite = rig.sites![site]!;
  const writeWay = (points: readonly IAutoMovieVector3[]) => (
    part: IContent,
  ): void => {
    for (const point of points) part.place(mapDirection(hand, side, point));
  };
  const writeMapped = (points: readonly IAutoMovieVector3[]) => (
    part: IContent,
  ): void => {
    for (const point of points) part.place(point);
  };
  const writeClosed = (points: readonly IAutoMovieVector3[]): void => {
    if (content.step === undefined || points.length <= 1) {
      content.least(turnsOf(points).map(writeWay));
      return;
    }
    const step: number = content.step;
    const n: number = points.length;
    const mapped: IAutoMovieVector3[] = new Array(n);
    const labels: string[] = new Array(n);
    let minLabel: string | undefined;
    for (let i: number = 0; i < n; ++i) {
      const p: IAutoMovieVector3 = mapDirection(hand, side, points[i]!);
      mapped[i] = p;
      const label: string = `${Math.round(p.x / step) + 0} ${Math.round(p.y / step) + 0} ${Math.round(p.z / step) + 0} `;
      labels[i] = label;
      if (minLabel === undefined || label < minLabel) minLabel = label;
    }
    let bestStart: number = -1;
    let bestDir: 1 | -1 = 1;
    const better = (
      aStart: number,
      aDir: 1 | -1,
      bStart: number,
      bDir: 1 | -1,
    ): boolean => {
      for (let k: number = 0; k < n; ++k) {
        const ai: number = (aStart + aDir * k + n) % n;
        const bi: number = (bStart + bDir * k + n) % n;
        const la: string = labels[ai]!;
        const lb: string = labels[bi]!;
        if (la !== lb) return la < lb;
      }
      return false;
    };
    for (let i: number = 0; i < n; ++i) {
      if (labels[i] !== minLabel) continue;
      for (const dir of [1, -1] as const) {
        if (bestStart < 0 || better(i, dir, bestStart, bestDir)) {
          bestStart = i;
          bestDir = dir;
        }
      }
    }
    const ordered: IAutoMovieVector3[] = new Array(n);
    for (let k: number = 0; k < n; ++k)
      ordered[k] = mapped[(bestStart + bestDir * k + n) % n]!;
    content.least([writeMapped(ordered)]);
  };
  content.text(surface.type);
  if (rolls !== undefined) {
    const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(side, rolls);
    content.ratios(x, y, z);
  }
  content.sorted((habit ?? []).map((point) => writeWay([point])));
  switch (surface.type) {
    case "point":
      return true;
    case "line":
      content.lengths(surface.radius);
      if (surface.closed) writeClosed(surface.points);
      else content.least([writeWay(surface.points)]);
      return true;
    case "patch":
      writeClosed(
        surface.outline.map(({ x, z }): IAutoMovieVector3 => ({ x, y: 0, z })),
      );
      return true;
    case "solid": {
      if (hand < 0) return false;
      const { id, material, ...solid }: IAutoMovieRigSolid = rig.links.find((
        link,
      ): boolean => link.id === on.id)!.solids.find(
        (one): boolean => one.id === surface.solid,
      )!;
      content.text(JSON.stringify(solid));
      return true;
    }
  }
}

/** The same closed way from each of its corners and in both senses. */
function turnsOf(
  points: readonly IAutoMovieVector3[],
): readonly (readonly IAutoMovieVector3[])[] {
  return [points, [...points].reverse()].flatMap((way) =>
    way.map((_, first: number): readonly IAutoMovieVector3[] => [
      ...way.slice(first),
      ...way.slice(0, first),
    ]),
  );
}
