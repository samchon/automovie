import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import type { MachineSeatAffordance } from "./MachineSeatAffordance";
import type { MachineSeatDimension } from "./MachineSeatDimension";

/**
 * The seat of a machine whose user faces `+Z`, its front edge over the origin
 * line, on a post from the beams on the floor.
 *
 * @param form Whether a leaned back and two handles beside the seat belong to it.
 * @param colors What the beams and the padding are colored.
 * @returns Its parts, and the site `seat` apart from the others.
 */
export function declareMachineSeat(form: {
  readonly back: boolean;
  readonly holds: boolean;
}, colors: Readonly<Record<"frame" | "pads", string>>): {
  readonly parts: readonly Node<IAutoMovieModelElement>[];
  readonly fits: readonly Node<IAutoMovieModelFit>[];
  readonly connections: readonly Node<IAutoMovieModelConnection>[];
  readonly seat: Node<IAutoMovieModelSite<Affordance>>;
  readonly sites: readonly Node<IAutoMovieModelSite<Affordance>>[];
} {
  const q = quantity<Dimension>;
  const tube = q("tube");
  const half = scaled(0.5, tube);
  const under = difference(q("seatHeight"), q("seatThickness"));
  const middle = scaled(-0.5, q("seatDepth"));
  const at = (x: Length, y: Length, z: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y, z },
  });
  const beam = (
    id: string, from: Node<IAutoMovieModelAnchor>, to: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.frame,
    shape: { type: "strut", section: { width: tube, depth: tube }, from, to },
  });
  const pad: Node<IAutoMovieModelAnchor> = {
    part: "back-pad",
    align: { z: "min" },
  };
  /** Straight down from the back to the middle of the beams on the floor. */
  const rear: Node<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: pad,
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null, offset: { y: half } } },
    },
  };
  const sides = form.holds
    ? ([{ name: "left", side: 1, hold: "leftSeatGrip" }, { name: "right", side: -1, hold: "rightSeatGrip" }] as const)
    : [];
  const level = difference(under, half);
  return {
    parts: [
      {
        id: "seat", color: colors.pads,
        shape: { type: "box", width: q("seatWidth"), height: q("seatThickness"), depth: q("seatDepth") },
      },
      beam("seat-post", at(0, half, middle), at(0, under, middle)),
      ...(form.back
        ? [
            {
              id: "back-pad", color: colors.pads,
              shape: { type: "box", width: q("seatWidth"), height: q("backLength"), depth: q("backThickness") },
            } satisfies Node<IAutoMovieModelElement>,
            beam("back-post", rear, pad),
            beam("spine", rear, at(0, half, middle)),
          ]
        : []),
      ...(form.holds
        ? [beam(
            "hold-bar",
            at(scaled(-0.5, q("holdSpacing")), level, middle), at(scaled(0.5, q("holdSpacing")), level, middle),
          )]
        : []),
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => {
        const x = scaled(scaled<never>(side, 0.5), q("holdSpacing"));
        const radius = scaled(0.5, q("hold"));
        return [
          {
            id: `hold-post-${name}`, color: colors.frame,
            shape: { type: "strut", radius, from: at(x, level, middle), to: at(x, q("holdHeight"), middle) },
          },
          {
            id: `hold-${name}`, color: colors.pads, surface: "rubber",
            shape: {
              type: "strut", radius,
              from: at(x, q("holdHeight"), difference(middle, scaled(0.5, q("holdLength")))),
              to: at(x, q("holdHeight"), sum(middle, scaled(0.5, q("holdLength")))),
            },
          },
        ];
      }),
    ],
    // The beams are welded into each other's axes, and each handle on its post.
    fits: [
      {
        parts: [
          "seat-post",
          ...(form.back ? ["back-pad", "back-post", "spine"] : []),
          ...(form.holds ? ["hold-bar", ...sides.map(({ name }) => `hold-post-${name}`)] : []),
        ],
        depth: half,
      },
      ...sides.map(({ name }) => ({
        parts: [`hold-post-${name}`, `hold-${name}`],
        depth: scaled(0.5, q("hold")),
      })),
    ].filter(({ parts }) => parts.length > 1),
    connections: [
      {
        parent: { part: null, offset: { y: q("seatHeight") } },
        child: { part: "seat", align: { y: "max", z: "max" } },
      },
      ...(form.back
        ? [{
            parent: {
              part: null, offset: { y: q("seatHeight"), z: scaled(-1, q("seatDepth")) },
              turn: { x: scaled(-1, q("lean")) },
            },
            child: { part: "back-pad", align: { y: "min", z: "max" } },
          } satisfies Node<IAutoMovieModelConnection>]
        : []),
    ],
    seat: sitting({
      id: "seat", at: { part: "seat", align: { y: "max", z: "max" } },
      width: q("seatWidth"), depth: q("seatDepth"),
    }),
    sites: [
      ...(form.back
        ? [{
            id: "backRest",
            at: {
              part: "back-pad", align: { z: "max" },
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
            },
            width: q("seatWidth"), depth: q("backLength"),
          } satisfies Node<IAutoMovieModelSite<Affordance>>]
        : []),
      ...sides.map(({ name, hold }): Node<IAutoMovieModelSite<Affordance>> => ({
        id: hold, symmetry: "round",
        at: {
          part: `hold-${name}`, axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: q("hold"), length: q("holdLength"),
      })),
    ],
  };
}
type Affordance = MachineSeatAffordance;
type Dimension = MachineSeatDimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
