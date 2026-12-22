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

type Dimension = AutoMovieArchetypeWatch.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const COLOR = "#2c2f33";

/** The buckle that closes the strap, a little wider and thicker than it. */
function buckle(): Node<IAutoMovieModelElement> {
  const strapWidth = quantity("strapWidth");
  return {
    id: "buckle",
    shape: {
      type: "box",
      width: scaled(1.2, strapWidth),
      height: scaled(1.5, quantity("thickness")),
      depth: scaled(0.5, strapWidth),
    },
    color: "#b9bcc0",
    surface: "steel",
  };
}

/**
 * The strap with the case seated on it: a straight band along Z, or a ring
 * round a wrist whose axis runs along X.
 *
 * @param worn Whether the strap is closed round a wrist.
 * @returns The strap and buckle, their connections and the two places on them.
 */
export function declareWatchStrap(worn: boolean): {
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
        aperture: scaled(1.5, thickness),
      },
    };
  const wrist = scaled(0.5, quantity("wristDiameter"));
  const outer = sum(wrist, thickness);
  const top = scaled(2, outer);
  const segments = 32;
  return {
    parts: [
      {
        id: "strap",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: outer, segments },
            { y: strapWidth, radius: outer, segments },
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
      aperture: scaled(1.2, strapWidth),
    },
  };
}
