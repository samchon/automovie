import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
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
      ],
      choices: {
        size: specimenChoice<Dimension>(
          params.size,
          LIGHT_BANDS.pendant,
          LIGHT_UNITS,
        ),
        parts: foreignSizes(LIGHT_UNITS, [
          "height", "shade", "cord", "wire", "wall", "sway", "mass",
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
    relations: [
      {
        type: "clear",
        things: ["shade", "lid"],
        normal: { x: 0, y: -1, z: 0 },
        poses: [
          [{ joint: "swayX", at: [sway] }],
          [{ joint: "swayX", at: [scaled(-1, sway)] }],
          [{ joint: "swayZ", at: [sway] }],
          [{ joint: "swayZ", at: [scaled(-1, sway)] }],
        ],
      },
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
        aperture: wall,
      },
      {
        id: "light",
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
              const turn: number = 15 * (row - 6);
              const most: Bind = {
                operator: "*",
                left: { function: "cos", of: turn },
                right: sway,
              };
              return {
                at: {
                  operator: "*" as const,
                  left: { function: "sin" as const, of: turn },
                  right: sway,
                },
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
 * Farthest swing of a lamp whose author states none, degrees; estimated. It
 * keeps the shade under the ceiling where the cord is as long as half the
 * shade's width.
 */
const PENDANT_SWAY = 45;

type Dimension = AutoMovieArchetypePendantLamp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
