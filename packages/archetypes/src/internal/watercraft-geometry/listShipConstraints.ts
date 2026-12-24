import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IShipForm } from "./IShipForm";

type Row = IAutoMovieModelConstraint<AutoMovieArchetypeScenicShip.Dimension>;

const SHIP: readonly Row[] = [
  {
    terms: { keelWidth: 1, stemWidth: -1 },
    minimum: 0,
    reason: "The mass is no less than a hull of this draft and form displaces.",
  },
  {
    terms: { waterline: 1, keelWidth: -1 },
    minimum: 0,
    reason: "The mass is no more than a hull of this draft and form displaces.",
  },
  {
    terms: { beam: 1, waterline: -1 },
    minimum: 0,
    reason: "The sides do not lean inward to the deck.",
  },
  {
    terms: { waterline: 1, quarterBeam: -1 },
    minimum: 0,
    reason: "The hull narrows at the water from its middle toward both ends.",
  },
  {
    terms: { quarterBeam: 1, runWidth: -1 },
    minimum: 0,
    reason: "The hull narrows at the water toward the stern.",
  },
  {
    terms: { sternWidth: 1, runWidth: -1 },
    minimum: 0,
    reason: "The stern widens from the water to the deck.",
  },
  {
    terms: { beam: 1, sternWidth: -1 },
    minimum: 0,
    reason: "The deck is no wider at the stern than amidships.",
  },
  {
    terms: { length: 1, straight: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The deck narrows toward both ends.",
  },
  {
    terms: { sternWidth: 1, railRadius: -4 },
    minimum: 0,
    open: "minimum",
    reason: "The rail across the stern fits between the two sides' rails.",
  },
  {
    terms: { stemWidth: 1, railRadius: -4 },
    minimum: 0,
    open: "minimum",
    reason: "The two rails stay apart at the stem.",
  },
  {
    terms: { straight: 0.5, gate: -0.5, postSpacing: -0.5 },
    minimum: 0,
    reason: "A rail runs on either side of the boarding gap.",
  },
];

const STEERED: readonly Row[] = [
  {
    terms: { helmHeight: 1, helmWheel: -0.5 },
    minimum: 0,
    open: "minimum",
    reason: "The wheel turns over the deck.",
  },
  {
    terms: { helmAhead: 1, pedestalDepth: -0.5 },
    minimum: 0.4,
    reason: "The helmsman stands behind the wheel.",
  },
  {
    terms: { length: 0.5, helmAt: -1, helmAhead: -1, pedestalDepth: -0.5 },
    minimum: 0,
    reason: "The pedestal stands on the deck.",
  },
];

/** What each helm owes the deck and its rail. */
const HELM: Readonly<Record<IShipForm["helm"], readonly Row[]>> = {
  oar: [
    {
      terms: {
        helmHeight: 1,
        rudderStock: -1,
        tillerDiameter: -0.5,
        railHeight: -1,
        railRadius: -1,
      },
      minimum: 0,
      open: "minimum",
      reason: "The tiller passes over the rail.",
    },
    {
      terms: { straight: 0.5, helmAt: 1, helmAhead: 1 },
      minimum: 0,
      reason: "The steering oar hangs where the sides run straight.",
    },
    {
      terms: { beam: 1, tiller: -1, walkway: -0.5 },
      minimum: 0,
      reason: "The tiller ends on the deck.",
    },
    {
      terms: { tiller: 1, gripLength: -0.5 },
      minimum: 0.5,
      reason: "The helmsman stands inboard of the rail.",
    },
  ],
  wheel: STEERED,
  house: [
    ...STEERED,
    {
      terms: { beam: 0.5, walkway: -1, railRadius: -2, houseWidth: -0.5 },
      minimum: 0,
      reason: "The passage runs between the house and the rail.",
    },
    {
      terms: {
        houseLength: 0.5,
        helmAhead: -1,
        pedestalDepth: -0.5,
        houseWall: -1,
      },
      minimum: 0,
      open: "minimum",
      reason: "The pedestal stands behind the house's front.",
    },
    {
      terms: { houseWidth: 1, houseWall: -2 },
      minimum: 0.9,
      reason: "The helmsman stands between the house's sides.",
    },
    {
      terms: { houseHeight: 1, houseSill: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The house has a window over its front.",
    },
    {
      terms: { houseWall: 1, housePane: -1 },
      minimum: 0,
      reason: "The pane stands in its wall.",
    },
    {
      terms: { length: 0.5, helmAt: -1, houseLength: -0.5 },
      minimum: 0,
      reason: "The house stands on the deck.",
    },
  ],
};

/**
 * What a ship's sizes owe each other: its hull carries its mass, and people pass
 * and work on its deck.
 *
 * @param benches How many benches a rowed ship has along each side.
 * @param build How the ship is built.
 */
export function listShipConstraints(
  { helm, oars, sails }: IShipForm,
  benches: number,
  { stand, aftDeck }: AutoMovieArchetypeScenicShip.IBuild,
): Row[] {
  return [
    ...SHIP,
    {
      terms: { length: 0.5, helmAt: 1 },
      minimum: stand.depth / 2,
      reason: "The helmsman stands on the deck.",
    },
    ...HELM[helm],
    ...(oars ? rowed(benches, aftDeck.width) : []),
    ...(sails
      ? [
          oars
            ? {
                // The masts stand on the middle line, where the passage runs.
                terms: { walkway: 0.5, mastRadius: -1 },
                minimum: 0.3,
                reason: "The crew passes the masts between the benches.",
              }
            : {
                terms: { beam: 0.5, walkway: -1, railRadius: -2, mastRadius: -1 },
                minimum: 0,
                reason: "The passage runs between the masts and the rail.",
              },
          {
            terms: { sailFoot: 1, railHeight: -1, railRadius: -1 },
            minimum: 0,
            reason: "The lowest sails hang over the rail.",
          },
        ]
      : []),
  ];
}

/**
 * What the benches and oars of both sides owe the deck.
 *
 * @param benches How many benches each side has.
 * @param aft Width of the aft work area, of the beam.
 */
function rowed(benches: number, aft: number): Row[] {
  // Benches beyond the first one, ahead of the boarding gap.
  const beyond: number = Math.ceil(benches / 2) - 1;
  return [
    {
      terms: {
        beam: 1,
        railRadius: -2,
        oarInboard: -2,
        gripLength: 1,
        benchWidth: -1,
        walkway: -1,
      },
      minimum: 0,
      reason: "The passage runs between the benches of both sides.",
    },
    {
      terms: {
        beam: (1 - aft) / 2,
        railRadius: -1,
        oarInboard: -1,
        gripLength: 0.5,
        benchWidth: -0.5,
      },
      minimum: 0,
      reason: "The aft work area lies between the benches of both sides.",
    },
    {
      terms: { benchFirst: 1, benchDepth: -0.5, lockAft: -1, gate: -0.5 },
      minimum: 0,
      reason: "The benches stand clear of the boarding gap.",
    },
    {
      terms: { benchPitch: 1, benchDepth: -1, lockAft: -1 },
      minimum: 0.3,
      reason: "A rower's legs and oar fit before the next bench.",
    },
    {
      terms: {
        straight: 0.5,
        benchFirst: -1,
        benchPitch: -beyond,
        benchDepth: -0.5,
        lockAft: -1,
      },
      minimum: 0,
      reason: "Every oar's lock stands where the sides run straight.",
    },
    {
      terms: { benchHeight: 1, benchBoard: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The benches stand over the deck.",
    },
    {
      // The saddle's middle lies under the oar by its own thickness.
      terms: { lock: 1, loom: -0.5, lockBar: -1.5 },
      minimum: 0,
      reason: "The lock's saddle fits between the deck and the oar.",
    },
    {
      terms: { railHeight: 1, railRadius: -1, lock: -1, loom: -0.5 },
      minimum: 0,
      open: "minimum",
      reason: "The oars pass under the rail.",
    },
    {
      terms: {
        oarLength: 1,
        oarInboard: -1,
        bladeLength: -1,
        freeboard: -1,
        lock: -1,
      },
      minimum: 0,
      reason: "The blade reaches the water from its lock.",
    },
    {
      terms: { oarInboard: 1, gripLength: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The handle ends inboard of the lock.",
    },
  ];
}
