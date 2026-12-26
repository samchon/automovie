import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_CARRIAGE } from "./CART_CARRIAGE";
import { CART_PART_REFERENCE } from "./CART_PART_REFERENCE";
import { CART_READINGS } from "./CART_READINGS";

const { wheels, front, pole, shafts, stay, bodies, dash, back, hood, hook } = CART_PART_REFERENCE;

/**
 * Sizes a carrier has where its author states none and its kind's bands publish
 * none, metres and kilograms.
 *
 * - `trolley`: the EL 150 of Wanzl's catalogue of shopping trolleys, p. 29, is
 *   1029 x 595 x 971 mm on four swivel castors, its basket of 155 litres. The
 *   basket's depth here holds that volume. The castor's width, trail and height
 *   over its wheel are the TENTE 8377UOO125P62's 40 mm, 39 mm and 155 less 125
 *   mm. The other places, the wires, the tubes and the mass are estimated.
 * - `wheelbarrow`: the places of the frame and of the tray's floor, which no maker
 *   publishes, estimated after the picture in the M-130-L4's data sheet.
 * - The drawn kinds: the build of their wheels and axles is estimated, since no
 *   catalogue entry that was read gives it. The parts they share hold the sizes of
 *   `CART_PART_REFERENCE`, and a row states only what its kind has otherwise. A
 *   carriage's places are those of `CART_CARRIAGE`.
 *
 * @reference [Wanzl shopping trolleys](https://www.wanzl.com/Downloads/Prospekte/Retail/1193_Shopping-trolleys_EN.pdf):
 *   EL 150 overall dimensions and 155-litre basket on p. 29.
 * @reference [TENTE 8377UOO125P62](https://docs.rs-online.com/7e03/A700000012773310.pdf):
 *   castor wheel width, trail and overall height.
 */
export const CART_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeCart.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>
  >
> = {
  trolley: {
    length: 1.029,
    width: 0.595,
    handleHeight: 0.971,
    handleSpacing: 0.595,
    gripDiameter: 0.03,
    mass: 23,
    basketDepth: 0.3,
    rimDrop: 0.06,
    rearGap: 0.15,
    wire: 0.005,
    wirePitch: 0.03,
    frameTube: 0.025,
    castorInset: 0.1,
    castorSetback: 0.12,
    castorWidth: 0.04,
    castorTrail: 0.039,
    castorRise: 0.03,
    castorLeg: 0.01,
  },
  wheelbarrow: {
    handleSpacing: 0.59,
    trayHeight: 0.32,
    trayFloorLength: 0.45,
    trayFloorWidth: 0.35,
    trayNose: 0.3,
    trayBehind: 0.275,
    frameTube: 0.025,
    frameWall: 0.0015,
    frameWidth: 0.3,
    wheelRoom: 0.015,
    tyreDepth: 0.1,
    rimWidth: 0.04,
  },
  cart: {
    ...wheels,
    ...shafts,
    ...stay,
    ...bodies.bench,
    ...dash,
  },
  rickshaw: {
    wheelWidth: AutoMovieArchetypeUnits.INCH,
    tyreDepth: 0.008,
    rimDepth: 0.035,
    hubDiameter: 0.09,
    hubLength: 0.12,
    axleDiameter: 0.035,
    spokeDiameter: 0.016,
    ...shafts,
    ...back,
    ...hood,
    seatWidth: CART_READINGS.rickshawSeat,
    floorBoard: 0.04,
    floorBehind: 0.25,
    seatAhead: 0.2,
    footRoom: CART_READINGS.rickshawFootboard,
    benchDepth: 0.45,
    cushion: 0.05,
  },
  chariot: {
    wheelWidth: 0.035,
    tyreDepth: 0.008,
    rimDepth: 0.035,
    hubDiameter: 0.12,
    hubLength: 0.36,
    axleDiameter: 0.06,
    spokeDiameter: 0.03,
    ...bodies.platform,
    poleDiameter: 0.056,
  },
  limber: {
    wheelWidth: 0.065,
    tyreDepth: 0.013,
    rimDepth: 0.07,
    hubDiameter: 0.28,
    hubLength: 0.35,
    axleDiameter: 0.075,
    spokeDiameter: 0.04,
    ...bodies.chest,
    ...hook,
    poleDiameter: 0.08,
  },
  wagon: {
    wheelWidth: 0.05,
    tyreDepth: 0.013,
    rimDepth: 0.06,
    hubDiameter: 0.26,
    hubLength: 0.36,
    axleDiameter: 0.08,
    spokeDiameter: 0.04,
    ...bodies.bed,
    ...pole,
    ...front,
    houndDiameter: 0.05,
    turnGap: 0.01,
  },
  carriage: {
    wheelWidth: 0.035,
    tyreDepth: 0.012,
    rimDepth: 0.045,
    hubDiameter: 0.16,
    hubLength: CART_CARRIAGE.hubs,
    axleDiameter: 0.05,
    spokeDiameter: 0.028,
    frontLock: CART_CARRIAGE.lock,
    doorSwing: CART_CARRIAGE.swing,
    poleDiameter: 0.08,
    poleHitch: 0.1,
    houndDiameter: 0.04,
    turnGap: 0.05,
    wall: 0.04,
    board: 0.05,
    hubGap: 0.025,
    axleGap: 0.03,
    benchDepth: 0.5,
    benchGap: 0.05,
    backHeight: 0.7,
    pillar: 0.02,
    stile: 0.08,
    sillHeight: 0.6,
    pane: 0.005,
    boxRise: 0.3,
    boxDepth: 0.45,
    footDrop: 0.42,
    footboard: 0.03,
    postDiameter: 0.07,
    ironDiameter: 0.04,
  },
};
