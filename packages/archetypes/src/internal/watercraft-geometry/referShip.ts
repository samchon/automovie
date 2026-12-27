import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IShipForm } from "./IShipForm";

type Reference = Readonly<
  Partial<Record<AutoMovieArchetypeScenicShip.Dimension, number>>
>;

/** Sea water weighs about 1025 kg/m³ at the surface, fresh water 1000. */
const HULL: Reference = {
  water: 1025,
  walkway: 1,
  gate: 1.4,
  railHeight: 0.86,
  railRadius: 0.035,
  postSpacing: 1.5,
  rudderThickness: 0.05,
  rudderStock: 0.04,
};

const WHEEL: Reference = {
  helmAhead: 0.6,
  helmHeight: 0.95,
  helmWheel: 0.7,
  wheelTurn: 540,
  pedestalWidth: 0.36,
  pedestalDepth: 0.24,
  rudderTurn: 35,
};

/** What each helm adds. */
const HELM: Readonly<Record<IShipForm["helm"], Reference>> = {
  oar: {
    helmAhead: 0.5,
    helmHeight: 1,
    rudderTurn: 20,
    tiller: 1.3,
    tillerDiameter: 0.04,
    gripLength: 0.3,
  },
  wheel: WHEEL,
  house: {
    ...WHEEL,
    houseHeight: 2.15,
    houseSill: 1.05,
    houseWall: 0.12,
    housePane: 0.012,
    houseRoof: 0.14,
  },
};

const OARS: Reference = {
  benchHeight: 0.43,
  benchWidth: 0.7,
  benchDepth: 0.34,
  benchBoard: 0.07,
  lock: 0.45,
  lockAft: 0.3,
  oarLength: 4.4,
  oarInboard: 1.1,
  loom: 0.06,
  lockBar: 0.008,
  lockShank: 0.012,
  gripLength: 0.3,
  gripDiameter: 0.036,
  bladeLength: 0.6,
  bladeWidth: 0.15,
  bladeThickness: 0.025,
  bladeClear: 0.15,
  oarSweep: 50,
};

const SAILS: Reference = {
  mastRadius: 0.12,
  yardRadius: 0.055,
  sailFoot: 2.6,
  canvas: 0.002,
  sailBelly: 0.38,
};

/**
 * A ship's sizes that do not follow its hull, where its author states no other.
 * All are estimates for a fictional ship.
 */
export function referShip({ helm, oars, sails }: IShipForm): Reference {
  return {
    ...HULL,
    ...HELM[helm],
    ...(oars ? OARS : {}),
    ...(sails ? SAILS : {}),
  };
}
