import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkPace,
  IAutoMovieMotionHumanWalkStation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WALK_STATION_FASTEST } from "./WALK_STATION_FASTEST";
import { WALK_STATION_TICK } from "./WALK_STATION_TICK";
import { WALK_STATION_TICKS } from "./WALK_STATION_TICKS";
import { WalkPath } from "../../internal/walk-footprints/WalkPath";
import { prepareWalkStationPoint } from "../../compose/locomotion/prepareWalkStationPoint";
import { walkStationRests } from "../../compose/locomotion/walkStationRests";

/*
 * A cadenced walk's way on its station: the share of its way its pelvis has
 * gone at each second of the walk, where the slot then projects onto that way
 * (its nearest point, as path following reads a target), never going back. A
 * gait whose cadence is called keeps its count, so it keeps its place by the
 * length of its steps (`WalkPace`'s way set from outside), as a drilled
 * soldier lengthens or shortens his pace to keep his dressing: it marks time
 * while the slot stands, steps short while the frame gathers speed and on the
 * inner flank of a wheel, and halts as the slot halts.
 *
 * The way is the stepping plan's own, from the feet's midpoint through the
 * resolved `via` to `to`, so a slot that swings round a corner the way cuts
 * holds the walker where it is rather than stretching every step. The slot is
 * read every `TICK`, and the pelvis goes no faster than `FASTEST` times the
 * walk's cruising speed: a walker who cannot keep up falls behind and closes
 * up once the slot slows or stops, and walks what is left once it rests.
 * Nothing when the gait draws its own tempo (`walkStation` keeps its station
 * by speed matching), when the walk keeps no station, or when the slot does
 * not move.
 * Parameter context: The walk's context, its station resolved.
 * Parameter gait: Whether the gait's cadence is called.
 * Parameter cruise: The walk's cruising speed, m/s.
 * Returns: The way to hand to the stepping plan, or nothing.
 */
export function walkStationCadenced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkStation.IStationed>,
  gait: Pick<IAutoMovieMotionHumanWalkGait, "called">,
  cruise: number,
): Pick<IAutoMovieMotionHumanWalkPace.IProps, "travel"> {
  const station: IAutoMovieMotionHumanFormation.IStation | undefined =
    context.params.station;
  if (station === undefined || gait.called !== true) return {};
  const { offset: start }: Pick<IAutoMovieMotionHumanActionContext, "offset"> = context;
  const span: number = walkStationRests(context, station) - start;
  if (span <= 0) return {};

  // The plan's own way, as the stepping plan lays it: from the feet's midpoint through `via` to `to`.
  const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
    context.entry.feet;
  const way: WalkPath = new WalkPath(
    [
      {
        x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
        y: 0,
        z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
      },
      ...(context.params.via ?? []),
      context.params.to,
    ].map(
      (q: IAutoMovieVector3): IAutoMovieVector3 => ({ x: q.x, y: 0, z: q.z }),
    ),
  );
  if (way.length < 1e-6) return {};
  const where: (t: number) => IAutoMovieVector3 = prepareWalkStationPoint(
    context,
    station,
  );
  const begins: IAutoMovieVector3 = where(start);
  const ends: IAutoMovieVector3 = where(start + span);
  if (Math.hypot(ends.x - begins.x, ends.z - begins.z) < 1e-6) return {};

  // The walker's ratio: where the slot projects onto the way, never back, no faster than it can step.
  const rate: number = (WALK_STATION_FASTEST * cruise) / way.length;
  const ratios: number[] = [0];
  for (
    let k: number = 1;
    ratios[k - 1]! < 1 - 1e-9 && k < WALK_STATION_TICKS;
    ++k
  ) {
    const slot: number =
      way.nearest(where(start + Math.min(span, k * WALK_STATION_TICK))) /
      way.length;
    const before: number = ratios[k - 1]!;
    ratios.push(
      k * WALK_STATION_TICK >= span
        ? Math.min(1, before + rate * WALK_STATION_TICK)
        : Math.max(before, Math.min(slot, before + rate * WALK_STATION_TICK)),
    );
  }
  return { travel: prepareTravel(ratios) };
}

/*
 * The ratio of its way a walker has gone at a second, from its ratio at each
 * tick.
 */
function prepareTravel(ratios: readonly number[]): (t: number) => number {
  return (t: number): number => {
    const entry: number = Math.max(0, t / WALK_STATION_TICK);
    const i: number = Math.floor(entry);
    if (i >= ratios.length - 1) return 1;
    return ratios[i]! + (ratios[i + 1]! - ratios[i]!) * (entry - i);
  };
}
