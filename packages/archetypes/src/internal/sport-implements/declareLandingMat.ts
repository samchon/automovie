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
import { LANDING_MAT_COLOR } from "./LANDING_MAT_COLOR";

/**
 * A foam bed on the floor, its length along the jump, with two pads before it
 * that leave the vaulting box free where it has them.
 */
export function declareLandingMat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeLandingMat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLandingMat.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const padLength = quantity<Dimension>("padLength");
  const boxGap = quantity<Dimension>("boxGap");
  const pads = params.frontPads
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
    color: params.color ?? LANDING_MAT_COLOR,
    shape: { type: "box", width, height, depth },
    ...(params.foam === undefined
      ? {}
      : { yields: { type: "squeeze", ...params.foam } }),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "landingMat",
    name: params.kind === undefined ? "landing mat" : NAMES[params.kind],
    draw,
    parts: [
      foam("bed", width, length),
      ...pads.map(({ id }) =>
        foam(id, scaled(0.5, difference(width, boxGap)), padLength),
      ),
    ],
    connections: [
      {
        // The middle of the whole mat is the origin, and the pads lie before the bed.
        parent: {
          part: null,
          offset: { z: params.frontPads ? scaled(0.5, padLength) : 0 },
        },
        child: { part: "bed", align: { y: "min" } },
      },
      ...pads.map(({ id, side }) => ({
        parent: {
          part: null,
          offset: {
            x: scaled(scaled<Dimension>(side, 0.25), sum(width, boxGap)),
            z: scaled(-0.5, length),
          },
        },
        child: { part: id, align: { y: "min" as const } },
      })),
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "bed", align: { y: "max" } },
        width,
        depth: length,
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

const NAMES: Readonly<Record<AutoMovieArchetypeLandingMat.Kind, string>> = {
  highJump: "high jump mat",
  poleVault: "pole vault mat",
};
