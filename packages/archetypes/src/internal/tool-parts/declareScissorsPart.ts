import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SCISSORS_SIZE } from "../handheld-accessories/SCISSORS_SIZE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

/** Household scissors, flat and shut, on the shear of two blades and two rings. */
export function declareScissorsPart(
  params: AutoMovieArchetypeScissors.IPartParams,
): IAutoMoviePartAssembly {
  const { length, blade, bladeWidth, thickness, overlap, ring, bow, mass } = SCISSORS_SIZE;
  const { size, kg } = ownSizes(
    { length, blade, bladeWidth, thickness, overlap, ring, bow, mass },
    params,
    [params.bowHeight, params.screw, params.fingerHandle, params.thumbHandle],
  );
  const outer: IObjectPart.Measure = sum<string>(scaled<string>(0.5, size.ring), size.bow);
  return AutoMovieArchetypeShear.create({
    bladeLength: size.blade,
    bladeWidth: size.bladeWidth,
    thickness: size.thickness,
    overlap: size.overlap,
    // The rings end where the stated length does.
    shankLength: difference<string>(
      difference<string>(size.length, size.blade),
      scaled<string>(2, outer),
    ),
    ringBore: size.ring,
    rimWidth: size.bow,
    rimHeight: params.bowHeight,
    screw: params.screw,
    opening: params.opening ?? SCISSORS_SIZE.opening,
    handedness: params.handedness,
    fingerHandle: params.fingerHandle,
    thumbHandle: params.thumbHandle,
    kg,
  });
}
