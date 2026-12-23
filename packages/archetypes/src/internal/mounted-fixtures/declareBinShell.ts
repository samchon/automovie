import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeBin.Dimension;

/** One corner of a side view, forward and up. */
export type BinCorner = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  Dimension
>;

/** The parts of an open shell and how they are placed. */
export interface IBinShell {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
}

/** Each side panel, by the way it lies along the shell's own `+Z`. */
const SIDES = [
  { name: "left", sign: -0.5 },
  { name: "right", sign: 0.5 },
] as const;

/**
 * An open container from its side view: a sheet bent along its front, floor and
 * back, and a panel in each end.
 *
 * Local X runs forward, local Y up and the thickness across, so left (`+X` of
 * the model) is local `-Z`.
 *
 * @param outside The sheet's outer side from the front's upper edge under the
 *   body to the back's upper edge.
 * @param inside Its inner side, corner by corner beside the outer one.
 * @param look Colour and surface of every part.
 */
export function declareBinShell(
  outside: readonly BinCorner[],
  inside: readonly BinCorner[],
  look: Pick<IAutoMovieModelElement, "color" | "surface">,
): IBinShell {
  const width = quantity<Dimension>("width");
  const wall = quantity<Dimension>("wall");
  return {
    parts: [
      {
        id: "body",
        ...look,
        shape: {
          type: "extrusion",
          outer: [...outside, ...[...inside].reverse()],
          depth: width,
        },
      },
      ...SIDES.map(({ name }) => ({
        id: `side-${name}`,
        ...look,
        shape: { type: "extrusion" as const, outer: inside, depth: wall },
      })),
    ],
    connections: [
      { parent: { part: null, turn: { y: -90 } }, child: { part: "body" } },
      ...SIDES.map(({ name, sign }) => ({
        parent: {
          part: "body",
          offset: { z: scaled(sign, difference(width, wall)) },
        },
        child: { part: `side-${name}` },
      })),
    ],
  };
}
