import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { HORSE_LENGTHS } from "./HORSE_LENGTHS";

/**
 * The bone lengths no source read measures in a pony or a donkey, as fractions
 * of the height at the withers: the fore digit, the hind cannon with its tarsus,
 * the hind digit and the trunk's span from shoulder to hip.
 *
 * Each band states which value is drawn, the horse's (Kubo et al. 1992, Jpn J
 * Equine Sci 3:149, Table 4, thoroughbreds of about 1.62 m; `HORSE_LENGTHS`), as
 * a placeholder: equal ends are not a measured range of ponies or donkeys, and
 * the value is no evidence for either. Nothing else may cite these four as pony
 * or donkey data; they stay provisional until a source reads the points in them.
 */
export const EQUINE_BONE_BANDS: Readonly<
  Record<AutoMovieArchetypeEquine.Bone, IAutoMovieModelBand>
> = {
  foreDigit: bone("fore digit", HORSE_LENGTHS.fore[3]),
  hindCannon: bone("hind cannon", HORSE_LENGTHS.hind[2]),
  hindDigit: bone("hind digit", HORSE_LENGTHS.hind[3]),
  trunkSpan: bone("trunk span", HORSE_LENGTHS.trunk),
};

function bone(name: string, fraction: number): IAutoMovieModelBand {
  return AutoMovieArchetypeBand.of(
    "",
    fraction,
    fraction,
    `not measured for this species: the ${name} of a pony or a donkey was found in no source read; drawn with the horse's value (Kubo et al. 1992 Table 4, thoroughbreds) as a placeholder, which is no evidence for a pony or a donkey`,
    true,
  );
}
