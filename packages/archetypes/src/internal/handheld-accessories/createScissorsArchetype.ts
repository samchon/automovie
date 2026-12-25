import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { SCISSORS_COLORS } from "./SCISSORS_COLORS";
import { SCISSORS_SIZE } from "./SCISSORS_SIZE";

type Dimension = AutoMovieArchetypeScissors.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Lays an outline of X and Y level, its `+Y` along the model's `+Z`. */
const LEVEL = { x: 90 } as const;

/**
 * A pair of scissors lying flat, closed, its two halves on one screw at the
 * origin. Each half crosses from its ring on one side to its blade on the other,
 * and the upper half turns on the lower one.
 */
export function createScissorsArchetype(
  params: AutoMovieArchetypeScissors.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScissors.Affordance,
  Dimension
> {
  const colors = { ...SCISSORS_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const blade = quantity<Dimension>("blade");
  const thickness = quantity<Dimension>("thickness");
  const ring = quantity<Dimension>("ring");
  const bow = quantity<Dimension>("bow");
  const bowHeight = quantity<Dimension>("bowHeight");
  // Closed, each cutting edge lies this far beyond the middle.
  const lap: Bind = scaled(0.5, quantity<Dimension>("overlap"));
  const half: Bind = scaled(0.5, quantity<Dimension>("bladeWidth"));
  const outer: Bind = sum(scaled(0.5, ring), bow);
  const centre: Bind = difference(outer, difference(length, blade));
  const rim: Bind = sum(centre, difference(outer, scaled(0.5, bow)));
  /** Shank and blade of the half whose ring lies on this side of the middle. */
  const outline = (side: 1 | -1) => {
    const at = (x: Bind, y: Bind) => ({ x: scaled(side, x), y });
    const points = [
      at(difference(outer, bow), rim),
      at(sum(outer, bow), rim),
      at(half, 0),
      at(lap, half),
      at(lap, blade),
      at(scaled(-1, lap), blade),
      at(scaled(-1, half), 0),
    ];
    return side === 1 ? points : points.reverse();
  };
  const bore = circleOutline(scaled(0.5, ring));
  const facing = { out: { x: 0, y: 1, z: 0 }, along: "z" } as const;
  const layer: Bind = scaled(0.5, thickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scissors",
    name: "scissors",
    draw: {
      family: "scissors",
      units: {
        length: "m",
        blade: "m",
        bladeWidth: "m",
        thickness: "m",
        overlap: "m",
        ring: "m",
        bow: "m",
        bowHeight: "m",
        screw: "m",
        opening: "degrees",
        mass: "kg",
      },
      fixed: { ...SCISSORS_SIZE, ...params.fixed },
      limits: {
        length: authoredLimit("m", "The scissors have a length."),
        blade: {
          ...authoredLimit("m", "The blades are longer than wide."),
          minimum: "bladeWidth",
        },
        bladeWidth: authoredLimit("m", "The blades have a width."),
        thickness: authoredLimit("m", "The blades have a thickness."),
        overlap: {
          ...authoredLimit("m", "The shut blades pass each other by less than their width."),
          maximum: "bladeWidth",
          open: "both",
        },
        ring: authoredLimit("m", "A finger goes through a ring."),
        bow: authoredLimit("m", "A ring has a rim."),
        bowHeight: authoredLimit("m", "A ring's rim has a height."),
        screw: {
          ...authoredLimit("m", "The screw goes through the blades."),
          maximum: "bladeWidth",
          open: "both",
        },
        opening: {
          ...authoredLimit("degrees", "The halves turn less than half round."),
          maximum: 180,
          open: "both",
        },
        mass: authoredLimit("kg", "The scissors have a mass."),
      },
      laws: { bowHeight: scaled(1, bow), screw: scaled(0.5, quantity("bladeWidth")) },
      constraints: [
        {
          // The length is the ring, the shank and the blade in one line.
          terms: { length: 1, blade: -1, ring: -1, bow: -2 },
          minimum: 0,
          reason: "The rings lie behind the pivot.",
        },
      ],
    },
    parts: [
      extrudedPart("blade-lower", outline(1), thickness, colors.steel),
      extrudedPart("ring-finger", circleOutline(outer), bowHeight, colors.rings, [bore]),
      extrudedPart("blade-upper", outline(-1), thickness, colors.steel),
      extrudedPart("ring-thumb", circleOutline(outer), bowHeight, colors.rings, [bore]),
      roundPart("screw", scaled(0.5, quantity("screw")), scaled(2, thickness), colors.steel),
    ],
    // The two halves slide on each other in the plane of the pivot.
    connections: [
      placeAt("blade-lower", { y: scaled(-1, layer) }, undefined, LEVEL),
      placeAt("ring-finger", { x: outer, y: scaled(-1, layer), z: centre }, undefined, LEVEL),
      placeAt("blade-upper", { y: layer }, undefined, LEVEL),
      placeAt("ring-thumb", { x: scaled(-1, outer), y: layer, z: centre }, undefined, LEVEL),
      placeAt("screw", { y: scaled(-1, thickness) }),
    ],
    fits: [
      {
        parts: ["screw", "blade-lower", "blade-upper"],
        depth: scaled(0.5, quantity("screw")),
      },
      { parts: ["blade-lower", "ring-finger"], depth: scaled(0.5, bow) },
      { parts: ["blade-upper", "ring-thumb"], depth: scaled(0.5, bow) },
    ],
    joints: [
      {
        id: "pivot",
        kind: "hinge",
        at: { part: null },
        travel: quantity<Dimension>("opening"),
        carries: ["blade-upper", "ring-thumb"],
      },
    ],
    sites: touching([
      {
        id: "fingerRing",
        symmetry: "round",
        at: { part: "ring-finger", axes: "model", facing },
        aperture: ring,
        length: ring,
      },
      {
        id: "thumbRing",
        symmetry: "round",
        at: { part: "ring-thumb", axes: "model", facing },
        aperture: ring,
        length: ring,
      },
      {
        // On the fixed half's edge, which the other edge passes from `+X`.
        id: "cutEdge",
        at: { part: null, offset: { x: lap, z: scaled(0.5, blade) } },
      },
      { id: "tip", at: { part: null, offset: { z: blade } } },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
