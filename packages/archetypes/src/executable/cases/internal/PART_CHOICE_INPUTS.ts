import { STORAGE_MODELS } from "../../../internal/storage-mechanisms/STORAGE_MODELS";
import { TABLE_SIZES } from "../../../internal/table-geometry/TABLE_SIZES";

type Input = Readonly<Record<string, unknown>>;

/** An own body of each family of carriers, metres. */
const CARRIERS = {
  cart: { track: 1.4, wheelDiameter: 1.1 },
  rickshaw: { length: 2.05, width: 0.95, wheelDiameter: 1.05 },
  chariot: { floorWidth: 1.01, floorDepth: 0.45, railHeight: 0.74, poleLength: 2.5, wheelDiameter: 0.9 },
  carriage: { length: 3.6, width: 1.7, height: 1.95, wheelbase: 2.4, frontWheelDiameter: 0.95, wheelDiameter: 1.2 },
} as const;

/** The van whose maker offers two tyres, and the pickup that is offered on two others. */
const VAN = { kind: "van" } as const;
const PICKUP = { kind: "pickup", model: "ranger4x4" } as const;

/**
 * What a call states beside one choice, by the export of the part, where the type leaves open
 * what the choice needs. The key is the name of a whole call, one input with its value, or an
 * input whose values all need the same.
 *
 * Some inputs belong to one kind of a family. An author's own `specimen` has no size until its
 * author states it. And some sizes come only with others, such as a door with the car over it.
 */
export const PART_CHOICE_INPUTS: Readonly<Record<string, Readonly<Record<string, Input>>>> = {
  AutoMovieArchetypeArmour: { side: { kind: "gauntlet" } },
  AutoMovieArchetypeAtm: { "sizes=specimen": { width: 0.7, height: 1.6, depth: 0.75, mass: 300 } },
  AutoMovieArchetypeBall: {
    hollow: { diameter: 0.22, massKg: 0.4 },
    "shape=sphere": { diameter: 0.22, massKg: 0.4 },
    "shape=oval": { diameter: 0.19, length: 0.28, massKg: 0.4 },
    "shape=disc": { diameter: 0.08, length: 0.03, massKg: 0.17 },
  },
  AutoMovieArchetypeBar: {
    wall: { kind: "grab" },
    "source=specimen": { diameter: 0.03, height: 2.2, length: 1.1 },
  },
  AutoMovieArchetypeBeverageSingleUse: { lid: { kind: "takeawayCup" } },
  AutoMovieArchetypeBoard: {
    "source=specimen": { width: 1.5, height: 1, depth: 0.03, mount: 0.9, tray: 0.07 },
  },
  AutoMovieArchetypeBoat: {
    // The sheet of this hull gives no draft.
    "kind=rowboat model=whitehall17": { draft: 0.15 },
    "kind=own": {
      form: { stern: "transom", rowing: "sculls" },
      length: 4, beam: 1.2, depth: 0.5, draft: 0.15, mass: 60,
      oarLength: 2.6, oarInboard: 0.6, bladeLength: 0.5, bladeWidth: 0.12, bladeClear: 0.1,
    },
    // Keep the same blade in both fitted cases. Only the bare hull omits its measurements.
    "kind=own oars=none": { bladeWidth: undefined, bladeClear: undefined },
  },
  AutoMovieArchetypeBollard: { "source=specimen": { diameter: 0.15, height: 1.1, mass: 40 } },
  AutoMovieArchetypeBow: { spanning: { kind: "crossbow" } },
  AutoMovieArchetypeCar: {
    "tyre=r16c": VAN,
    "tyre=r17c": VAN,
    "tyre=r17": PICKUP,
    "tyre=r18": PICKUP,
  },
  AutoMovieArchetypeCarriage: { "model=specimen": CARRIERS.carriage },
  AutoMovieArchetypeCart: {
    "kind=cart model=specimen": CARRIERS.cart,
    "kind=rickshaw model=specimen": CARRIERS.rickshaw,
    "kind=chariot model=specimen": CARRIERS.chariot,
    "kind=carriage model=specimen": CARRIERS.carriage,
    "kind=own": {
      carrier: { axles: 1, body: "bed", draught: "hands" },
      mass: 40, wheelDiameter: 0.7, track: 1.1, length: 1.2, width: 0.7, bedDepth: 0.25,
      gripHeight: 0.9, gripLength: 0.3, shaftSpacing: 0.55, shaftLength: 0.9,
    },
  },
  AutoMovieArchetypeCellFront: {
    "source=specimen": {
      width: 0.9, height: 2.2, diameter: 0.03, spacing: 0.12, brace: 0.4, flat: 0.008, flatWidth: 0.05, mass: 6,
    },
  },
  AutoMovieArchetypeChariot: { "model=specimen": CARRIERS.chariot },
  AutoMovieArchetypeDrinkware: { model: { kind: "beerBottle" } },
  AutoMovieArchetypeElevator: {
    "car=2100": { doorway: "2000" },
    "doorway=2200": { car: "2300" },
    "doorway=2300": { car: "2400" },
  },
  AutoMovieArchetypeFood: { model: { kind: "apple" } },
  AutoMovieArchetypeGate: {
    "sizes=specimen": { width: 0.2, height: 1, length: 0.7, barrier: 0.85, reach: 0.43, arm: 0.035, mass: 70 },
  },
  AutoMovieArchetypeHandhold: {
    strap: { kind: "strap" },
    "sizes=specimen": { diameter: 0.035, height: 2.1 },
  },
  AutoMovieArchetypeHorseCart: { "model=specimen": CARRIERS.cart },
  AutoMovieArchetypePayStation: {
    "sizes=specimen": { width: 0.32, height: 1.4, depth: 0.35, mass: 60 },
  },
  AutoMovieArchetypeRickshaw: { "model=specimen": CARRIERS.rickshaw },
  AutoMovieArchetypeRowboat: { "model=whitehall17": { draft: 0.15 } },
  AutoMovieArchetypeScenicShip: {
    "kind=own": {
      form: { lines: "fine", built: "wood", helm: "oar", oars: true, sails: true },
      length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65,
      masts: [{ at: 0, height: 8, yards: 1 }],
    },
  },
  AutoMovieArchetypeSignPost: { "source=specimen": { head: 0.7 } },
  AutoMovieArchetypeStorage: kindsOf("model", STORAGE_MODELS),
  AutoMovieArchetypeTable: kindsOf("size", TABLE_SIZES),
  AutoMovieArchetypeTrafficCone: {
    "source=specimen": { height: 0.5, base: 0.3, baseHeight: 0.03, foot: 0.22, tip: 0.06, mass: 2 },
  },
  AutoMovieArchetypeValve: { "source=specimen": { bore: 0.09, height: 0.6, wheel: 0.26 } },
  AutoMovieArchetypeWatch: { crownSide: { crownDiameter: 0.006 } },
  AutoMovieArchetypeWheelchair: {
    "model=specimen": {
      seatWidth: 0.43, seatDepth: 0.43, seatHeight: 0.49, backHeight: 0.43, backAngle: 10, armHeight: 0.22, footDrop: 0.4,
      wheelDiameter: 0.61, casterDiameter: 0.18, length: 1.02, width: 0.62, height: 0.93, mass: 15,
    },
  },
};

/** The kind that offers each listed name. */
function kindsOf(
  axis: string,
  listed: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
): Readonly<Record<string, Input>> {
  return Object.fromEntries(
    Object.entries(listed).flatMap(([kind, rows]) =>
      Object.keys(rows).map((name) => [`${axis}=${name}`, { kind }])),
  );
}
