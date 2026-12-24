import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IGearTie } from "./IGearTie";
import type { IRelationForce } from "./IRelationForce";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { addWrench } from "./addWrench";
import { loadCoordinates } from "./loadCoordinates";
import { shareTied } from "./shareTied";

/**
 * The greatest share of their strength that some coordinates need, where the contacts tell
 * every force on their body.
 *
 * Those forces have to bear the motion: what is left at the root counts as none while a
 * shift of the forces by `near` would remove it. A body that the world carries leaves the
 * rest to it.
 *
 * @param near Metres.
 * @returns `null` where a force is not known or too much is left at the root.
 */
export function directEffort(
  own: IWeighedBody,
  fixed: boolean,
  forces: readonly IRelationForce[],
  { alone, together, ties }: IWorking,
  gravity: IAutoMovieVector3,
  near: number,
): number | null {
  const { distance, dot, length, mean, scale, subtract } = AutoMovieGeometryVector3;
  const wrenches: IWrench[] = [...own.wrenches];
  const points: IAutoMovieVector3[] = [];
  let pressed: number = 0;
  for (const { a, b, pass } of forces) {
    const passed = pass();
    if (!passed) return null;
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
  if (!fixed) {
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
    if (
      !(length(root.moment) <= near * whole &&
      length(root.force) * height <= near * whole)
    )
      return null;
  }
  return Math.max(
    together.length > 0 ? shareTied(loads, together, ties) : 0,
    ...alone.map(({ coordinate, raising, lowering }) => {
      const load: number = loads[coordinate]!;
      return load === 0 ? 0 : Math.abs(load) / (load > 0 ? raising : lowering);
    }),
  );
}

/** What the asked coordinates can give. */
interface IWorking {
  /** Those that bear their own load alone. */
  readonly alone: readonly ICoordinateStrength[];

  /** The others, with all that couplings tie to them. They bear their loads together. */
  readonly together: readonly ICoordinateStrength[];

  /** What the couplings pass on. */
  readonly ties: readonly IGearTie[];
}
