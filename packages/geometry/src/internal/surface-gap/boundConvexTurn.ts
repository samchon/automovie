import type { IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationHull } from "../shape-separation/prepareSeparationHull";
import { separateCores } from "../shape-separation/separateCores";
import { distance } from "../vectors/vector3/distance";
import { scale } from "../vectors/vector3/scale";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapTurn } from "./ISurfaceGapTurn";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { gapToSurfaceNode } from "./gapToSurfaceNode";

/** The centre of the ball, whose radius changes no normal. */
const POINT: ISeparationCore = prepareSeparationHull([{ x: 0, y: 0, z: 0 }], 0);

/** Room for the roundings of a few sums and products. */
const ROOM: number = 8 * Number.EPSILON;

/**
 * Bound how the nearest normal of convex parts turns along a way that stays beside a straight one.
 *
 * Let two points be at least `r` from a convex part. Grow the part by `r` and take the nearest places on
 * it, which are no farther apart than the points. The normals `m` and `n` there and the places `x` and `y`
 * satisfy `(x - y) · (m - n) >= r |m - n|²`, because the places on the part itself are monotone in the
 * normal. So `|m - n|` is at most the distance of the points over `r`. A part with a radius has the normals
 * of the core inside it, which is farther away by that radius.
 *
 * The distance to a part changes by no more than the way, so it is at least half of what both ends keep
 * together beyond the length of the way. Another part can become the nearest only after both distances
 * have met, each by its own share of the way.
 *
 * A place beside the way is farther from the begin by that length, and its distances differ by no more.
 *
 * Faces and edges of one convex part are not told apart. Its normal has no jump.
 *
 * @param beside Metres by which the true centre may lie beside the straight way at any share.
 */
export function boundConvexTurn(
  { nodes, skips, floor, cores }: ISurfaceGapBody,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  work: ISurfaceGapWorkspace,
  beside: number,
): ISurfaceGapTurn {
  const way: number = distance(from, to) * (1 + ROOM);
  /** What two distances can come nearer to each other by at most. */
  const meet: number = 2 * (way + beside);
  const parts: IPartReading[] = [];
  let nearest: IPartReading | undefined;
  for (let node: number = 0; node < skips.length;) {
    // A part that is farther than this at the begin is the nearest nowhere.
    if (nearest && gapToSurfaceNode({ nodes, floor }, node, from, from, 0) > (nearest.high + meet) * (1 + ROOM)) {
      node = skips[node]!;
      continue;
    }
    const first: number = nodes[8 * node + 6]!;
    for (let part: number = first; part < first + nodes[8 * node + 7]!; ++part) {
      const read: IPartReading = { part, ...measure(cores![part]!, from) };
      parts.push(read);
      if (!nearest || read.high < nearest.high) nearest = read;
    }
    ++node;
  }
  const { part, low, high, normal, tilt }: IPartReading = nearest!;
  if (low <= beside)
    return {
      normal: low > 0 ? normal : null, turn: Math.PI, alone: { from: 0, to: 0, turn: low > 0 ? Math.PI : 0 },
      change: { type: "surface", by: null }, least: 0, most: (Math.max(0, high) + way + beside) * (1 + ROOM), ground: null,
    };

  let share: number = 1;
  let least: number = Infinity;
  let most: number = Infinity;
  /** What the nearest part of the begin keeps from the straight way at least. */
  let kept: number = 0;
  for (const other of parts) {
    if (other.low > (high + meet) * (1 + ROOM)) continue;
    const end = measure(cores![other.part]!, to);
    const least1: number = Math.max(0, other.low - way, (other.low + end.low - way) / 2) * (1 - ROOM);
    least = Math.min(least, least1);
    if (other.part === part) {
      // The distance to a convex part is convex along the way, so it is greatest at an end.
      most = Math.max(high, end.high);
      kept = least1;
    } else share = Math.min(share, meetsAt(other.low - high - 2 * beside));
  }
  // At half of the straight way to a possible touch the normal is still known within 60 degrees.
  const touch: number = kept > beside ? 1 : meetsAt(low - beside);
  const type: "open" | "jump" = touch < share ? "open" : "jump";
  share = Math.min(share, touch);
  const turn: number = share === 1 ? turnOver(way, kept) : Math.PI;
  return {
    normal,
    turn,
    alone: { from: 0, to: share, turn: turnOver(share * way, Math.max(kept, low - share * way)) },
    change: share === 1 ? null : { type, by: null },
    least: Math.max(0, least - beside) * (1 - ROOM),
    most: (most + beside) * (1 + ROOM),
    ground: turn < Math.PI ? turn : null,
  };

  /** The share at which two bounds that each move by the way have used up what lies between them. */
  function meetsAt(room: number): number {
    if (!(room > 0)) return 0;
    return room >= 2 * way ? 1 : (room / (2 * way)) * (1 - ROOM);
  }

  /** The turn up to a place beside a part of the straight way, all of which keeps a distance. */
  function turnOver(length: number, near: number): number {
    const reach: number = near * (1 - ROOM) - beside + Math.max(0, cores![part]!.radius);
    if (reach <= 0) return Math.PI;
    const half: number = ((length + beside) / (2 * reach)) * (1 + ROOM);
    return half < 1 ? Math.min(Math.PI, (2 * asinBinary64(half) + tilt) * (1 + ROOM)) : Math.PI;
  }

  /**
   * Bounds of the distance of a point, and the normal from the part to it.
   *
   * A normal is read from a place of the part or from a plane beside it. Its cosine to the true one is at
   * least the lower bound of the distance over the upper one either way.
   */
  function measure(core: ISeparationCore, { x, y, z }: IAutoMovieVector3): Omit<IPartReading, "part"> {
    const { placed, separation, trial } = work;
    placed.set([x, y, z, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
    separateCores(POINT, placed, 0, core, placed, 7, Infinity, separation, trial);
    const { certified, sphere, under, over } = separation;
    const normal: IAutoMovieVector3 = scale(trial.normal, -1);
    // The normal of a certified distance is the rounded true one.
    if (certified) return { low: sphere.near, high: sphere.far, normal, tilt: ROOM };
    const [low, high] = [trial.distance - under, trial.distance + over];
    const cosine: number = low / high;
    return { low, high, normal, tilt: low > 0 ? asinBinary64(Math.sqrt((1 - cosine) * (1 + cosine))) + ROOM : Math.PI };
  }
}

/** How far the begin of the way is from one convex part. */
interface IPartReading {
  readonly part: number;
  readonly low: number;
  readonly high: number;
  readonly normal: IAutoMovieVector3;
  /** Radians by which that normal can be off. */
  readonly tilt: number;
}
