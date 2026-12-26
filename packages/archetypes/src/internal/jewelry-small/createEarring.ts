import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { JEWELRY_COLORS } from "./JEWELRY_COLORS";
import { JEWELRY_LIMITS } from "./JEWELRY_LIMITS";
import { JEWELRY_UNITS } from "./JEWELRY_UNITS";

/**
 * A hoop with a stone on a drop, upright on the stone as it hangs in an ear. The
 * drop swings fore and aft about the hoop's wire at its lowest point.
 */
export function createEarring(
  params: AutoMovieArchetypeJewelrySmall.IEarringParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJewelrySmall.Affordance,
  AutoMovieArchetypeJewelrySmall.Dimension
> {
  const painted = { ...JEWELRY_COLORS, ...params.colors };
  /** Colour and finish of the wire. */
  const metal = { color: painted.wire, surface: "steel" } as const;
  const stoneDiameter = quantity("stoneDiameter");
  const stone = scaled(0.5, stoneDiameter);
  const tube = scaled(0.5, quantity("wire"));
  const radius = difference(scaled(0.5, quantity("hoopDiameter")), tube);
  const foot = sum(sum(stoneDiameter, quantity("dropLength")), tube);
  const centre = sum(foot, radius);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "earring",
    name: "earring",
    draw: {
      family: "jewelrySmall",
      units: JEWELRY_UNITS,
      seed,
      fixed: { ...params, swing: params.swing ?? SWING },
      choices: { kind: { value: "earring", options: JEWELRY_LIMITS } },
      constraints: [
        {
          terms: { hoopDiameter: 1, wire: -2 },
          minimum: 0,
          reason: "A hoop has an opening inside its wire.",
        },
        {
          terms: { stoneDiameter: 1, wire: -1 },
          minimum: 0,
          reason: "The stone shows round the wire that holds it.",
        },
      ],
    },
    parts: [
      {
        id: "stone",
        shape: {
          type: "ellipsoid",
          radii: { x: stone, y: stone, z: stone },
        },
        color: painted.stone,
        surface: "glass",
      },
      {
        id: "drop",
        shape: {
          type: "strut",
          radius: tube,
          from: { part: null, offset: { y: stone } },
          to: { part: null, offset: { y: foot } },
        },
        ...metal,
      },
      {
        id: "hoop",
        shape: { type: "torus", radius, tube, round: true },
        ...metal,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: stone } },
        child: { part: "stone" },
      },
      {
        parent: { part: null, offset: { y: centre }, turn: { x: 90 } },
        child: { part: "hoop" },
      },
    ],
    fits: [
      { parts: ["stone", "drop"], depth: stone },
      { parts: ["hoop", "drop"], depth: tube },
    ],
    joints: [
      {
        id: "dropSwing",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: foot },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity("swing"),
        reverse: quantity("swing"),
        carries: ["stone", "drop"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: params.side === "left" ? "leftLobeWear" : "rightLobeWear",
        at: {
          part: null,
          offset: { y: sum(centre, difference(radius, tube)) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "stone",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: stoneDiameter,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "steel",
      acoustic: "metal",
    },
  };
}

/** Swing of the drop to either side where the author states none, degrees. */
const SWING: number = 60;
