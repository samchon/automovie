import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { drawLight } from "./drawLight";
import { shadeWall } from "./shadeWall";

type Dimension = AutoMovieArchetypeStandingLamp.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Authored diameter of the shade's wires where the author states none, metres. */
const SPOKE: number = 0.003;

/** Authored number of those wires where the author states none. */
const SPOKES: number = 3;

/**
 * A round base plate, a stem up to the lampholder and a hollow shade round it,
 * open above and below, which wires at the stem's top carry.
 */
export function createStandingLampArchetype(
  params: AutoMovieArchetypeStandingLamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStandingLamp.Affordance,
  Dimension
> {
  const colors: Readonly<
    Record<AutoMovieArchetypeStandingLamp.Colored, string>
  > = { ...LIGHT_COLORS.standing, ...params.colors };
  const stem: Bind = quantity("stem");
  const shade: Bind = scaled(0.5, quantity("shade"));
  const hem: Bind = difference(quantity("overall"), quantity("height"));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: params.kind === "tableLamp" ? "table lamp" : "floor lamp",
    draw: drawLight(
      params.kind,
      { ...params, spoke: params.spoke ?? SPOKE },
      seed,
    ),
    parts: [
      {
        id: "base",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("base")),
          from: { part: null },
          to: { part: null, offset: { y: quantity("plate") } },
        },
        color: colors.metal,
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("post")),
          from: { part: "base", align: { y: "max" } },
          to: { part: null, offset: { y: stem } },
        },
        color: colors.metal,
      },
      {
        id: "spoke",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("spoke")),
          from: { part: null, offset: { y: stem } },
          to: {
            part: null,
            offset: { y: stem, z: difference(shade, quantity("wall")) },
          },
        },
        color: colors.metal,
      },
      {
        id: "shade",
        shape: shadeWall<Dimension>(
          shade,
          shade,
          quantity("height"),
          quantity("wall"),
        ),
        color: colors.shade,
        mass: quantity("shadeMass"),
      },
    ],
    repeats: [
      {
        parts: ["spoke"],
        course: { type: "circle" },
        count: params.spokes ?? SPOKES,
      },
    ],
    connections: [placeAt("shade", { y: hem }, { y: "min" })],
    sites: touching([
      {
        // The free stem between the base plate and the shade.
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "base",
          align: { y: "max" },
          spread: {
            to: { part: "shade", align: { y: "min" } },
            space: "between",
            index: 1,
            count: 3,
          },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: quantity("post"),
        length: {
          between: [
            { part: "base", align: { y: "max" } },
            { part: "shade", align: { y: "min" } },
          ],
        },
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: { part: "stem", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
