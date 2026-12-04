import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";

import type { IPassesResult } from "./IPassesResult";
import { ESTIMATES } from "./ESTIMATES";
import { chest } from "./chest";

/**
 * Where a driving line passes on the horse's `+X` side, in the horse's space,
 * and the neck strap it passes through: the bit ring at the mouth's side, the
 * neck strap's foot on the collar and its top over the crest, the strap's
 * ring halfway between, and the saddle's terret; the `-X` side's are their
 * mirror. `lay` builds on these places, and a vehicle reads them to give its
 * lines their length.
 * Parameter rig: The horse's rest rig.
 * Returns: The places, from the bit back.
 */
export function passes(
  rig: AutoMovieArchetypeEquine.IRig,
): Readonly<IPassesResult> {
  const r: number = ESTIMATES.strap;
  const foot: IAutoMovieVector3 = chest(rig, Math.PI / 3);
  const crest: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rig.crest,
    AutoMovieEngineVector3.create(0, r, 0),
  );
  return {
    bit: AutoMovieEngineVector3.create(
      rig.headRadius + r,
      rig.mouth.y,
      rig.mouth.z,
    ),
    foot,
    crest,
    ring: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(foot, crest),
      0.5,
    ),
    terret: AutoMovieEngineVector3.create(
      ESTIMATES.terret.x,
      rig.back + ESTIMATES.terret.rise,
      rig.hitch.z,
    ),
  };
}
