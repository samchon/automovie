import type {
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieGeometryError,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionRing,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentOutline } from "./IEnvironmentOutline";
import { admitEnvironmentNumber } from "./admitEnvironmentNumber";

/**
 * Admit a stated area and give it one direction round.
 *
 * @param outline The area.
 * @param path Where the content states it.
 * @param report Takes the finding on one that is no simple area.
 */
export function planEnvironmentOutline(
  outline: IAutoMovieEnvironmentOutline,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentOutline | null {
  const type: unknown = outline.type;
  if (outline.type === "rectangle") {
    const { x, z, width, depth } = outline;
    const coordinate = (name: "x" | "z", value: number): boolean =>
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum: null, maximum: null, unit: "m" },
        report,
      );
    const size = (name: "width" | "depth", value: number): boolean =>
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        report,
      );
    const admitted: boolean[] = [
      coordinate("x", x),
      coordinate("z", z),
      size("width", width),
      size("depth", depth),
    ];
    if (admitted.includes(false)) return null;
    return plan(
      [
        { x, y: z },
        { x: x + width, y: z },
        { x: x + width, y: z + depth },
        { x, y: z + depth },
      ],
      [],
      (at: number): string => SIDES[at]!,
    );
  }
  if (type !== "polygon") {
    report({
      kind: "parameter",
      axis: `${path}.type`,
      value: type,
      reason: `"${String(type)}" is no outline`,
      fix: 'state a "rectangle" or a "polygon"',
    });
    return null;
  }
  const readPoints = (
    points: readonly IAutoMovieEnvironmentPlanPoint[],
    where: string,
  ): IAutoMoviePlanarPoint[] | null => {
    let clear: boolean = true;
    const read: IAutoMoviePlanarPoint[] = points.map(
      (point: IAutoMovieEnvironmentPlanPoint, at: number): IAutoMoviePlanarPoint => {
        for (const axis of ["x", "z"] as const)
          if (
            !admitEnvironmentNumber(
              `${where}.${at}.${axis}`,
              point[axis],
              { minimum: null, maximum: null, unit: "m" },
              report,
            )
          )
            clear = false;
        return flatten(point);
      },
    );
    return clear ? read : null;
  };
  const outer: IAutoMoviePlanarPoint[] | null = readPoints(
    outline.vertices,
    `${path}.vertices`,
  );
  const holes: IAutoMoviePlanarPoint[][] = [];
  let clear: boolean = outer !== null;
  (outline.holes ?? []).forEach(
    (ring: readonly IAutoMovieEnvironmentPlanPoint[], at: number): void => {
      const read: IAutoMoviePlanarPoint[] | null = readPoints(
        ring,
        `${path}.holes.${at}`,
      );
      if (read === null) clear = false;
      else holes.push(read);
    },
  );
  if (!clear || outer === null) return null;
  return plan(outer, holes, (at: number, ring: number): string =>
    ring === 0 ? `${at}` : `holes.${ring - 1}.${at}`,
  );

  function plan(
    outside: IAutoMoviePlanarPoint[],
    inside: IAutoMoviePlanarPoint[][],
    name: (at: number, ring: number) => string,
  ): IEnvironmentOutline | null {
    const region: IAutoMovieResult<
      IAutoMovieRegionTriangulation,
      IAutoMovieGeometryError,
      null
    > = triangulateRegion(outside, inside, path);
    if (!region.success) {
      for (const error of region.errors)
        report({
          kind: "parameter",
          axis: path,
          value: error.value,
          reason: error.reason,
          fix: "state a simple ring, and holes strictly inside and apart",
          source: error,
        });
      return null;
    }
    const { rings, sourceIndices } = region.value;
    return {
      region: region.value,
      edges: rings.flatMap(
        ({ start, count }: IAutoMovieRegionRing, ring: number): string[] =>
          Array.from({ length: count }, (_: unknown, at: number): string => {
            const from: number = sourceIndices[start + at]! - start;
            const to: number = sourceIndices[start + ((at + 1) % count)]! - start;
            // A reversed ring runs each edge from its later vertex to its earlier.
            return name((from + 1) % count === to ? from : to, ring);
          }),
      ),
    };
  }
}

function flatten(point: IAutoMovieEnvironmentPlanPoint): IAutoMoviePlanarPoint {
  return { x: point.x, y: point.z };
}

/** The names of a rectangle's edges from its least corner round. */
const SIDES: readonly string[] = ["-z", "+x", "+z", "-x"];
