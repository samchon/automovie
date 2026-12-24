import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { NECKTIE_LIMITS } from "./NECKTIE_LIMITS";
import { NECKTIE_UNITS } from "./NECKTIE_UNITS";

/**
 * A four-in-hand hanging from its knot, its front toward `+Z`.
 *
 * @todo Waits for a cloth of the engine that runs in a closed loop and slides
 *   through a knot. Then `loop` opens as the knot goes down and passes over a
 *   head.
 */
export function createNecktie(
  params: AutoMovieArchetypeNecktie.INecktieParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecktie.Affordance,
  AutoMovieArchetypeNecktie.Dimension
> {
  const { kind: _kind, location, id, sheet, ...fixed } = params;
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
                ...statedLimits<AutoMovieArchetypeNecktie.Dimension>(
                  fixed,
                  NECKTIE_UNITS,
                  { knotBase: "The blades leave the knot with a width." },
                ),
              },
              laws: openLaws<AutoMovieArchetypeNecktie.Dimension>(fixed, {
                knotBase: scaled(0.5, knotSize),
              }),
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
        color: "#3a2247",
        surface: "fabric",
        ...limp,
      },
      {
        id: "tail",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, tail), y: wide },
            { x: tail, y: wide },
            { x: neck, y: knotBottom },
            { x: scaled(-1, neck), y: knotBottom },
          ],
          depth: thickness,
        },
        color: "#32203d",
        surface: "fabric",
        ...limp,
      },
      {
        id: "knot",
        shape: {
          type: "loft",
          outer: [
            chamferedSection("xz", knotBottom, neck, thickness, tube),
            chamferedSection("xz", length, knot, scaled(1.5, thickness), tube),
          ],
        },
        color: "#3a2247",
        surface: "fabric",
      },
      {
        id: "loop",
        shape: { type: "torus", radius: collarRadius, tube: thickness },
        color: "#3a2247",
        surface: "fabric",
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
        kind: "socket",
        at: {
          part: null,
          offset: { y: loopY, z: scaled(-1, collarRadius) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "knot",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "knot",
          align: { y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        // The knot's width at half its height.
        aperture: sum(knot, neck),
        length: knotSize,
      },
      {
        id: "wideBlade",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "wideBlade",
          axes: "model",
          offset: { y: sum(wide, neck), z: tube },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: neck,
      },
      {
        id: "narrowBlade",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "tail",
          axes: "model",
          offset: { y: sum(wide, neck), z: scaled(-1, tube) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: neck,
      },
    ]),
    physics: { mass: quantity("mass"), material: "fabric", acoustic: "soft" },
  };
}
