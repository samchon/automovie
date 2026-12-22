import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { hatPinch } from "./hatPinch";
import { hatSeat } from "./hatSeat";

type Dimension = AutoMovieArchetypeHat.Dimension;

/**
 * The visor from side to side, a station every 18 degrees round the crown.
 *
 * `across` and `ahead` name the crown's radius seen from the side and from the
 * front at that station, and `reach` how much of the visor's length stands
 * before it, the outline of its edge. Authored.
 */
const VISOR = [
  { side: -1, across: "visorSpan36", ahead: "visorSpan54", reach: 0.12 },
  { side: -1, across: "visorSpan54", ahead: "visorSpan36", reach: 0.72 },
  { side: -1, across: "visorSpan72", ahead: "visorSpan18", reach: 0.96 },
  { side: 0, across: "crownRadius", ahead: "crownRadius", reach: 1 },
  { side: 1, across: "visorSpan72", ahead: "visorSpan18", reach: 0.96 },
  { side: 1, across: "visorSpan54", ahead: "visorSpan36", reach: 0.72 },
  { side: 1, across: "visorSpan36", ahead: "visorSpan54", reach: 0.12 },
] as const;

/**
 * How far the visor's seam climbs the crown for each metre that it runs ahead of
 * the visor's sides, which arches the visor. Authored.
 */
const VISOR_CLIMB: number = 0.4;

/** The crown's radius seen at each angle of the visor's stations. */
const SPANS = {
  visorSpan18: { type: "projection", length: "crownRadius", angle: "visorTurn18" },
  visorSpan36: { type: "projection", length: "crownRadius", angle: "visorTurn36" },
  visorSpan54: { type: "projection", length: "crownRadius", angle: "visorTurn54" },
  visorSpan72: { type: "projection", length: "crownRadius", angle: "visorTurn72" },
} as const;

/** The stations of the visor that a hand pinches on either side and in front. */
const PINCHES = [
  { id: "hold", at: VISOR[1] },
  { id: "leftBrim", at: VISOR[5] },
  { id: "frontBrim", at: VISOR[3] },
] as const;

/** A baseball cap standing on its crown's rim, an arched visor toward `+Z`. */
export function createBaseballCap(
  params: AutoMovieArchetypeHat.ICap,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHat.Affordance, Dimension> {
  const height = quantity("height");
  const thickness = quantity("thickness");
  const visor = quantity("visorLength");
  const rim = quantity("crownRadius");
  const inside = difference(rim, thickness);
  const seam = (ahead: Dimension) =>
    scaled(VISOR_CLIMB, difference(quantity(ahead), quantity(VISOR[0].ahead)));
  const look = { color: "#27496d", surface: "fabric" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wearable",
    name: "baseball cap",
    draw: {
      family: "hat",
      units: WORN_PROP_DRAW_UNITS,
      seed,
      fixed: {
        ...params,
        visorTurn18: 18,
        visorTurn36: 36,
        visorTurn54: 54,
        visorTurn72: 72,
      },
      laws: { crownRadius: scaled(0.5, quantity("depth")), ...SPANS },
      limits: authoredLimits<Dimension>(WORN_PROP_DRAW_UNITS, {
        depth: "A crown goes round a head.",
        height: "A crown has a height.",
        thickness: "The cloth has a thickness.",
        visorLength: "A visor stands before the crown.",
        mass: "A cap has a weight.",
      }),
      constraints: [
        {
          terms: { depth: 1, thickness: -4 },
          minimum: 0,
          reason: "The crown wall leaves room for a head.",
        },
        {
          // The seam runs ahead by less than the crown's radius.
          terms: { height: 1, depth: -0.5 * VISOR_CLIMB, thickness: -2 },
          minimum: 0,
          reason: "The crown rises above the visor.",
        },
      ],
    },
    parts: [
      {
        id: "crown",
        shape: {
          type: "dome",
          radii: { x: rim, y: height, z: rim },
          wall: thickness,
          latitude: { from: 0, to: 90 },
          latitudes: 6,
          longitudes: 24,
        },
        ...look,
      },
      {
        id: "visor",
        shape: {
          type: "loft",
          outer: VISOR.map((station) => {
            const x = scaled(station.side, quantity(station.across));
            const low = seam(station.ahead);
            const high = sum(low, thickness);
            const ahead = quantity(station.ahead);
            // The visor is sewn a cloth's thickness into the crown.
            const root = difference(ahead, thickness);
            const tip = sum(ahead, scaled(station.reach, visor));
            return [
              { x, y: low, z: root },
              { x, y: low, z: tip },
              { x, y: high, z: tip },
              { x, y: high, z: root },
            ];
          }),
        },
        ...look,
      },
    ],
    sites: [
      ...PINCHES.map(({ id, at }) =>
        hatPinch(
          id,
          {
            x: scaled(at.side, quantity(at.across)),
            y: sum(seam(at.ahead), scaled(0.5, thickness)),
            z: sum(quantity(at.ahead), scaled(at.reach, visor)),
          },
          { x: 0, y: 0, z: 1 },
          { x: 1, y: 0, z: 0 },
          thickness,
        ),
      ),
      ...hatSeat(inside),
    ],
    physics: {
      mass: quantity("mass"),
      material: "fabric",
      acoustic: "soft",
    },
  };
}
