import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { drawLight } from "./drawLight";
import { shadeWall } from "./shadeWall";

/**
 * A hollow shade hanging mouth down on its cord from a ceiling hook at the
 * origin, about which the whole lamp swings both ways until the shade's upper
 * rim meets the ceiling, or as far as its author's `sway` in any direction.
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
  /** Where a swing ends, by the side of the shade's upper rim that leads it. */
  const end = (align: Readonly<{ x?: "min" | "max"; z?: "min" | "max" }>) =>
    params.sway === undefined
      ? {
          point: { part: "shade", align: { y: "max" as const, ...align } },
          plane: { part: null },
        }
      : quantity<Dimension>("sway");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "pendant",
    draw: drawLight("pendant", params, seed),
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
      // Without a stated `sway` each range ends at the ceiling by itself, so a
      // lamp that swings about both axes at once can pass through it.
      {
        id: "swayX",
        kind: "hinge",
        at: {
          part: null,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: end({ z: "min" }),
        reverse: end({ z: "max" }),
        carries: [],
        rides: null,
      },
      {
        id: "swayZ",
        kind: "hinge",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: end({ x: "max" }),
        reverse: end({ x: "min" }),
        carries: ["cord", "shade", "lid"],
        rides: "swayX",
      },
    ],
    sites: touching([
      {
        // The shade's rim between finger and thumb, to still or turn it.
        id: "grip",
        kind: "handle",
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
        kind: "socket",
        direction: "along",
        at: {
          part: "lid",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      { id: "hook", kind: "hook", at: { part: null } },
    ]),
    ...(params.sway === undefined
      ? {}
      : {
          rig: {
            coordinates: [
              {
                // Both turns together stay in the circle of the sway.
                coordinate: { of: "swayZ" },
                rangeBy: {
                  coordinate: { of: "swayX" },
                  rows: Array.from({ length: 13 }, (_, row) => {
                    const angle: number = ((row - 6) * Math.PI) / 12;
                    const most: Bind = scaled(Math.cos(angle), quantity("sway"));
                    return {
                      at: scaled<Dimension>(Math.sin(angle), quantity("sway")),
                      least: scaled<Dimension>(-1, most),
                      most,
                    };
                  }),
                },
              },
            ],
          },
        }),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypePendantLamp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
