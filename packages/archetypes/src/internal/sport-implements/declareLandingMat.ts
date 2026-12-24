import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * A foam bed on the floor, its length along the jump, with two pads before it
 * that leave the vaulting box free where the layout has them.
 *
 * @param draw The sizes.
 * @param params The kind and the foam.
 * @param padded Whether the front pads are there.
 */
export function declareLandingMat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeLandingMat.IParams,
  padded: boolean,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLandingMat.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const padLength = quantity<Dimension>("padLength");
  const boxGap = quantity<Dimension>("boxGap");
  const depth: Measure = padded ? difference(length, padLength) : length;
  const pads = padded
    ? ([
        { id: "leftPad", side: 1 },
        { id: "rightPad", side: -1 },
      ] as const)
    : [];
  const foam = (
    id: string,
    width: Measure,
    depth: Measure,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    color: params.color ?? "#2f5d9e",
    shape: { type: "box", width, height, depth },
    ...(params.foam === undefined
      ? {}
      : { yields: { type: "squeeze", ...params.foam } }),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "landingMat",
    name: params.kind === "highJump" ? "high jump mat" : "pole vault mat",
    draw,
    parts: [
      foam("bed", width, depth),
      ...pads.map(({ id }) =>
        foam(id, scaled(0.5, difference(width, boxGap)), padLength),
      ),
    ],
    connections: [
      {
        // Its far end stays where the whole mat's is.
        parent: {
          part: null,
          offset: { z: padded ? scaled(0.5, padLength) : 0 },
        },
        child: { part: "bed", align: { y: "min" } },
      },
      ...pads.map(({ id, side }) => ({
        parent: {
          part: null,
          offset: {
            x: scaled(side * 0.25, sum(width, boxGap)),
            z: scaled(-0.5, depth),
          },
        },
        child: { part: id, align: { y: "min" as const } },
      })),
    ],
    sites: touching([
      {
        id: "surface",
        kind: "surface",
        at: { part: "bed", align: { y: "max" } },
        width,
        depth,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
type Dimension = AutoMovieArchetypeLandingMat.Dimension;

type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
