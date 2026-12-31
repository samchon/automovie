import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { pairSurfaces } from "../surface-touch/pairSurfaces";
import { pinSurface } from "../surface-touch/pinSurface";
import type { AskedDirection } from "./AskedDirection";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import { tellMeasured } from "./tellMeasured";

/**
 * Find the surfaces of a relation that the asked directions read.
 *
 * The distance is that of one surface over the plane of a flat one, or that of the nearest
 * points where neither is flat or one is a ground. The slip of two flat ones is the way of
 * the second frame, and so is that of a single point over a flat first one. Of all others the
 * point of touch has a way on both surfaces, which is a sum over the time. So whoever asks
 * says where the upper one is at a known slip.
 *
 * A direction that nothing here can read asks for nothing, and what is wrong with it is told.
 * Where a side has no surface its frame stands for it.
 *
 * @param rolled Those places, or `null` at the second at which both begin to meet.
 * @param rests Where they come to rest, at that second alone. From then on the slip counts.
 */
export function askSurfaces(
  staging: IAutoMovieResolvedStaging,
  { frames, from }: IAutoMovieResolvedStatement,
  statement: number,
  directions: readonly AskedDirection[],
  rolled: readonly AutoMovieKinematicsStatementMeasuring.IRolled[] | null,
  findings: StagedFinding[],
  rests: ISurfacesAsk.IStand["at"] | null = null,
): IAskedSurfaces {
  const without = (...axes: readonly number[]): readonly AskedDirection[] => directions.map(
    (one: AskedDirection, axis: number) => (axes.includes(axis) ? null : one),
  );
  const [x, y, z] = directions;
  const slips: boolean = x !== null || z !== null;
  const plain: ISurfacesAsk = {
    from: slips && rests === null ? from : -1,
    height: null,
    rolls: null,
    ...(rests === null ? {} : { stands: { at: rests, still: true } }),
  };
  if (!slips && y === null) return { surfaces: plain, directions };
  const pair: ReturnType<typeof pairSurfaces> = pairSurfaces(
    staging,
    pinSurface(staging, frames[0]!),
    pinSurface(staging, frames[1]!),
  );
  if (pair.type === "none") {
    findings.push(tellMeasured(
      statement, "unsupported", "Two sites with surfaces",
      "The surfaces of a relation meet, and one of its frames has none. The frames meet in their place.",
      "Name a site with a surface on both sides, or let the frames meet.",
    ));
    return { surfaces: plain, directions };
  }
  if (pair.type === "grounds") {
    findings.push(tellMeasured(
      statement, "conflict", "One side that can move",
      "Both surfaces of the relation are grounds, which never move, so nothing can bring them together or hold them.",
      "Name the surface of a body that moves on one side.",
    ));
    return {
      surfaces: { from: -1, height: null, rolls: null },
      directions: without(0, 1, 2),
    };
  }
  const over: ISurfacesAsk.IHeight = pair.type === "flat"
    ? { plane: "a", over: pair.over, touch: null }
    : { plane: pair.first ? "b" : "a", over: pair.over, touch: pair.touch };
  const height: ISurfacesAsk.IHeight | null = y === null ? null : over;
  const round: boolean = pair.type === "round" &&
    !(pair.touch === null &&
    !pair.first &&
    isPoint(pair.over));
  if (!slips || !round) return { surfaces: { ...plain, height }, directions };
  if (rests !== null)
    return { surfaces: { ...plain, height, stands: { at: rests, still: false } }, directions };
  const reference: AutoMovieKinematicsStatementMeasuring.IRolled | undefined = rolled?.find(
    (one) => one.statement === statement,
  );
  if (rolled !== null && reference === undefined) {
    findings.push(tellMeasured(
      statement, "missing", "Where the round surface is after it has rolled",
      "How far a round surface has slipped is a sum over the time since both began to touch, and no place of it at a known slip is given, so the pose does not hold its slip.",
      "Follow the movement since the begin of the relation, and hand the place at this second on.",
    ));
    return {
      surfaces: { from: -1, height, rolls: null },
      directions: without(0, 2),
    };
  }
  return {
    surfaces: {
      from: -1,
      height,
      rolls: { ...over, reference: reference ?? null },
    },
    directions,
  };
}

/** Metres from its frame below which a point is the frame's own origin. */
const SAME: number = 1e-12;

/** What two surfaces that meet are asked. */
interface IAskedSurfaces {
  readonly surfaces: ISurfacesAsk;

  /** The six directions, without those that nothing can read. */
  readonly directions: readonly AskedDirection[];
}

/** Whether a surface is one point at the origin of its frame. */
function isPoint({ points, radius, disc }: ISurfacePoints): boolean {
  return points.length === 1 &&
    radius === 0 &&
    disc === null &&
    AutoMovieGeometryVector3.length(points[0]!) <= SAME;
}
