import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * An ox's horns, its ears and the three places a roper's loop aims at: the poll,
 * the middle between the horns' bases and the middle between the hocks.
 *
 * The bases and the roots lie on the head by its own radius, the `headRadius` of
 * the animal's draw, and the hocks by its `limbTrack`.
 *
 * @param horns The horns; undefined for a polled ox, which has no place between
 *   them either.
 * @param ears The ears; undefined where the head states its own.
 * @param colors The color of either.
 */
export function declareOxHead(
  horns: Readonly<AutoMovieArchetypeOx.IHorns> | undefined,
  ears: Readonly<AutoMovieArchetypeOx.IEars> | undefined,
  colors: Readonly<Record<"horns" | "ears", string>>,
): IQuadrupedFragment<"poll" | "horns" | "hind"> {
  const headRadius = quantity("headRadius");
  const track = quantity("limbTrack");
  const poll = {
    part: "head",
    align: { y: "min" },
    axes: "model",
  } as const satisfies Anchor;
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  const hornParts: readonly Part[] =
    horns === undefined
      ? []
      : sides.map(([side, sign]): Part => {
          const base: Anchor = {
            ...poll,
            offset: {
              x: scaled(sign * horns.apart, headRadius),
              y: scaled(horns.rise, headRadius),
            },
          };
          return {
            id: `${side}Horn`,
            color: colors.horns,
            shape: {
              type: "strut",
              radius: horns.radius,
              from: base,
              to: {
                ...base,
                turn: { z: -horns.lean * sign },
                reach: { y: horns.length },
              },
            },
          };
        });
  const earParts: readonly Part[] =
    ears === undefined
      ? []
      : sides.map(([side, sign]): Part => {
          // The ear's root lies its radius inside the side of the skull.
          const root: Anchor = {
            ...poll,
            offset: { x: scaled(sign, headRadius) },
            reach: { x: -sign * ears.radius },
          };
          return {
            id: `${side}Ear`,
            color: colors.ears,
            shape: {
              type: "strut",
              radius: ears.radius,
              from: root,
              to: {
                part: "head",
                cast: {
                  from: root,
                  toward: { x: sign, y: 0, z: 0 },
                  stop: { distance: ears.length, from: root },
                },
              },
            },
          };
        });
  const hornDepth =
    horns === undefined
      ? undefined
      : sum(
          scaled(
            Math.max(0, 1 - hornBaseDistance(horns.apart, horns.rise)),
            headRadius,
          ),
          horns.radius,
        );
  return {
    parts: [...hornParts, ...earParts],
    fits: [
      ...(hornDepth === undefined
        ? []
        : [
            { parts: ["head", "leftHorn"], depth: hornDepth },
            { parts: ["head", "rightHorn"], depth: hornDepth },
          ]),
      ...(ears === undefined
        ? []
        : [
            { parts: ["head", "leftEar"], depth: ears.radius },
            { parts: ["head", "rightEar"], depth: ears.radius },
          ]),
    ],
    sites: [
      {
        id: "poll",
        at: poll,
        width: scaled(2, headRadius),
      },
      ...(horns === undefined
        ? []
        : [
            {
              id: "horns",
              at: { ...poll, offset: { y: scaled(horns.rise, headRadius) } },
              width: scaled(2 * horns.apart, headRadius),
            } as const,
          ]),
      {
        id: "hind",
        at: {
          part: "leftHindTibia",
          align: { y: "max" },
          axes: "model",
          offset: { x: scaled(-1, track) },
        },
        rides: null,
        width: scaled(2, track),
      },
    ],
    carried: { head: hornParts.map(({ id }) => id) },
  };
}
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;

/** Overflow-safe binary64 radial distance in head-radius units, without host Math.hypot. */
function hornBaseDistance(apart: number, rise: number): number {
  const a: number = Math.abs(apart);
  const b: number = Math.abs(rise);
  const large: number = Math.max(a, b);
  if (large === 0) return 0;
  const ratio: number = Math.min(a, b) / large;
  return large * Math.sqrt(1 + ratio * ratio);
}
