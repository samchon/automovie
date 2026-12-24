import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { ROUNDABOUT_DISC_UNITS } from "./ROUNDABOUT_DISC_UNITS";

type Dimension = AutoMovieArchetypeRoundabout.DiscDimension;

/** Grab bars of a disc whose author states no count: authored. */
const BARS: number = 4;

/**
 * A round platform on the spindle with upright grab bars inboard of its rim,
 * spaced evenly round it.
 */
export function declareRoundaboutDisc(
  params: AutoMovieArchetypeRoundabout.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.DiscAffordance,
  Dimension
> {
  const {
    radius,
    height,
    deck,
    inboard,
    barHeight,
    barDiameter,
    gripLength,
    discMass: mass,
  } = params;
  const reach = quantity<Dimension>("barReach");
  const top = quantity<Dimension>("barHeight");
  const across = scaled(2, quantity<Dimension>("radius"));
  const grip = quantity<Dimension>("gripLength");
  return {
    type: "model",
    location: params.location,
    id: `${params.id ?? "roundabout"}-disc`,
    name: "roundabout disc",
    draw: authoredDraw<Dimension>(
      "roundaboutDisc",
      ROUNDABOUT_DISC_UNITS,
      {
        radius,
        height,
        deck,
        inboard,
        barHeight,
        barDiameter,
        gripLength,
        mass,
      },
      undefined,
      [
        {
          terms: { height: 1, deck: -1 },
          minimum: 0.001,
          reason: "The platform turns above the ground.",
        },
        {
          terms: { radius: 1, inboard: -1 },
          minimum: 0,
          reason: "The grab bars stand on their own side of the spindle.",
        },
        {
          terms: { barHeight: 1, gripLength: -1 },
          minimum: 0,
          reason: "A hand's hold lies on its bar.",
        },
      ],
      undefined,
      {
        barReach: difference(
          quantity<Dimension>("radius"),
          quantity<Dimension>("inboard"),
        ),
      },
    ),
    relations: [
      { type: "on", things: ["bar"], of: "platform" },
      { type: "apart", things: ["bar"], from: ["bar"] },
    ],
    parts: [
      {
        id: "platform",
        color: "#3a86ff",
        shape: {
          type: "cylinder",
          radius: quantity<Dimension>("radius"),
          height: quantity<Dimension>("deck"),
        },
      },
      {
        id: "bar",
        color: "#333333",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("barDiameter")),
          from: { part: null, offset: { z: reach } },
          to: { part: null, offset: { y: top, z: reach } },
        },
      },
    ],
    // Posts spaced evenly round the disc, the first toward +Z: `bar0Post`,
    // `bar1Post` and so on, each with its grab site `bar0`, `bar1`.
    repeats: [
      {
        parts: ["bar"],
        separator: "",
        tail: "Post",
        at: { part: "platform", align: { y: "max" } },
        course: { type: "circle" },
        count: params.bars ?? BARS,
        sites: touching([
          {
            id: "bar",
            kind: "handle",
            symmetry: "round",
            grip: "power",
            // In the copy's own frame, so that the contact faces out along its
            // radius whichever way the strut's roll lies.
            at: {
              part: null,
              offset: { y: difference(top, scaled(0.5, grip)), z: reach },
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            length: grip,
            aperture: quantity<Dimension>("barDiameter"),
          },
        ]),
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: quantity<Dimension>("height") } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    sites: touching([
      {
        id: "platform",
        kind: "surface",
        at: { part: "platform", align: { y: "max" } },
        width: across,
        depth: across,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
