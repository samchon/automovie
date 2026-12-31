import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagedParted,
  IAutoMovieStagedPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementCurves } from "../motion-measuring/IMovementCurves";
import { steadyCurve } from "./steadyCurve";

/**
 * See a movement from a frame that goes on at an even speed and is where the world is at one second.
 *
 * No force changes there, so whatever rides on something fast can be bounded as if that stood almost still.
 *
 * @param velocity Metres per second.
 * @returns `null` where a root or a link that came off has no curve that goes along, as {@link steadyCurve} tells.
 */
export function steadyMovement(
  { curves, bodies }: IMovementCurves,
  velocity: IAutoMovieVector3,
  second: number,
): IMovementCurves | null {
  const all: IAutoMovieStagedCurve[] = [...curves];
  let isWhole: boolean = true;
  const steady = <Laid extends IAutoMovieStagedPlacement | IAutoMovieStagedParted>(laid: Laid): Laid => {
    const curve: IAutoMovieStagedCurve | null = steadyCurve(curves[laid.place]!, velocity, second);
    if (curve) return { ...laid, place: all.push(curve) - 1 };
    isWhole = false;
    return laid;
  };
  const seen: IMovementCurves.IBody[] = [];
  // A body that nobody reads has no entry, and one that is held goes with its holder.
  bodies.forEach((body, number) => {
    seen[number] = {
      ...body,
      placements: body.placements.map((one) => (one.type === "free" ? steady(one) : one)),
      ...(body.parted && { parted: body.parted.map(steady) }),
    };
  });
  return isWhole ? { curves: all, bodies: seen } : null;
}
