import { scaled } from "../authored-measures/scaled";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { crowned } from "../detail-forms/crowned";
import { cutOut } from "../detail-forms/cutOut";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { ribbed } from "../detail-forms/ribbed";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

const FULL = [-0.5, 0.5] as const;

/** A shank that ends in a hooked head, whose jaw is open to one side. */
const coupler = (out: 1 | -1): IDetailForm.Dress => {
  const plan = (corners: readonly (readonly [number, number])[]) =>
    corners.map(([x, z]) => [x, scaled<never>(out, z)] as const);
  return bodies(
    cutOut(
      "y",
      [-0.3, 0.3],
      plan([
        [-0.24, -0.5],
        [0.24, -0.5],
        [0.24, 0.18],
        [-0.24, 0.18],
      ]),
    ),
    cutOut(
      "y",
      FULL,
      plan([
        [-0.32, 0.1],
        [0.32, 0.1],
        [0.5, 0.2],
        [0.5, 0.46],
        [0.42, 0.5],
        [0.2, 0.5],
        [0.2, 0.44],
        [0.3, 0.4],
        [0.3, 0.3],
        [0, 0.26],
        [-0.14, 0.3],
        [-0.14, 0.42],
        [-0.3, 0.48],
        [-0.5, 0.36],
        [-0.5, 0.2],
      ]),
    ),
    {
      stud: [
        [0.22, 0],
        [0.22, 0.2],
        [0.16, 0.26],
      ],
      toward: "y",
      at: [-0.3, [0.5, -0.26], scaled<never>(out, 0.3)],
    },
  );
};

/** Two sole bars dropped between the axles, a transom, and a box and a spring over each wheel. */
const truck: IDetailForm.Dress = bodies(
  ...([-1, 1] as const).flatMap((side): ICellDress.IBody[] => [
    cutOut("x", side > 0 ? [0.36, 0.48] : [-0.48, -0.36], [
      [-0.5, 0.1], [-0.36, 0.1], [-0.24, -0.4], [0.24, -0.4], [0.36, 0.1], [0.5, 0.1], [0.5, 0.42],
      [0.3, 0.5], [-0.3, 0.5], [-0.5, 0.42],
    ]),
    ...[-0.44, 0.44].map((z): ICellDress.IBody =>
      block([side > 0 ? [0.34, 0.5] : [-0.5, -0.34], [-0.5, 0.2], [difference<never>(z, 0.05), sum<never>(z, 0.05)]], "x")),
  ]),
  block([[-0.4, 0.4], [-0.36, 0.44], [-0.11, 0.11]], "x"),
  ...[-0.46, 0.46].map((z) => block([[-0.4, 0.4], [0.12, 0.4], [difference<never>(z, 0.02), sum<never>(z, 0.02)]], "x")),
);

/** What each part of the carriage shows in high detail. */
export const RAIL_CARRIAGE_DRESS: readonly IDetailForm.Row[] = [
  [/^roof$/, crowned("z", [-0.4, -0.2, 0, 0.2, 0.4])],
  [/^end-wall-/, framed("z", 0.08, true)],
  // The corrugated skin under the windows.
  [/^sill-/, ribbed("x", [[-0.5, -0.4], [-0.3, -0.22], [-0.12, -0.04], [0.06, 0.14], [0.24, 0.32], [0.42, 0.5]])],
  [/^header-/, ribbed("x", [[-0.5, -0.36], [0.36, 0.5]])],
  [/^lintel-/, ribbed("x", [[-0.5, -0.3]])],
  [/^window-.*-post$/, BODY_DRESS.cover],
  [/-(lower|liner)$/, framed("x", 0.08)],
  [/-glass$/, pane("x")],
  [/-cap$/, framed("x", 0.12)],
  [/^seat-base-/, BODY_DRESS.kick],
  [/^seat-pad-/, softPad("y")],
  [/^seat-back-/, softPad("z")],
  [/^coupler--1$/, coupler(-1)],
  [/^coupler-1$/, coupler(1)],
  [/-frame$/, truck],
  [/-bolster$/, BODY_DRESS.cast],
  // Both wheels of a set run toward +X, and their flanges stand on the inner sides.
  [/-wheel-\d+--1$/, WHEEL_DRESS.railUpper],
  [/-wheel-\d+-1$/, WHEEL_DRESS.railLower],
];
