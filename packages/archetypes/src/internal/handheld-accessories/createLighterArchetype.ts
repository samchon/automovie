import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import type { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { drawSmoking } from "./drawSmoking";

type Dimension = AutoMovieArchetypeSmoking.Dimension;

/** An authored press of the gas button and the flame's place above it, metres. */
const BUTTON_TRAVEL: number = 0.003;
const FLAME_HEIGHT: number = 0.015;

/**
 * A pocket lighter standing on its base, its spark wheel across the top and its
 * gas button behind the wheel, toward `-Z`.
 */
export function createLighterArchetype(
  params: AutoMovieArchetypeLighter.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLighter.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("diameter");
  const diameter = quantity<Dimension>("wheelDiameter");
  const wheel = scaled<Dimension>(0.5, diameter);
  // The body is what the wheel leaves of the height.
  const body = difference<Dimension>(quantity("length"), diameter);
  const side = scaled<Dimension>(0.5, quantity("wheelWidth"));
  const axle = scaled<Dimension>(0.1, depth);
  const flame = {
    y: sum<Dimension>(diameter, quantity("flameHeight")),
    z: scaled<Dimension>(0.3, depth),
  } as const;
  const top = { part: "body", align: { y: "max" } } as const;
  const pressed = { part: "valve", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lighter",
    name: params.model !== undefined ? `lighter ${params.model}` : "lighter",
    draw: drawSmoking(
      "lighter",
      { buttonTravel: BUTTON_TRAVEL, flameHeight: FLAME_HEIGHT, ...params },
      seed,
    ),
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height: body, depth },
        color: "#c0392b",
      },
      {
        id: "wheel",
        shape: {
          type: "strut",
          radius: wheel,
          from: {
            ...top,
            offset: { x: scaled<Dimension>(-1, side), y: wheel, z: axle },
          },
          to: { ...top, offset: { x: side, y: wheel, z: axle } },
        },
        color: "#8a8d91",
      },
      boxPart<Dimension>(
        "valve",
        scaled(0.6, width),
        quantity("buttonHeight"),
        quantity("buttonDepth"),
        "#2b2b2b",
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      {
        parent: { part: "body", align: { y: "max", z: "min" } },
        child: { part: "valve", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "wheel",
        kind: "knob",
        at: {
          ...top,
          offset: { y: wheel, z: axle },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 90,
        carries: ["wheel"],
      },
      {
        id: "valve",
        kind: "button",
        at: pressed,
        travel: quantity("buttonTravel"),
        carries: ["valve"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: depth,
        length: body,
      },
      { id: "valvePad", kind: "surface", at: pressed },
      {
        id: "flame",
        kind: "socket",
        direction: "along",
        at: { ...top, offset: flame },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
