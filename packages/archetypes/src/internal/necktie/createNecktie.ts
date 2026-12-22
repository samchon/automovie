import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSection } from "../worn-shared/wornSection";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { NECKTIE_LIMITS } from "./NECKTIE_LIMITS";
import { NECKTIE_UNITS } from "./NECKTIE_UNITS";

/** A four-in-hand hanging from its knot, its front toward `+Z`. */
export function createNecktie(
  params: AutoMovieArchetypeNecktie.INecktieParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecktie.Affordance,
  AutoMovieArchetypeNecktie.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = wornSize("length");
  const knotSize = wornSize("knotSize");
  const collarRadius = wornSize("collarRadius");
  const thickness = wornSize("thickness");
  const tube = wornScale(0.5, thickness);
  const wide = wornScale(0.5, wornSize("bladeWidth"));
  const tail = wornScale(0.5, wornSize("tailWidth"));
  const knot = wornScale(0.5, knotSize);
  const neck = wornScale(0.25, knotSize);
  const knotBottom = wornSub(length, knotSize);
  const loopY = wornSub(length, knot);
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
      choices: { kind: { value: "necktie", options: NECKTIE_LIMITS } },
      constraints: [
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
            { x: wornScale(-1, neck), y: knotBottom },
            { x: wornScale(-1, wide), y: wide },
          ],
          depth: thickness,
        },
        color: "#3a2247",
        surface: "fabric",
      },
      {
        id: "tail",
        shape: {
          type: "extrusion",
          outer: [
            { x: wornScale(-1, tail), y: wide },
            { x: tail, y: wide },
            { x: neck, y: knotBottom },
            { x: wornScale(-1, neck), y: knotBottom },
          ],
          depth: thickness,
        },
        color: "#32203d",
        surface: "fabric",
      },
      {
        id: "knot",
        shape: {
          type: "loft",
          outer: [
            wornSection(knotBottom, neck, wornScale(1, thickness), tube),
            wornSection(length, knot, wornScale(1.5, thickness), tube),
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
      {
        parent: { part: null, offset: { z: wornScale(-1.5, thickness) } },
        child: { part: "tail" },
      },
      {
        parent: {
          part: null,
          offset: { y: loopY, z: wornScale(-1, collarRadius) },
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
        travel: wornSize("knotDrop"),
        carries: ["knot", "wideBlade", "tail"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: loopY, z: wornScale(-1, collarRadius) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "knot",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "knot",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: knotSize,
      },
      {
        id: "wideBlade",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "wideBlade",
          axes: "model",
          offset: { y: wornAdd(wide, neck), z: tube },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "narrowBlade",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "tail",
          axes: "model",
          offset: { y: wornAdd(wide, neck), z: wornScale(-0.5, thickness) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
    ],
    physics: { mass: wornSize("mass"), material: "fabric", acoustic: "soft" },
  };
}
