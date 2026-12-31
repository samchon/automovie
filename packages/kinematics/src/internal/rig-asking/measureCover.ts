import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRelationCovered,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICoverMeasure } from "./ICoverMeasure";
import type { ICoverSide } from "./ICoverSide";
import type { ICoverSurface } from "./ICoverSurface";
import { ballAround } from "./ballAround";
import { carryIntoLink } from "./carryIntoLink";
import { farthestMiss } from "./farthestMiss";
import { layCoverSurface } from "./layCoverSurface";
import { partOutline } from "./partOutline";
import { placeInLink } from "./placeInLink";

/** The axes of a link itself. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
/** Part of the tolerance by which a distance may be called too great. */
const FINE: number = 1 / 64;

/**
 * Measure how far a patch or a line lies wholly on one side of another surface.
 *
 * The number is 0 when it does. Otherwise it is negative by the distance of its farthest
 * point from that side, or by the depth to which it goes into a round one, whichever is
 * more. Each of them is a distance between two bodies that do not bend, so it changes by
 * no more than their points move. The side that misses least counts.
 *
 * @returns The measure, or what is missing for one, as a sentence.
 *
 * @reference [R. E. Moore, R. B. Kearfott and M. J. Cloud, Introduction to Interval Analysis (SIAM, 2009), Ch. 5 & 8](https://doi.org/10.1137/1.9780898717716): Lipschitz bounding-ball enclosure of rigid surface-cover distance over joint boxes.
 */
export function measureCover(
  rig: IAutoMovieResolvedRig,
  { of, on, tolerance = AutoMovieGeometryRigReadingOperations.PLACEMENT_ACCURACY }: IAutoMovieRigRelationCovered,
): ICoverMeasure | string {
  const [upper, lower] = [siteOf(of), siteOf(on)];
  if (typeof upper === "string") return upper;
  if (typeof lower === "string") return lower;
  const laid: ILaid | null = layOut(upper.surface, upper.frame);
  if (laid === null)
    return `The outline of site "${of}", whose surface is a ${upper.surface.type}.`;
  const bearing: ICoverSurface | string = layCoverSurface(
    lower.surface,
    lower.frame,
    lower.solids,
    laid.thick,
  );
  if (typeof bearing === "string")
    return `A flat patch or a line at site "${on}", whose surface ${bearing}.`;
  const { corners, closed, cells, thick } = laid;
  const distance = (
    carry: (corner: IAutoMovieVector3) => IAutoMovieVector3,
    breach?: number,
  ): number => {
    const around = corners.map(carry);
    const inside = cells.map((cell) => cell.map(carry));
    let least = Infinity;
    for (const side of bearing.sides) {
      least = Math.min(least, missOf(side, around, inside, breach));
      if (least === 0) break;
    }
    return least;
  };
  return {
    miss: (relative) => distance((corner) => placeInLink(relative, corner)),
    a: upper.link,
    b: lower.link,
    ballA: ballAround(corners, thick),
    ballB: bearing.ball,
    read: (places) => {
      const carry = (corner: IAutoMovieVector3): IAutoMovieVector3 => {
        const place: Float64Array = carryIntoLink(
          places,
          upper.link,
          corner,
          lower.link,
          STILL,
        );
        return { x: place[0]!, y: place[1]!, z: place[2]! };
      };
      return -distance(carry, tolerance);
    },
  };

  function missOf(
    { parts, sunk, above }: ICoverSide,
    around: readonly IAutoMovieVector3[],
    inside: readonly (readonly IAutoMovieVector3[])[],
    breach?: number,
  ): number {
    const height: number | null = above === null ? null : above(around, closed);
    if (height !== null) return height;
    const depth: number = sunk === null
      ? 0
      : inside.reduce((most, cell) => Math.max(most, sunk(cell)), 0);
    return farthestMiss(inside, parts, depth, FINE * tolerance, breach);
  }

  function siteOf(
    id: string,
  ): { readonly link: number; readonly frame: IAutoMovieRigidTransform; readonly surface: IAutoMovieRigSurface; readonly solids: readonly IAutoMovieRigSolid[] } | string {
    const site = rig.rig.sites?.find((one) => one.id === id);
    if (!site) return `A site named "${id}".`;
    const carrier: IAutoMovieRigSite["on"] = site.on;
    if (carrier.type !== "link")
      return `The shape of the loose part that carries site "${id}".`;
    return {
      link: rig.sites.find((one) => one.id === id)!.link,
      frame: carrier.frame,
      surface: site.surface,
      solids: rig.rig.links.find((link) => link.id === carrier.id)!.solids,
    };
  }

  function layOut(
    surface: IAutoMovieRigSurface,
    frame: IAutoMovieRigidTransform,
  ): ILaid | null {
    if (surface.type === "patch") {
      const place = ([x, z]: readonly [number, number]): IAutoMovieVector3 => placeInLink(
        frame,
        { x, y: 0, z },
      );
      const outline: readonly (readonly [number, number])[] = surface.outline.map(
        ({ x, z }) => [x, z] as const,
      );
      return {
        corners: outline.map(place),
        closed: true,
        cells: partOutline(outline).map((triangle) => triangle.map(place)),
        thick: 0,
      };
    }
    if (surface.type !== "line") return null;
    const line: readonly IAutoMovieVector3[] = surface.points.map((point) =>
      placeInLink(frame, point),
    );
    return {
      corners: line,
      closed: surface.closed,
      cells: line.slice(surface.closed ? 0 : 1).map((point, index) => [
        line[surface.closed ? (index + line.length - 1) % line.length : index]!,
        point,
      ]),
      thick: surface.radius,
    };
  }
}

/** What lies on a surface, in the axes of its link. */
interface ILaid {
  /** The corners in order around it or along it. */
  readonly corners: readonly IAutoMovieVector3[];
  readonly closed: boolean;
  /** The same as segments or triangles. */
  readonly cells: readonly (readonly IAutoMovieVector3[])[];
  /** Radius around the corners, metres. */
  readonly thick: number;
}
