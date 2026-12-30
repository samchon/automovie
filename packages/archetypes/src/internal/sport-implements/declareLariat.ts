import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A loop, the hondo it runs through at its +Z point, the spoke to the swinging
 * hand and, beyond the hand, the rest of the rope wound in coils.
 *
 * The hondo is an eye of the same rope standing across the loop, and the loop
 * lies in it: on the floor at its far side, and one rope's thickness higher where
 * it passes over the eye's lower strand.
 *
 * A rope of measured matter is limp: the loop hangs from the hondo, the spoke runs on
 * from it to the coils, and the coils lie loose. Without it all three are stiff, and the
 * hondo draws the loop smaller as it runs in, while the hand takes the rope that the
 * loop gives.
 */
export function declareLariat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeLariat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLariat.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.lariat, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const loop = quantity<Dimension>("loop");
  const slack = quantity<Dimension>("slack");
  const coilRadius = quantity<Dimension>("coilRadius");
  const holdLength = quantity<Dimension>("holdLength");
  const radius = scaled(0.5, diameter);
  const close = quantity<Dimension>("close");
  const { matter } = params;
  const lengths: number = params.lengths ?? 16;
  const stiff: boolean = matter === undefined;
  /** Where the hand holds the spoke. */
  const hand = sum(
    scaled(0.5, sum(loop, quantity<Dimension>("hondoLength"))),
    quantity<Dimension>("spoke"),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lariat",
    name: "lariat",
    draw,
    parts: [
      {
        id: "loop",
        color: colors.rope,
        shape: {
          type: "torus",
          radius: scaled(0.5, loop),
          tube: radius,
          segments: lengths,
        },
        ...cordOf(matter, ["eye"]),
      },
      {
        id: "hondo",
        color: colors.hondo,
        shape: {
          type: "torus",
          radius: scaled(0.5, difference(quantity<Dimension>("hondoLength"), diameter)),
          tube: radius,
        },
      },
      {
        id: "spoke",
        color: colors.rope,
        shape: {
          type: "strut",
          radius,
          // Off the eye's far side and down to the floor at the hand.
          from: { part: "hondo", align: { z: "max" }, axes: "model" },
          to: {
            part: null,
            offset: {
              y: radius,
              // Limp, it runs on to the coils.
              z: stiff ? hand : sum(hand, slack),
            },
          },
        },
        ...cordOf(matter, ["tail"]),
      },
      {
        // The tail, wound in whole turns that lie one on another.
        id: "coil",
        color: colors.rope,
        shape: {
          type: "torus",
          radius: coilRadius,
          tube: radius,
          segments: lengths,
          winds: {
            turns: params.turns,
            length: quantity<Dimension>("length"),
            after: ["loop", "hondo", "spoke"],
          },
        },
        ...cordOf(matter, []),
      },
    ],
    connections: [
      {
        // Its middle stands half a rope's thickness above the far side's.
        parent: {
          part: null,
          offset: { y: diameter },
          facing: {
            out: { x: 0, y: loop, z: scaled(-1, diameter) },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        child: { part: "loop" },
      },
      {
        // The eye's own axis lies along X, so its own +X points down.
        parent: {
          part: null,
          offset: { z: scaled(0.5, loop) },
          turn: { z: -90 },
        },
        child: { part: "hondo", align: { x: "max" } },
      },
      {
        parent: {
          part: null,
          offset: {
            z: sum(hand, sum(slack, coilRadius)),
          },
        },
        child: { part: "coil", align: { y: "min" } },
      },
    ],
    ...(stiff && {
      joints: [
        {
          id: "close",
          kind: "slider",
          at: {
            part: "hondo",
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          travel: close,
          carries: ["hondo"],
          rides: null,
        },
        {
          id: "draw",
          kind: "slider",
          at: {
            part: "spoke",
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          travel: scaled(GIVEN, close),
          carries: ["spoke", "coil"],
          rides: null,
        },
      ],
      lines: [
        {
          // The rope that the loop has given. It is a little thinner than the spoke, so that
          // the spoke hides it while there is none.
          id: "given",
          color: colors.rope,
          radius: scaled(0.5, quantity<Dimension>("givenDiameter")),
          from: { part: "hondo", align: { z: "max" }, axes: "model" },
          to: { part: "spoke" },
        },
      ],
      formings: [
        {
          id: "closing",
          part: "loop",
          by: { of: "close" },
          rows: [
            { at: 0 },
            {
              at: close,
              shape: {
                type: "torus",
                radius: difference(scaled(0.5, loop), close),
                tube: radius,
                segments: lengths,
              },
            },
          ],
        },
      ],
      rig: {
        couplings: [
          {
            type: "sum",
            id: "ropeLength",
            terms: [
              { coordinate: { of: "draw" }, factor: 1 },
              { coordinate: { of: "close" }, factor: scaled(-1, GIVEN) },
            ],
            range: { least: 0, most: 0 },
          },
        ],
      },
    }),
    sites: touching([
      ...(stiff
        ? []
        : [
            { id: "eye", at: { part: "hondo" } } as const,
            { id: "tail", at: { part: "hondo", align: { z: "max" }, axes: "model" } } as const,
          ]),
      {
        id: "spoke",
        symmetry: "round",
        at: {
          part: "spoke",
          align: { y: "max" },
          axes: "model",
          ...(!stiff && { offset: { z: scaled(-1, slack) } }),
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        // Loop and spoke together.
        aperture: scaled(2, diameter),
        length: holdLength,
      },
      {
        id: "coils",
        symmetry: "round",
        at: {
          part: "coil",
          align: { z: "min" },
        },
        aperture: scaled(params.turns, diameter),
        length: holdLength,
      },
      {
        id: "hondo",
        at: {
          part: "hondo",
          align: { z: "min" },
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
      },
      {
        id: "loop",
        at: { part: "loop" },
        width: loop,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeLariat.Dimension;

/** What the hand gives way for each metre the hondo runs in: a circle's rope less that metre. */
const GIVEN = difference<Dimension>(scaled<Dimension>(2, Math.PI), 1);
