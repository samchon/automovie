import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { humanToothLabialAxis } from "./humanToothLabialAxis";

/** Metres by which each crown is grown, and within which the drop is found. */
const MARGIN: number = HUMAN_MOUTH_CLOSED / 1000;

/** Farthest that two grown crowns surely stay apart, with the rounding of their bounds. */
const REACH: number = 2 * MARGIN + 1e-12;

/**
 * Free space required below the nominal occlusion. Each hull uses the
 * crown's width between its contacts on the arch. A crown meets those of its own
 * side.
 * The convex hull can overestimate the space needed between rounded cusps.
 *
 * @param teeth Placed crowns in the nominal bite.
 * @returns Downward translation of the entire lower arch, mm.
 */
export function humanBiteClearance(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): number {
  const rows: Record<"upper" | "lower", IAutoMovieHumanToothPlacement[]> = { upper: [], lower: [] };
  const sides = { upper: 0, lower: 0 };
  const side = (tooth: IAutoMovieHumanToothPlacement): number => tooth.side === "left" ? 1 : 2;
  for (const tooth of teeth) {
    if (tooth.crown.missing) continue;
    rows[tooth.jaw].push(tooth);
    sides[tooth.jaw] |= side(tooth);
  }
  function row(jaw: "upper" | "lower", opposing: number): ICrown[] {
    const crowns: ICrown[] = [];
    for (const tooth of rows[jaw]) {
      if ((opposing & side(tooth)) !== 0) crowns.push(bound(tooth));
      else humanToothLabialAxis(tooth.axis, tooth.out);
    }
    return crowns;
  }
  const lower: ICrown[] = row("lower", sides.upper);
  const pairs: readonly IPair[] = row("upper", sides.lower)
    .flatMap((a) => lower.filter((b) => meetsBeside(a, b)).map((b): IPair => ({ a, b, height: b.maxY - a.minY })))
    // The pair that lies deepest in each other settles the drop, and the others are only tested.
    .sort((one, other) => other.height - one.height);
  if (pairs.length === 0) return 0;
  const cores: Map<ICrown, Separation.ISeparationCore> = new Map();
  /** The hull of a crown, prepared once a pair asks for it. */
  function solid(crown: ICrown): Separation.ISeparationCore {
    let core: Separation.ISeparationCore | undefined = cores.get(crown);
    if (!core)
      cores.set(crown, core = Separation.prepareSeparationHull(crown.points, MARGIN));
    return core;
  }
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const moved: Float64Array = still.slice();
  const found: Separation.ISeparation = Separation.createSeparation();
  let drop: number = 0;
  for (const { a, b, height } of pairs) {
    if (height - drop + REACH < 0) break;
    const [upper, under] = [solid(a), solid(b)];
    const work: Separation.ISeparationWorkspace = Separation.createSeparationWorkspace(
      [upper, under],
    );
    /** Whether the crowns come closer than this after the lower one has slid down. */
    const meet = (
      slide: number,
      within: number,
      out: Separation.ISeparation | null,
    ): boolean => {
      moved[1] = -slide;
      return Separation.separateCores(
        upper,
        still,
        0,
        under,
        moved,
        0,
        within,
        work,
        out,
      );
    };
    if (!meet(drop, 0, null)) continue;
    // The Minkowski difference is convex, so the vertical ray leaves it once, no later than where
    // the heights are apart. From there the lower crown may rise until it meets the plane that
    // separates both. Half a margin is left, so each place stays clear.
    let slide: number = height + 4 * MARGIN;
    while (slide - drop > MARGIN) {
      meet(slide, Infinity, found);
      const rise: number = found.normal.y < 0
        ? -found.distance / found.normal.y
        : 0;
      if (rise > MARGIN)
        slide = Math.max(drop + MARGIN / 2, slide - rise + MARGIN / 2);
      else if (!meet(slide - MARGIN, 0, null)) slide -= MARGIN;
      else break;
    }
    drop = slide;
  }
  return drop * 1000;
}

/** Two crowns of one side, by how far the lower one reaches above the edge of the upper one. */
interface IPair {
  readonly a: ICrown;
  readonly b: ICrown;
  readonly height: number;
}

/** Whether two crowns of one side can meet when one of them moves up or down. */
function meetsBeside(a: ICrown, b: ICrown): boolean {
  return a.side === b.side &&
    a.maxX + REACH >= b.minX && b.maxX + REACH >= a.minX &&
    a.maxZ + REACH >= b.minZ && b.maxZ + REACH >= a.minZ;
}

interface ICrown {
  readonly side: IAutoMovieHumanToothPlacement["side"];
  readonly points: readonly IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Bound the crown by the readings of its sketches and its tip, in metres. */
function bound(tooth: IAutoMovieHumanToothPlacement): ICrown {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const points: IAutoMovieVector3[] = [];
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  function append(place: AutoMovieVector3Tuple): void {
    const [x, y, z] = [place[0] / 1000, place[1] / 1000, place[2] / 1000];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    points.push({ x, y, z });
  }
  append(crown.tip);
  for (const { above, outline } of crown.rows)
    for (const reading of outline) append(crown.at(above, reading));
  return { side: tooth.side, points, minX, maxX, minY, maxY, minZ, maxZ };
}
