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
import { cordOf } from "../yielding-parts/cordOf";
import { SUSPENDED_COLORS } from "./SUSPENDED_COLORS";

/**
 * A rope hung from an overhead anchor.
 *
 * The rest of one that is longer than its anchor is high lies on the floor toward
 * `+Z`. A rope of measured matter is one limp cord with its tail. Without it the rope
 * is straight, and one that ends above the floor swings about its anchor.
 */
export function declareClimbingRope(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeClimbingRope.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...SUSPENDED_COLORS.climbingRope, ...params.colors };
  const anchor = quantity<Dimension>("anchor");
  const length = quantity<Dimension>("length");
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  const lies = { operator: ">", left: length, right: anchor } as const;
  const hangs = difference<Dimension>(1, lies);
  const limp = params.matter !== undefined;
  // What of the length does not hang, the hanging part ending on the tail's axis.
  const rest = sum(difference(length, anchor), radius);
  const foot = difference(anchor, length);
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
        enabled: hangs,
        color: colors.rope,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: foot } },
          to: { part: null, offset: { y: anchor } },
        },
        ...cordOf(params.matter, ["anchor"]),
      },
      {
        id: "rope",
        enabled: lies,
        color: colors.rope,
        shape: limp
          ? {
              type: "path",
              radius,
              points: [{ x: 0, y: anchor, z: 0 }, { x: 0, y: radius, z: 0 }, { x: 0, y: radius, z: rest }],
            }
          : {
              type: "strut",
              radius,
              from: { part: null, offset: { y: radius } },
              to: { part: null, offset: { y: anchor } },
            },
        ...cordOf(params.matter, ["anchor"]),
      },
      ...(!limp
        ? [{
            id: "tail",
            enabled: lies,
            color: colors.rope,
            shape: {
              type: "strut" as const,
              radius,
              from: { part: null, offset: { y: radius } },
              to: { part: null, offset: { y: radius, z: rest } },
            },
          }]
        : []),
    ],
    joints: limp
      ? []
      : hinges.map(({ id, out, rides }) => ({
          id,
          enabled: hangs,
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
        enabled: hangs,
        symmetry: "round",
        at: {
          part: "rope",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length,
        radius,
      },
      {
        id: "line",
        enabled: lies,
        symmetry: "round",
        at: {
          part: "rope",
          axes: "model",
          // The middle of what hangs; a path keeps the model's axes as its own.
          ...(limp && { offset: { y: scaled(0.5, sum(anchor, radius)) } }),
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length: difference(anchor, radius),
        radius,
      },
      {
        id: "anchor",
        at: { part: null, offset: { y: anchor } },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
type Affordance = AutoMovieArchetypeClimbingRope.Affordance;

type Dimension = AutoMovieArchetypeClimbingRope.Dimension;
