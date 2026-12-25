import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { noted } from "../authored-measures/noted";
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
      Partial<Record<AutoMovieArchetypeCannon.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  fieldGun: {
    length: AutoMovieArchetypeBand.value(
      "m",
      FIELD_GUN_TUBE.whole,
      FIELD_GUN_SOURCE,
    ),
    trunnionHeight: AutoMovieArchetypeBand.value(
      "m",
      FIELD_GUN_CARRIAGE.trunnionHeight,
      FIELD_GUN_SOURCE,
    ),
    wheelDiameter: AutoMovieArchetypeBand.value(
      "m",
      FIELD_GUN_CARRIAGE.wheel,
      FIELD_GUN_SOURCE,
    ),
    track: AutoMovieArchetypeBand.value(
      "m",
      FIELD_GUN_CARRIAGE.track,
      FIELD_GUN_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      FIELD_GUN_TUBE.mass +
        FIELD_GUN_CARRIAGE.mass +
        2 * FIELD_GUN_CARRIAGE.wheelMass,
      noted(FIELD_GUN_SOURCE, "the piece's 884 lb and the gun-carriage complete without implements, 900 lb"),
    ),
    ball: AutoMovieArchetypeBand.value(
      "m",
      FIELD_GUN_SERVICE.shot,
      {
        type: "document",
        title: "The Ordnance Manual for the Use of the Officers of the United States Army (1861)",
        place: "p. 34, shot table",
        reads: "the 6-pdr. shot's diameter, 3.58 in",
      },
    ),
    bore: AutoMovieArchetypeBand.value(
      "m",
      FIELD_GUN_TUBE.bore,
      FIELD_GUN_SOURCE,
    ),
  },
  navalGun: {
    length: AutoMovieArchetypeBand.value(
      "m",
      114 * AutoMovieArchetypeUnits.INCH,
      CANNON_GRIFFITHS,
    ),
    bore: AutoMovieArchetypeBand.value(
      "m",
      6.41 * AutoMovieArchetypeUnits.INCH,
      CANNON_GRIFFITHS,
    ),
    ball: AutoMovieArchetypeBand.metres(
      6.14 * AutoMovieArchetypeUnits.INCH,
      6.2 * AutoMovieArchetypeUnits.INCH,
      noted(CANNON_GRIFFITHS, "p. 59: the 32-pounder's shot low and high gauges, 6.14 and 6.20 in, distinct from its 6.41 in bore"),
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      (56 + 13.75) * CWT,
      noted(CANNON_GRIFFITHS, "the gun's 56 cwt and the carriage's 13 cwt 3 qr at 112 lb the hundredweight"),
    ),
  },
  mortar: {},
  swivelGun: {
    bore: AutoMovieArchetypeBand.value(
      "m",
      2.25 * AutoMovieArchetypeUnits.INCH,
      noted(CANNON_SWIVEL, "calibre 2.25 in"),
    ),
  },
};
