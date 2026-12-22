import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";

type Dimension = AutoMovieArchetypeWatch.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * The strap with the case seated on it: a straight band along Z, or a ring
 * round a wrist whose axis runs along X.
 *
 * @param worn Whether the strap is closed round a wrist.
 * @returns The strap part, its connections and the two places on it.
 */
export function declareWatchStrap(worn: boolean): {
  part: Node<IAutoMovieModelElement>;
  connections: Node<IAutoMovieModelConnection>[];
  wear: Node<IAutoMovieModelAnchor>;
  clasp: Node<IAutoMovieModelAnchor>;
} {
  const thickness = wornSize("thickness");
  const strapWidth = wornSize("strapWidth");
  const color = "#2c2f33";
  if (!worn)
    return {
      part: {
        id: "strap",
        shape: {
          type: "box",
          width: strapWidth,
          height: thickness,
          depth: wornSize("depth"),
        },
        color,
      },
      connections: [
        {
          parent: { part: null },
          child: { part: "strap", align: { y: "min" } },
        },
        {
          parent: { part: "strap", align: { y: "max" } },
          child: { part: "case", align: { y: "min" } },
        },
      ],
      wear: { part: "strap", align: { y: "min" } },
      clasp: {
        part: "strap",
        align: { y: "max", z: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    };
  const wrist = wornScale(0.5, wornSize("wristDiameter"));
  const outer = wornAdd(wrist, thickness);
  const top = wornScale(2, outer);
  const half = wornScale(0.5, strapWidth);
  const segments = 32;
  return {
    part: {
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
      color,
    },
    connections: [
      {
        parent: {
          part: null,
          offset: { x: half, y: outer },
          turn: { z: 90 },
        },
        child: { part: "strap" },
      },
      {
        parent: { part: null, offset: { y: top } },
        child: { part: "case", align: { y: "min" } },
      },
    ],
    wear: { part: null, offset: { y: wornSub(top, thickness) } },
    clasp: {
      part: null,
      facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
  };
}
