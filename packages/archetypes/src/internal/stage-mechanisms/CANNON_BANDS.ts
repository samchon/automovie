import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_CARRIAGE } from "../firearm-geometry/FIELD_GUN_CARRIAGE";
import { FIELD_GUN_SERVICE } from "../firearm-geometry/FIELD_GUN_SERVICE";
import { FIELD_GUN_SOURCE } from "../firearm-geometry/FIELD_GUN_SOURCE";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";
import { CANNON_CWT } from "./CANNON_CWT";
import { CANNON_DOUGLAS } from "./CANNON_DOUGLAS";
import { CANNON_GRIFFITHS } from "./CANNON_GRIFFITHS";
import { CANNON_SWIVEL } from "./CANNON_SWIVEL";

/** The band of each dimension a model leaves, by kind. */
export const CANNON_BANDS: Readonly<
  Record<AutoMovieArchetypeCannon.Kind, Readonly<Partial<Record<AutoMovieArchetypeCannon.Dimension, IAutoMovieArchetypeBand>>>>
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
    muzzleVelocity: AutoMovieArchetypeBand.of(
      "m/s",
      FIELD_GUN_SERVICE.velocity,
      FIELD_GUN_SERVICE.velocity,
      "the 1861 Ordnance Manual, p. 393, Initial Velocities of Cannon-Balls, ballistic pendulum at Washington Arsenal: the 6-pdr. field-gun's shot at 1.25 lb, 1439 ft/s (https://archive.org/details/ordnancemanualfo00unitrich)",
    ),
    recoil: AutoMovieArchetypeBand.metres(
      FIELD_GUN_SERVICE.recoil.least,
      FIELD_GUN_SERVICE.recoil.most,
      'Gibbon, The Artillerist\'s Manual (1860), p. 272: "under some circumstances the 6-pdr. gun will recoil but 1 1/2 or 2 yards"; the run depends on the ground, the elevation and the charge (Roberts, p. 77), so the band is provisional',
      true,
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
    frontWheelDiameter: AutoMovieArchetypeBand.metres(
      19 * AutoMovieArchetypeUnits.INCH,
      19 * AutoMovieArchetypeUnits.INCH,
      `${CANNON_GRIFFITHS}: the land service's fore truck, borrowed for the sea carriage because no sea-service truck size was found (searched: the 1852 and 1866 US Navy instructions, Douglas 1860; records-cannon.md)`,
      true,
    ),
    wheelDiameter: AutoMovieArchetypeBand.metres(
      16 * AutoMovieArchetypeUnits.INCH,
      16 * AutoMovieArchetypeUnits.INCH,
      `${CANNON_GRIFFITHS}: the land service's hind truck, borrowed for the sea carriage because no sea-service truck size was found`,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      (56 + 13.75) * CANNON_CWT,
      (56 + 13.75) * CANNON_CWT,
      `${CANNON_GRIFFITHS}: the gun's 56 cwt and the carriage's 13 cwt 3 qr at 112 lb the hundredweight`,
    ),
    muzzleVelocity: AutoMovieArchetypeBand.of(
      "m/s",
      1600 * AutoMovieArchetypeUnits.FOOT,
      1600 * AutoMovieArchetypeUnits.FOOT,
      CANNON_DOUGLAS,
    ),
    recoil: AutoMovieArchetypeBand.metres(
      9 * AutoMovieArchetypeUnits.FOOT,
      9 * AutoMovieArchetypeUnits.FOOT,
      `${CANNON_DOUGLAS}; the run depends on the deck's slope and the charge, so the band is provisional`,
      true,
    ),
  },
  mortar: {},
  swivelGun: {
    length: AutoMovieArchetypeBand.metres(
      1,
      1,
      `${CANNON_SWIVEL}: its overall 1000 mm taken as the tube's length, provisional because the record does not say what the overall includes`,
      true,
    ),
    bore: AutoMovieArchetypeBand.metres(
      2.25 * AutoMovieArchetypeUnits.INCH,
      2.25 * AutoMovieArchetypeUnits.INCH,
      `${CANNON_SWIVEL}: calibre 2.25 in`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      60,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: an estimate, no swivel gun's weight being found (searched: Royal Museums Greenwich, the Industry wreck's exhibit, the National Park Service's manual, Griffiths; records-cannon.md)`,
      true,
    ),
  },
};
