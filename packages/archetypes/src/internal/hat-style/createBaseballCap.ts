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
 * The visor from side to side. `x` and `z` are a point of the crown's round as
 * shares of its radius, `rise` its height as a share of the visor's arch and
 * `reach` how much of the visor's length stands before it. Authored.
 */
const VISOR = [
  { x: -0.8, z: 0.6, rise: 0, reach: 0.12 },
  { x: -0.6, z: 0.8, rise: 0.44, reach: 0.72 },
  { x: -0.28, z: 0.96, rise: 0.88, reach: 0.96 },
  { x: 0, z: 1, rise: 1, reach: 1 },
  { x: 0.28, z: 0.96, rise: 0.88, reach: 0.96 },
  { x: 0.6, z: 0.8, rise: 0.44, reach: 0.72 },
  { x: 0.8, z: 0.6, rise: 0, reach: 0.12 },
] as const;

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
  const rim = scaled(0.5, quantity("depth"));
  const inside = difference(rim, thickness);
  const arch = scaled(0.2, visor);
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
      fixed: params,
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
          terms: { height: 1, visorLength: -0.2, thickness: -2 },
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
            const x = scaled(station.x, rim);
            const low = scaled(station.rise, arch);
            const high = sum(low, thickness);
            const root = scaled(station.z, inside);
            const tip = sum(
              scaled(station.z, rim),
              scaled(station.reach, visor),
            );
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
            x: scaled(at.x, rim),
            y: sum(scaled(at.rise, arch), scaled(0.5, thickness)),
            z: sum(scaled(at.z, rim), scaled(at.reach, visor)),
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
