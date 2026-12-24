import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { pointSurface } from "../motion-measuring/pointSurface";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { AskedDirection } from "./AskedDirection";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import { tellMeasured } from "./tellMeasured";

/** Metres from its frame below which a point is the frame's own origin. */
const SAME: number = 1e-12;

/** What two surfaces that meet are asked. */
interface IAskedSurfaces {
  readonly surfaces: ISurfacesAsk;

  /** The six directions, without those that nothing can read. */
  readonly directions: readonly AskedDirection[];
}

/**
 * Find the surfaces of a relation that the asked directions read.
 *
 * The distance is that of one surface over the plane of the other one, so one of them has to
 * be flat. The slip of two flat ones is the way of the second frame, and so is that of a
 * single point over the first one. Where one is round, its point of touch has a way on both
 * surfaces, which is a sum over the time. So whoever asks says where the round one is at a
 * known slip.
 *
 * A direction that nothing here can read asks for nothing, and what is wrong with it is told.
 * Where a side has no surface its frame stands for it.
 *
 * @param rolled Those places, or `null` at the second at which both begin to meet.
 */
export function askSurfaces(
  staging: IAutoMovieResolvedStaging,
  { frames, from }: IAutoMovieResolvedStatement,
  statement: number,
  directions: readonly AskedDirection[],
  rolled: readonly AutoMovieKinematicsStatementMeasuring.IRolled[] | null,
  findings: StagedFinding[],
): IAskedSurfaces {
  const without = (...axes: readonly number[]): readonly AskedDirection[] => directions.map((one: AskedDirection, axis: number) => (axes.includes(axis) ? null : one));
  const [x, y, z] = directions;
  const surface = (frame: IAutoMovieResolvedFrame): ISurfacePoints | null => {
    const fixed: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
    return fixed !== null && fixed.body >= 0 ? pointSurface(staging.bodies[fixed.body]!.rig, fixed) : null;
  };
  const slips: boolean = x !== null || z !== null;
  const plain: ISurfacesAsk = { from: slips ? from : -1, height: null, rolls: null };
  if (!slips && y === null) return { surfaces: plain, directions };
  const [a, b] = [surface(frames[0]!), surface(frames[1]!)];
  if (a === null || b === null) {
    findings.push(tellMeasured(
      statement, "unsupported", "Two sites with surfaces",
      "The surfaces of a relation meet, and one of its frames has none. The frames meet in their place.",
      "Name a site with a surface on both sides, or let the frames meet.",
    ));
    return { surfaces: plain, directions };
  }
  if (!a.flat && !b.flat) {
    findings.push(tellMeasured(
      statement, "uncalculated", "Two surfaces, one of which is flat",
      "Where two round surfaces touch is not calculated, so their distance and their slip count for nothing here.",
      "Name a site with a flat surface on one side, or let the frames meet in place of the surfaces.",
    ));
    return { surfaces: { from: -1, height: null, rolls: null }, directions: without(0, 1, 2) };
  }
  const over: ISurfacesAsk.IHeight = a.flat ? { plane: "a", over: b } : { plane: "b", over: a };
  const height: ISurfacesAsk.IHeight | null = y === null ? null : over;
  const round: boolean = !over.over.flat && !(over.plane === "a" && isPoint(over.over));
  if (!slips || !round) return { surfaces: { ...plain, height }, directions };
  const kept: readonly number[] = [0, 2].filter((axis: number): boolean => directions[axis]?.type === "kept");
  if (kept.length > 0)
    findings.push(tellMeasured(
      statement, "uncalculated", "Directions x and z that are held, bounded or open",
      "A round surface slips by a sum over the time, and the sum at the moment from which it is kept is not calculated, so the pose does not keep it.",
      "Hold the slip at the value that it has there.",
    ));
  const left: readonly AskedDirection[] = without(...kept);
  if (left[0] === null && left[2] === null) return { surfaces: { from: -1, height, rolls: null }, directions: left };
  const reference: AutoMovieKinematicsStatementMeasuring.IRolled | undefined = rolled?.find((one) => one.statement === statement);
  if (rolled !== null && reference === undefined) {
    findings.push(tellMeasured(
      statement, "missing", "Where the round surface is after it has rolled",
      "How far a round surface has slipped is a sum over the time since both began to touch, and no place of it at a known slip is given, so the pose does not hold its slip.",
      "Follow the movement since the begin of the relation, and hand the place at this second on.",
    ));
    return { surfaces: { from: -1, height, rolls: null }, directions: without(0, 2) };
  }
  return { surfaces: { from: -1, height, rolls: { ...over, reference: reference ?? null } }, directions: left };
}

/** Whether a surface is one point at the origin of its frame. */
function isPoint({ points, radius, disc }: ISurfacePoints): boolean {
  return points.length === 1 && radius === 0 && disc === null && AutoMovieGeometryVector3.length(points[0]!) <= SAME;
}
