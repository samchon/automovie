import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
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
 * @todo A flat strap cannot be closed, and a closed one is stiff and fits the
 * stated wrist alone. When the engine lays a limp band round a body and fastens
 * its ends, one flat strap with its buckle serves both forms.
 *
 * @param worn Whether the strap is closed round a wrist.
 * @param sheet What was measured of a flat strap; absent, it is stiff.
 * @returns The strap and buckle, their connections and the two places on them.
 */
export function declareWatchStrap(
  worn: boolean,
  sheet: AutoMovieArchetypeWatch.IFlat["sheet"],
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  wear: Node<IAutoMovieModelAnchor>;
  clasp: Node<IAutoMovieModelSite<AutoMovieArchetypeWatch.Affordance>>;
} {
  const thickness = quantity("thickness");
  const strapWidth = quantity("strapWidth");
  const handle = {
    id: "clasp",
    kind: "handle",
    symmetry: "none",
    grip: "precision",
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
          color: COLOR,
          // It is fast under the case and at its buckle, and limp between.
          ...sheetOf(sheet, "z", ["wear", "clasp"]),
        },
        buckle(),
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
        color: COLOR,
      },
      buckle(),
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

const COLOR = "#2c2f33";

/** The buckle that closes the strap. */
function buckle(): Node<IAutoMovieModelElement> {
  return {
    id: "buckle",
    shape: {
      type: "box",
      width: quantity("buckleWidth"),
      height: quantity("buckleThickness"),
      depth: quantity("buckleLength"),
    },
    color: "#b9bcc0",
    surface: "steel",
  };
}
