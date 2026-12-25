import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRelationForce } from "./IRelationForce";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { addWrench } from "./addWrench";
import { loadCoordinates } from "./loadCoordinates";

/**
 * What each coordinate of a body has to give, by the forces that the contacts tell.
 *
 * A force that is not known leaves the loads open from its link inward. What hangs beyond has its load
 * all the same.
 *
 * The forces have to bear the motion: what is left at the root counts as none while a
 * shift of the forces by `near` would remove it. A body that the world carries leaves the
 * rest to it.
 *
 * @param near Metres.
 */
export function bearLoads(
  own: IWeighedBody,
  fixed: boolean,
  forces: readonly IRelationForce[],
  gravity: IAutoMovieVector3,
  near: number,
): IBorneLoads {
  const { distance, dot, length, mean, scale, subtract } = AutoMovieGeometryVector3;
  const wrenches: IWrench[] = [...own.wrenches];
  const points: IAutoMovieVector3[] = [];
  const open: Set<number> = new Set();
  let known: boolean = true;
  let pressed: number = 0;
  for (const { a, b, pass } of forces) {
    const passed = pass();
    if (!passed) {
      known = false;
      for (const { body, link } of [a, b])
        if (body === own.body)
          for (let at: number = link; at > 0 && !own.moved.parted.has(at); at = own.rig.links[at]!.parent)
            open.add(at);
      continue;
    }
    const { point } = passed;
    // The first side gets the opposite of what the second one gets.
    for (const [frame, factor] of [[a, 1], [b, -1]] as const)
      if (frame.body === own.body)
        wrenches[frame.link] =
          addWrench(wrenches[frame.link]!, passed, factor, subtract(point, own.centre));
    if (a.body === b.body) continue;
    pressed += length(passed.force);
    points.push(point);
  }
  const { loads, root } = loadCoordinates(own, wrenches);
  const told: Float64Array = loads.map((load, coordinate) =>
    (open.has(own.rig.coordinates[coordinate]!.link) ? NaN : load));
  return { loads: told, borne: known && (fixed || bearsRoot()) };

  function bearsRoot(): boolean {
    const pull: number = length(gravity);
    const height: number =
      points.length > 0 && pull > 0
        ? Math.abs(
            dot(scale(gravity, 1 / pull), subtract(own.centre, mean(points))),
          )
        : Math.max(
            ...own.moved.links.map(({ position }) => distance(position, own.centre)),
          );
    const whole: number = pressed > 0 ? pressed : own.mass * pull;
    return length(root.moment) <= near * whole && length(root.force) * height <= near * whole;
  }
}

/** The loads of a body by the forces that are known. */
interface IBorneLoads {
  /** Newtons or newton metres of each coordinate toward greater values, `NaN` where a force that is not known passes through it. */
  readonly loads: Float64Array;

  /** Whether every force is known and all of them together bear the motion. */
  readonly borne: boolean;
}
