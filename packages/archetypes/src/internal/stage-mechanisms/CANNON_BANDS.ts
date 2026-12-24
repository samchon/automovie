import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_CARRIAGE } from "../firearm-geometry/FIELD_GUN_CARRIAGE";
import { FIELD_GUN_SERVICE } from "../firearm-geometry/FIELD_GUN_SERVICE";
import { FIELD_GUN_SOURCE } from "../firearm-geometry/FIELD_GUN_SOURCE";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";
import { CANNON_GRIFFITHS } from "./CANNON_GRIFFITHS";
import { CANNON_SWIVEL } from "./CANNON_SWIVEL";

/** Griffiths' hundredweight, kilograms. */
const CWT: number = 112 * AutoMovieArchetypeUnits.POUND;

/** The cited band of each dimension a model leaves, by kind. */
export const CANNON_BANDS: Readonly<
  Record<
    AutoMovieArchetypeCannon.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeCannon.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  fieldGun: {
    length: AutoMovieArchetypeBand.metres(
      FIELD_GUN_TUBE.whole,
      FIELD_GUN_TUBE.whole,
      FIELD_GUN_SOURCE,
    ),
    trunnionHeight: AutoMovieArchetypeBand.metres(
      FIELD_GUN_CARRIAGE.trunnionHeight,
      FIELD_GUN_CARRIAGE.trunnionHeight,
      FIELD_GUN_SOURCE,
    ),
    wheelDiameter: AutoMovieArchetypeBand.metres(
      FIELD_GUN_CARRIAGE.wheel,
      FIELD_GUN_CARRIAGE.wheel,
      FIELD_GUN_SOURCE,
    ),
    track: AutoMovieArchetypeBand.metres(
      FIELD_GUN_CARRIAGE.track,
      FIELD_GUN_CARRIAGE.track,
      FIELD_GUN_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      FIELD_GUN_TUBE.mass +
        FIELD_GUN_CARRIAGE.mass +
        2 * FIELD_GUN_CARRIAGE.wheelMass,
      FIELD_GUN_TUBE.mass +
        FIELD_GUN_CARRIAGE.mass +
        2 * FIELD_GUN_CARRIAGE.wheelMass,
      `${FIELD_GUN_SOURCE}: the piece's 884 lb and the gun-carriage complete without implements, 900 lb`,
    ),
    ball: AutoMovieArchetypeBand.metres(
      FIELD_GUN_SERVICE.shot,
      FIELD_GUN_SERVICE.shot,
      "the 1861 Ordnance Manual, p. 34, shot table: the 6-pdr. shot's diameter, 3.58 in",
    ),
    bore: AutoMovieArchetypeBand.metres(
      FIELD_GUN_TUBE.bore,
      FIELD_GUN_TUBE.bore,
      FIELD_GUN_SOURCE,
    ),
  },
  navalGun: {
    length: AutoMovieArchetypeBand.metres(
      114 * AutoMovieArchetypeUnits.INCH,
      114 * AutoMovieArchetypeUnits.INCH,
      CANNON_GRIFFITHS,
    ),
    bore: AutoMovieArchetypeBand.metres(
      6.41 * AutoMovieArchetypeUnits.INCH,
      6.41 * AutoMovieArchetypeUnits.INCH,
      CANNON_GRIFFITHS,
    ),
    ball: AutoMovieArchetypeBand.metres(
      6.14 * AutoMovieArchetypeUnits.INCH,
      6.2 * AutoMovieArchetypeUnits.INCH,
      `${CANNON_GRIFFITHS}, p. 59: the 32-pounder's shot low and high gauges, 6.14 and 6.20 in, distinct from its 6.41 in bore`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      (56 + 13.75) * CWT,
      (56 + 13.75) * CWT,
      `${CANNON_GRIFFITHS}: the gun's 56 cwt and the carriage's 13 cwt 3 qr at 112 lb the hundredweight`,
    ),
  },
  mortar: {},
  swivelGun: {
    bore: AutoMovieArchetypeBand.metres(
      2.25 * AutoMovieArchetypeUnits.INCH,
      2.25 * AutoMovieArchetypeUnits.INCH,
      `${CANNON_SWIVEL}: calibre 2.25 in`,
    ),
  },
};
