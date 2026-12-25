import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { sheetOf } from "../yielding-parts/sheetOf";
import { NECKTIE_COLORS } from "./NECKTIE_COLORS";
import { NECKTIE_LIMITS } from "./NECKTIE_LIMITS";
import { NECKTIE_UNITS } from "./NECKTIE_UNITS";

/**
 * A four-in-hand hanging from its knot, its front toward `+Z`.
 *
 * A measured `loop` is a limp ring that is fast at the knot.
 */
export function createNecktie(
  params: AutoMovieArchetypeNecktie.INecktieParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecktie.Affordance,
  AutoMovieArchetypeNecktie.Dimension
> {
  const { kind: _kind, location, id, sheet, collar: matter, colors, bulge = BULGE, ...fixed } = params;
  const painted = { ...NECKTIE_COLORS, ...colors };
  const limp = sheetOf(sheet, "y", ["knot"]);
  const length = quantity("length");
  const knotSize = quantity("knotSize");
  const collarRadius = quantity("collarRadius");
  const thickness = quantity("thickness");
  const tube = scaled(0.5, thickness);
  const wide = scaled(0.5, quantity("bladeWidth"));
  const tail = scaled(0.5, quantity("tailWidth"));
  const knot = scaled(0.5, knotSize);
  const neck = scaled(0.5, quantity("knotBase"));
  const rise = quantity("tailRise");
  const knotBottom = difference(length, knotSize);
  const loopY = difference(length, knot);
  return {
    type: "model",
    location,
    id: id ?? "necktie",
    name: "necktie",
    draw: {
      family: "necktie",
      units: NECKTIE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "necktie",
          options: {
            ...NECKTIE_LIMITS,
            necktie: {
              limits: {
                ...NECKTIE_LIMITS.necktie.limits,
                ...authoredLimits<AutoMovieArchetypeNecktie.Dimension>(NECKTIE_UNITS, {
                  knotBase: "The blades leave the knot with a width.",
                  tailRise: "The tail ends above the wide blade's point.",
                }),
              },
              laws: {
                knotBase: scaled(0.5, knotSize),
                tailRise: wide,
              },
            },
          },
        },
      },
      // Every row orders the lengths and widths along the one tie.
      constraints: [
        {
          terms: { knotSize: 1, knotBase: -1 },
          minimum: 0,
          reason: "The knot narrows toward the blades.",
        },
        {
          terms: { length: 1, knotSize: -1, bladeWidth: -0.5 },
          minimum: 0,
          reason: "The pointed blade ends below the knot.",
        },
        {
          terms: { length: 1, knotSize: -1, tailRise: -1 },
          minimum: 0,
          reason: "The tail ends below the knot.",
        },
        {
          terms: { bladeWidth: 1, tailWidth: -1 },
          minimum: 0,
          reason: "The front blade is the wide one.",
        },
      ],
    },
    parts: [
      {
        id: "wideBlade",
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: 0 },
            { x: wide, y: wide },
            { x: neck, y: knotBottom },
            { x: scaled(-1, neck), y: knotBottom },
            { x: scaled(-1, wide), y: wide },
          ],
          depth: thickness,
        },
        color: painted.blade,
        surface: "fabric",
        ...limp,
      },
      {
        id: "tail",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, tail), y: rise },
            { x: tail, y: rise },
            { x: neck, y: knotBottom },
            { x: scaled(-1, neck), y: knotBottom },
          ],
          depth: thickness,
        },
        color: painted.tail,
        surface: "fabric",
        ...limp,
      },
      {
        id: "knot",
        shape: {
          type: "loft",
          outer: [
            chamferedSection("xz", knotBottom, neck, thickness, tube),
            chamferedSection("xz", length, knot, scaled(bulge / 2, thickness), tube),
          ],
        },
        color: painted.knot,
        surface: "fabric",
      },
      {
        id: "loop",
        shape: { type: "torus", radius: collarRadius, tube: thickness },
        color: painted.loop,
        surface: "fabric",
        ...cordOf(matter, ["knot"]),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "wideBlade" } },
      // Both blades leave the knot, one lying behind the other.
      {
        parent: { part: null, offset: { z: scaled(-1, thickness) } },
        child: { part: "tail" },
      },
      {
        parent: {
          part: null,
          offset: { y: loopY, z: scaled(-1, collarRadius) },
        },
        child: { part: "loop" },
      },
    ],
    joints: [
      {
        id: "knotDrop",
        kind: "slider",
        at: {
          part: null,
          offset: { y: loopY },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: quantity("knotDrop"),
        carries: ["knot", "wideBlade", "tail"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "wear",
        at: {
          part: null,
          offset: { y: loopY, z: scaled(-1, collarRadius) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "knot",
        symmetry: "half",
        at: {
          part: "knot",
          align: { y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        // The knot's width at half its height.
        aperture: sum(knot, neck),
        length: knotSize,
      },
      {
        id: "wideBlade",
        symmetry: "half",
        at: {
          part: "wideBlade",
          axes: "model",
          offset: { y: sum(wide, neck), z: tube },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: thickness,
        length: neck,
      },
      {
        id: "narrowBlade",
        symmetry: "half",
        at: {
          part: "tail",
          axes: "model",
          offset: { y: sum(rise, neck), z: scaled(-1, tube) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: thickness,
        length: neck,
      },
    ]),
    physics: { mass: quantity("mass"), material: "fabric", acoustic: "soft" },
  };
}

/** Depth of a knot at its top where the author states none, in cloths; estimated. */
const BULGE: number = 3;
