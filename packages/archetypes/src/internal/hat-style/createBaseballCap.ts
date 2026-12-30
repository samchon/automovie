import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { HAT_BUILD } from "./HAT_BUILD";
import { HAT_COLORS } from "./HAT_COLORS";
import { visorPinch } from "./visorPinch";
import { hatPinch } from "./hatPinch";
import { hatSeat } from "./hatSeat";
import { hatStyleChoice } from "./hatStyleChoice";

/**
 * A baseball cap standing on its crown's rim, an arched visor toward `+Z`.
 *
 * The crown's lower part stands straight and the visor is sewn along it, so the
 * seam lies in the wall at every height that the arch climbs to.
 */
export function createBaseballCap(
  params: AutoMovieArchetypeHat.ICap,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHat.Affordance, Dimension> {
  const build = { ...HAT_BUILD.baseballCap, ...params.build };
  const height = quantity("height");
  const thickness = quantity("thickness");
  const visor = quantity("visorLength");
  const rim = scaled(0.5, quantity("depth"));
  const inside = difference(rim, thickness);
  const wall = scaled(build.side, height);
  // The visor's edge goes half the cloth into the crown.
  const seam = difference(rim, scaled(0.5, thickness));
  const sides = (sign: 1 | -1) =>
    build.outline.map((station) => ({ ...station, turn: scaled<never>(sign, station.turn) }));
  const middle: AutoMovieArchetypeHat.IVisorStation = {
    turn: 0,
    reach: 1,
    rise: 1,
  };
  const climb = (rise: number) => scaled(scaled<never>(build.arch, rise), visor);
  const edge = (reach: number) => sum(rim, scaled(reach, visor));
  const contact = (
    id: "grip" | "leftBrim" | "frontBrim",
    { turn, reach, rise }: AutoMovieArchetypeHat.IVisorStation,
  ) => hatPinch(id, {
    part: null,
    offset: { y: sum(climb(rise), scaled(0.5, thickness)) },
    turn: { x: 90, z: scaled<never>(id === "grip" ? 1 : -1, turn) },
    reach: { y: edge(reach) },
  }, thickness);
  const round = (
    y: typeof height | typeof wall | 0,
    radius: typeof rim | typeof inside,
  ) =>
    ({ y, radius });
  const { hat: color } = { ...HAT_COLORS.baseballCap, ...params.colors };
  const look = { color, surface: "fabric" } as const;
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
      choices: {
        style: hatStyleChoice(params.style, [
          "depth",
          "height",
          "thickness",
          "visorLength",
          "mass",
        ]),
      },
      limits: authoredLimits<Dimension>(WORN_PROP_DRAW_UNITS, {
        depth: "A crown goes round a head.",
        height: "A crown has a height.",
        thickness: "The cloth has a thickness.",
        visorLength: "A visor stands before the crown.",
        mass: "A cap has a weight.",
      }),
      constraints: [
        {
          terms: { depth: 1, thickness: -2 },
          minimum: 0,
          reason: "The crown wall leaves room for a head.",
        },
        {
          terms: { height: build.side, visorLength: scaled<never>(-1, build.arch), thickness: -1 },
          minimum: 0,
          reason: "The crown rises above the visor.",
        },
        {
          terms: { height: difference<never>(1, build.side), thickness: -1 },
          minimum: 0,
          reason: "The dome closes over the crown's side.",
        },
      ],
    },
    parts: [
      {
        id: "side",
        shape: {
          type: "loft",
          closed: true,
          outer: [round(0, rim), round(wall, rim)],
          inner: [round(0, inside), round(wall, inside)],
        },
        ...look,
      },
      {
        id: "crown",
        shape: {
          type: "dome",
          radii: { x: rim, y: difference(height, wall), z: rim },
          wall: thickness,
          latitude: { from: 0, to: 90 },
        },
        ...look,
      },
      {
        id: "visor",
        shape: {
          type: "loft",
          outer: [...sides(-1).reverse(), middle, ...sides(1)].map(
            ({ turn, reach, rise }) => {
              const low = climb(rise);
              const high = sum(low, thickness);
              const tip = edge(reach);
              const at = (
                z: typeof seam | typeof tip,
                y: typeof low | typeof high,
              ) =>
                ({ part: null, turn: { y: turn }, reach: { y, z } }) as const;
              return [at(seam, low), at(tip, low), at(tip, high), at(seam, high)];
            },
          ),
        },
        ...look,
      },
    ],
    // The visor is sewn into the crown's cloth.
    fits: [{ parts: ["side", "visor"], depth: scaled(0.5, thickness) }],
    connections: [
      { parent: { part: null, offset: { y: wall } }, child: { part: "crown" } },
    ],
    sites: touching([contact("frontBrim", middle), ...hatSeat(inside, build.palm)]),
    groups: [visorPinch(build.pinch, build.outline.map((station) => ({
      sites: touching([contact("grip", station), contact("leftBrim", station)]),
    })))],
    physics: {
      mass: quantity("mass"),
      material: "fabric",
      acoustic: "soft",
    },
  };
}

type Dimension = AutoMovieArchetypeHat.Dimension;
