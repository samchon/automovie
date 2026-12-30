import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

/**
 * A round platform that turns on the spindle with upright grab bars inboard of its rim,
 * spaced evenly round it.
 */
export function declareRoundaboutDisc(
  bars: number,
  colors: Readonly<Record<"platform" | "bar", string>>,
): Required<
  Pick<
    IAutoMovieModelDeclaration<
      AutoMovieArchetypeRoundabout.Affordance,
      Dimension
    >,
    "groups" | "parts" | "connections" | "joints" | "sites"
  >
> {
  const reach = quantity<Dimension>("barReach");
  const top = quantity<Dimension>("barHeight");
  const across = scaled(2, quantity<Dimension>("radius"));
  const grip = quantity<Dimension>("gripLength");
  return {
    parts: [
      {
        id: "platform",
        color: colors.platform,
        shape: {
          type: "cylinder",
          radius: quantity<Dimension>("radius"),
          height: quantity<Dimension>("deck"),
        },
      },
    ],
    groups: [{
      index: "post",
      count: { name: "bars", value: bars, least: 1, reason: "A roundabout has a bar to hold." },
      // The joint carries all the posts in the chosen course.
      atFirst: {
        carries: { disc: ["bar"] },
        relations: [
          { type: "on", things: ["bar"], of: "platform" },
          { type: "apart", things: ["bar"], from: ["bar"] },
        ],
        parts: [
          {
            id: "bar",
            color: colors.bar,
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
            count: bars,
            sites: touching([
              {
                id: "bar",
                symmetry: "round",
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
                rides: "disc",
              },
            ]),
          },
        ],
      },
    }],
    connections: [
      {
        parent: { part: null, offset: { y: quantity<Dimension>("height") } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "disc",
        kind: "hinge",
        endless: true,
        at: { part: null },
        strength: FREE_AXLE,
        carries: ["platform"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "platform",
        at: { part: "platform", align: { y: "max" } },
        surface: { type: "round", radius: quantity<Dimension>("radius") },
        width: across,
        depth: across,
      },
    ]),
  };
}

type Dimension = AutoMovieArchetypeRoundabout.Dimension;
