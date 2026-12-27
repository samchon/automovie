import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sheetOf } from "../yielding-parts/sheetOf";

/**
 * The strap with the case seated on it: a straight band along Z, or a ring
 * round an oval wrist whose axis runs along X.
 *
 * A flat strap lies open, and a closed one fits the stated wrist.
 *
 * @param worn Whether the strap is closed round a wrist.
 * @param sheet What was measured of a flat strap; absent, it is stiff.
 * @param colors The colors of the strap and of its buckle.
 * @returns The strap and buckle, their connections and the two places on them.
 */
export function declareWatchStrap(
  worn: boolean,
  sheet: AutoMovieArchetypeWatch.IFlat["sheet"],
  colors: Readonly<Record<"strap" | "buckle", string>>,
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  fits: Node<IAutoMovieModelFit>[];
  wear: Node<IAutoMovieModelAnchor>;
  clasp: Node<IAutoMovieModelSite<AutoMovieArchetypeWatch.Affordance>>;
} {
  const thickness = quantity("thickness");
  const strapWidth = quantity("strapWidth");
  const buckleFit: Node<IAutoMovieModelFit>[] = [
    {
      parts: ["strap", "buckle"],
      depth: {
        operator: "min",
        left: thickness,
        right: quantity("buckleThickness"),
      },
    },
  ];
  const handle = {
    id: "clasp",
    symmetry: "none",
  } as const;
  if (!worn)
    return {
      parts: [
        {
          id: "strap",
          shape: {
            type: "box",
            width: strapWidth,
            height: thickness,
            depth: quantity("depth"),
          },
          color: colors.strap,
          roughness: STRAP,
          // It is fast under the case and at its buckle, and limp between.
          ...sheetOf(sheet, "z", ["wear", "clasp"]),
        },
        buckle(colors.buckle),
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "strap", align: { y: "min" } },
        },
        {
          parent: { part: "strap", align: { y: "max" } },
          child: { part: "case", align: { y: "min" } },
        },
        {
          parent: { part: "strap", align: { y: "min", z: "max" } },
          child: { part: "buckle", align: { y: "min", z: "max" } },
        },
      ],
      fits: buckleFit,
      wear: { part: "strap", align: { y: "min" } },
      clasp: {
        ...handle,
        at: {
          part: "buckle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: quantity("buckleThickness"),
      },
    };
  // The strap lies on its side: its own X stands up and its Z runs across.
  const deep = scaled(0.5, quantity("wristDepth"));
  const wide = scaled(0.5, quantity("wristDiameter"));
  const outer = sum(deep, thickness);
  const top = scaled(2, outer);
  const round = { x: outer, z: sum(wide, thickness) };
  const wrist = { x: deep, z: wide };
  const segments = 32;
  return {
    parts: [
      {
        id: "strap",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: round, segments },
            { y: strapWidth, radius: round, segments },
          ],
          inner: [
            { y: 0, radius: wrist, segments },
            { y: strapWidth, radius: wrist, segments },
          ],
        },
        color: colors.strap,
        roughness: STRAP,
      },
      buckle(colors.buckle),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: scaled(0.5, strapWidth), y: outer },
          turn: { z: 90 },
        },
        child: { part: "strap" },
      },
      {
        parent: { part: null, offset: { y: top } },
        child: { part: "case", align: { y: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "buckle", align: { y: "min" } },
      },
    ],
    fits: buckleFit,
    wear: { part: null, offset: { y: difference(top, thickness) } },
    clasp: {
      ...handle,
      at: {
        part: "buckle",
        axes: "model",
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      aperture: quantity("buckleWidth"),
    },
  };
}
type Dimension = AutoMovieArchetypeWatch.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The buckle that closes the strap. */
function buckle(color: string): Node<IAutoMovieModelElement> {
  return {
    id: "buckle",
    shape: {
      type: "box",
      width: quantity("buckleWidth"),
      height: quantity("buckleThickness"),
      depth: quantity("buckleLength"),
    },
    color,
    // Brushed steel. Estimated.
    roughness: 0.35,
    surface: "steel",
  };
}

/** The matt rubber or leather of a strap. Estimated. */
const STRAP: number = 0.65;
