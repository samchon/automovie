import type { IAutoMovieHumanBindingLimb, IAutoMovieHumanBindingPlane, IAutoMovieHumanCrotchBinding } from "@automovie/interface";
import { AutoMovieHumanLimbCapsule } from "../../../skeleton/AutoMovieHumanLimbCapsule";

import { release } from "./release";

export function place(
  limb: IAutoMovieHumanBindingLimb,
  crotch: number,
  ramp: number | undefined,
): void {
  const clear: IAutoMovieHumanBindingPlane | null = limb.clear;
  if (clear === null || crotch === Infinity) return;
  const knee: IAutoMovieHumanBindingLimb | undefined = limb.kids.find(
    (k: IAutoMovieHumanBindingLimb): boolean => k.planes.length !== 0,
  );
  const moved: IAutoMovieHumanCrotchBinding.IRelease = release(
    limb.from,
    clear.normal,
    crotch,
    AutoMovieHumanLimbCapsule.length(limb),
    knee === undefined ? 0 : knee.planes[0]!.half,
    ramp ?? clear.half,
    clear.half,
  );
  clear.at = moved.at;
  clear.half = moved.half;
}
