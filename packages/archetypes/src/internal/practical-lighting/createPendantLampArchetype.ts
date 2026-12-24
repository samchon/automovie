import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { LIGHT_BANDS } from "./LIGHT_BANDS";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";
import { shadeWall } from "./shadeWall";

/**
 * A hollow shade hanging mouth down on its cord from a ceiling hook at the
 * origin, about which the whole lamp swings as far as its `sway` in any direction.
 *
 * The shade's weight keeps the cord taut, so the two swing as one piece.
 */
export function createPendantLampArchetype(
  params: AutoMovieArchetypePendantLamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePendantLamp.Affordance,
  Dimension
> {
  const colors: Readonly<Record<AutoMovieArchetypePendantLamp.Colored, string>> =
    { ...LIGHT_COLORS.pendant, ...params.colors };
  const drop: Bind = scaled(-1, quantity("cord"));
  const wall: Bind = quantity("wall");
  const shade: Bind = scaled(0.5, quantity("shade"));
  const sway: Bind = quantity("sway");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "pendant",
    draw: {
      family: "light",
      units: LIGHT_UNITS,
      seed,
      fixed: { ...params, sway: params.sway ?? PENDANT_SWAY },
      limits: {
        mass: authoredLimit("kg", "The pendant has a mass."),
        sway: {
          required: true,
          unit: "degrees",
          minimum: 0,
          maximum: 90,
          open: "both",
          source: "The lamp swings below the ceiling it hangs from.",
        },
      },
      laws: {
        // How far below the hook a swing leaves the shade's upper end, and how far
        // it lifts the shade's width across it.
        swayDrop: projected("cord", "sway"),
        swayRise: {
          operator: "*",
          left: quantity("shade"),
          right: { function: "sin", of: sway },
        },
      },
      constraints: [
        {
          terms: { shade: 1, wall: -2, wire: -1 },
          minimum: 0,
          reason: "The cord enters a hollow shade.",
        },
        {
          terms: { height: 1, wall: -1 },
          minimum: 0,
          reason: "The shade is deeper than its closed top.",
        },
        {
          // The rim stands half the shade's width out from the cord.
          terms: { swayDrop: 2, swayRise: -1 },
          minimum: 0,
          reason: "The farthest swing leaves the shade under the ceiling.",
        },
      ],
      choices: {
        size: specimenChoice<Dimension>(
          params.size,
          LIGHT_BANDS.pendant,
          LIGHT_UNITS,
        ),
        parts: foreignSizes(LIGHT_UNITS, [
          "height", "shade", "cord", "wire", "wall", "sway", "swayDrop",
          "swayRise", "mass",
        ]),
      },
    },
    parts: [
      {
        id: "cord",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("wire")),
          from: { part: null },
          to: { part: null, offset: { y: drop } },
        },
        color: colors.cord,
      },
      {
        id: "shade",
        shape: shadeWall<Dimension>(shade, shade, quantity("height"), wall),
        color: colors.shade,
      },
      {
        id: "lid",
        shape: {
          type: "cylinder",
          radius: difference(shade, wall),
          height: wall,
        },
        color: colors.shade,
      },
    ],
    connections: [
      placeAt("shade", { y: drop }, { y: "max" }),
      placeAt("lid", { y: drop }, { y: "max" }),
    ],
    joints: [
      {
        id: "swayX",
        kind: "hinge",
        at: {
          part: null,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: sway,
        reverse: sway,
        carries: [],
        rides: null,
      },
      {
        id: "swayZ",
        kind: "hinge",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: sway,
        reverse: sway,
        carries: ["cord", "shade", "lid"],
        rides: "swayX",
      },
    ],
    sites: touching([
      {
        // The shade's rim between finger and thumb, to still or turn it.
        id: "grip",
        symmetry: "round",
        at: {
          part: "shade",
          align: { x: "min", y: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: wall,
      },
      {
        id: "light",
        direction: "along",
        at: {
          part: "lid",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      { id: "hook", at: { part: null } },
    ]),
    rig: {
      coordinates: [
        {
          // Both turns together stay in the circle of the sway.
          coordinate: { of: "swayZ" },
          rangeBy: {
            coordinate: { of: "swayX" },
            rows: Array.from({ length: 13 }, (_, row) => {
              const angle: number = ((row - 6) * Math.PI) / 12;
              const most: Bind = scaled(Math.cos(angle), sway);
              return {
                at: scaled<Dimension>(Math.sin(angle), sway),
                least: scaled<Dimension>(-1, most),
                most,
              };
            }),
          },
        },
      ],
    },
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
/**
 * Farthest swing of a lamp whose author states none, degrees; authored. It keeps
 * the shade under the ceiling where the cord is as long as half the shade's width.
 */
const PENDANT_SWAY = 45;

type Dimension = AutoMovieArchetypePendantLamp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
