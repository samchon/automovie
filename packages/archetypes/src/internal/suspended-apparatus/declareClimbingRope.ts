import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Affordance = AutoMovieArchetypeClimbingRope.Affordance;
type Dimension = AutoMovieArchetypeClimbingRope.Dimension;

/**
 * A rope hung from an overhead anchor.
 *
 * One that ends above the floor swings about its anchor. The rest of a longer
 * one lies on the floor toward `+Z`.
 *
 * @todo The rope stays straight under a climber. The engine's loose cord, which
 *   bends under its load and lays its tail on the floor, replaces the stiff
 *   pieces and their two hinges.
 */
export function declareClimbingRope(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeClimbingRope.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const anchor = quantity<Dimension>("anchor");
  const length = quantity<Dimension>("length");
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  const lies = params.length > params.anchor;
  const color = "#c9a96e";
  const foot = lies ? radius : difference(anchor, length);
  const hinges = [
    { id: "swing", out: { x: 1, y: 0, z: 0 }, rides: null },
    { id: "sway", out: { x: 0, y: 0, z: 1 }, rides: "swing" },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "climbingRope",
    name: "climbing rope",
    draw,
    parts: [
      {
        id: "rope",
        color,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: foot } },
          to: { part: null, offset: { y: anchor } },
        },
      },
      ...(lies
        ? [{
            id: "tail",
            color,
            shape: {
              type: "strut" as const,
              radius,
              from: { part: null, offset: { y: radius } },
              // What of the length does not hang, the hanging part ending on the tail's axis.
              to: { part: null, offset: { y: radius, z: sum(difference(length, anchor), radius) } },
            },
          }]
        : []),
    ],
    joints: lies
      ? []
      : hinges.map(({ id, out, rides }) => ({
          id,
          kind: "hinge" as const,
          at: { part: null, offset: { y: anchor }, facing: { out, along: { x: 0, y: 1, z: 0 } } },
          travel: 90,
          reverse: 90,
          carries: id === "sway" ? ["rope"] : [],
          rides,
        })),
    sites: touching([
      {
        id: "line",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "rope",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length: lies ? difference(anchor, radius) : length,
        radius,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
