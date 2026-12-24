import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLandmine } from "../../models/gym/AutoMovieArchetypeLandmine";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { LANDMINE_UNITS } from "./LANDMINE_UNITS";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * A tube on a pivot that holds one end of a bar.
 *
 * The tube swings about the upright post, rises about a level pin and lets the
 * bar turn about its own axis. The bar runs out of it toward `-Z`.
 */
export function createLandmine(
  params: AutoMovieArchetypeLandmine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.landmine, ...params.colors };
  const plate = quantity<Dimension>("plate");
  const pivot = quantity<Dimension>("pivot");
  const depth = quantity<Dimension>("depth");
  const stem = scaled(0.5, quantity<Dimension>("stem"));
  const bore = scaled(0.5, quantity<Dimension>("bore"));
  const outer = scaled(0.5, quantity<Dimension>("outer"));
  const back = scaled(-1, quantity<Dimension>("arm"));
  const wall = { inner: bore, outer } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "landmine",
    name: "landmine",
    draw: {
      family: "landmine",
      units: LANDMINE_UNITS,
      seed,
      fixed: {
        plate: params.plate, plateThickness: params.plateThickness, pivot: params.pivot, stem: params.stem,
        arm: params.arm, bore: params.bore, outer: params.outer, depth: params.depth,
        swing: params.swing, raise: params.raise, lower: params.lower, mass: params.mass,
      },
      limits: {
        ...authoredLimits<Dimension>(LANDMINE_UNITS, {
          plate: "The landmine stands on a plate.",
          plateThickness: "The plate is of metal.",
          stem: "A post carries the tube.",
          arm: "The tube turns clear of the post.",
          bore: "The bar's end goes in.",
          depth: "The bar's end goes in.",
          mass: "The landmine is weighed.",
        }),
        pivot: {
          ...authoredLimit<Dimension>("m", "The pin lies over the plate."),
          minimum: "plateThickness", open: "minimum",
        },
        outer: {
          ...authoredLimit<Dimension>("m", "The tube has a wall."),
          minimum: "bore", open: "minimum",
        },
        swing: {
          ...authoredLimit<Dimension>("degrees", "The tube swings to either side."), maximum: 180,
        },
        raise: {
          ...authoredLimit<Dimension>("degrees", "The bar's far end is lifted."), maximum: 180,
        },
        lower: {
          required: true, minimum: 0, maximum: 90, unit: "degrees",
          source: "Angle down to where the bar's far end lies on the floor.",
        },
      },
      constraints: [
        { terms: { stem: 0.5, arm: -1 }, maximum: 0, reason: "The tube turns clear of the post." },
      ],
    },
    parts: [
      {
        id: "plate", color: colors.base,
        shape: { type: "box", width: plate, height: quantity<Dimension>("plateThickness"), depth: plate },
      },
      {
        id: "post", color: colors.base,
        shape: {
          type: "strut", radius: stem,
          from: { part: "plate", align: { y: "max" } }, to: { part: null, offset: { y: pivot } },
        },
      },
      {
        id: "arm", color: colors.arm,
        shape: {
          type: "strut", radius: stem,
          from: { part: null, offset: { y: pivot } }, to: { part: null, offset: { y: pivot, z: back } },
        },
      },
      {
        id: "tube", color: colors.arm,
        shape: { type: "tube", stations: [{ ...wall, y: 0 }, { ...wall, y: depth }] },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "plate", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: pivot, z: back }, turn: { x: -90 } },
        child: { part: "tube", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "swing", kind: "hinge",
        at: {
          part: null, offset: { y: pivot },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: quantity<Dimension>("swing"), reverse: quantity<Dimension>("swing"),
        carries: [],
        rides: null,
      },
      {
        // A positive turn raises the bar's far end.
        id: "lift", kind: "hinge",
        at: {
          part: null, offset: { y: pivot },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: quantity<Dimension>("raise"), reverse: quantity<Dimension>("lower"),
        carries: ["arm", "tube"],
        rides: "swing",
      },
      {
        id: "spin", kind: "hinge", endless: true,
        at: {
          part: null, offset: { y: pivot, z: back },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: bore,
        strength: FREE_AXLE,
        carries: [],
        rides: "lift",
      },
    ],
    sites: touching([
      {
        // The tube's closed end, met by the end of a bar that runs out of it.
        id: "sleeve", rides: "spin",
        at: {
          part: null, offset: { y: pivot, z: back },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: bore, depth,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
type Affordance = AutoMovieArchetypeLandmine.Affordance;

type Dimension = AutoMovieArchetypeLandmine.Dimension;
