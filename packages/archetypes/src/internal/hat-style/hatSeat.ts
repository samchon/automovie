import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * The places every hat has on its axis: the inside top that rests on a head, the
 * top a hand is laid over, and the opening the head enters.
 *
 * @param opening The clear radius of the opening.
 * @returns The `wear`, `crownTop` and `band` sites.
 */
export function hatSeat(
  opening: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<AutoMovieArchetypeHat.Affordance>,
  Dimension
>[] {
  const height = quantity("height");
  const palm = scaled(0.4, quantity("depth"));
  return [
    {
      id: "wear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: difference(height, quantity("thickness")) },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
    },
    {
      id: "crownTop",
      kind: "surface",
      direction: "normal",
      at: {
        part: null,
        offset: { y: height },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: palm,
      depth: palm,
    },
    {
      id: "band",
      kind: "circular-aperture",
      at: {
        part: null,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      radius: opening,
    },
  ];
}

type Dimension = AutoMovieArchetypeHat.Dimension;
