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
import { CANNON_FIGURES } from "./CANNON_FIGURES";
import { CANNON_GRIFFITHS } from "./CANNON_GRIFFITHS";
import { CANNON_SWIVEL } from "./CANNON_SWIVEL";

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
    // Numeric catalogue readings for clients of Cannon.BANDS. The draw uses the component law.
    mass: AutoMovieArchetypeBand.value(
      "kg",
      809.20878808,
      noted(FIELD_GUN_SOURCE, "884 lb piece and 900 lb complete carriage without implements, 1,784 lb together"),
    ),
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
    mass: AutoMovieArchetypeBand.value(
      "kg",
      3543.46359444,
      noted(CANNON_GRIFFITHS, "56 cwt piece and 13 cwt 3 qr carriage including its trucks, 7,812 lb together"),
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      CANNON_FIGURES.navalGun.length,
      CANNON_GRIFFITHS,
    ),
    bore: AutoMovieArchetypeBand.value(
      "m",
      CANNON_FIGURES.navalGun.bore,
      CANNON_GRIFFITHS,
    ),
    ball: AutoMovieArchetypeBand.metres(
      6.14 * AutoMovieArchetypeUnits.INCH,
      6.2 * AutoMovieArchetypeUnits.INCH,
      noted(CANNON_GRIFFITHS, "p. 59: the 32-pounder's shot low and high gauges, 6.14 and 6.20 in, distinct from its 6.41 in bore"),
    ),
  },
  mortar: {},
  swivelGun: {
    bore: AutoMovieArchetypeBand.value(
      "m",
      CANNON_FIGURES.swivelGun.bore,
      noted(CANNON_SWIVEL, "calibre 2.25 in"),
    ),
  },
};
