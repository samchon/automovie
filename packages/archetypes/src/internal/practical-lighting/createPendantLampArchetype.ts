import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { drawLight } from "./drawLight";
import { shadeWall } from "./shadeWall";

type Dimension = AutoMovieArchetypePendantLamp.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const SHADE: string = "#d9d4c7";

/**
 * A hollow shade hanging mouth down on its cord from a ceiling hook at the
 * origin, about which the whole lamp swings both ways.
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
  const drop: Bind = scaled(-1, quantity("cord"));
  const wall: Bind = quantity("wall");
  const shade: Bind = scaled(0.5, quantity("shade"));
  const sway: Bind = quantity("sway");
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
        color: "#2c2f33",
      },
      {
        id: "shade",
        shape: shadeWall<Dimension>(shade, shade, quantity("height"), wall),
        color: SHADE,
      },
      {
        id: "lid",
        shape: {
          type: "cylinder",
          radius: difference(shade, wall),
          height: wall,
        },
        color: SHADE,
      },
    ],
    connections: [
      placeAt("shade", { y: drop }, { y: "max" }),
      placeAt("lid", { y: drop }, { y: "max" }),
    ],
    joints: [
      // @todo A joint's `reverse` takes no place where a point meets a plane.
      // When it does, both turns end where the shade's rim meets the ceiling,
      // and the dimension `sway` goes.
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
    sites: [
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
    ],
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
