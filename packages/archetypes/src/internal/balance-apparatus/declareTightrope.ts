import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";

/**
 * A level wire along X between two posts that stand just outside its span.
 *
 * The wire runs on into each post as far as the post's axis. One with a sag gives in
 * its middle as far as its channel says.
 */
export function declareTightrope(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTightrope.Dimension>,
  params: Pick<AutoMovieArchetypeTightrope.IParams, "location" | "id" | "sag">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const height = { dimension: "height" } as const;
  const span = { dimension: "span" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const postRadius = { dimension: "postRadius" } as const;
  const overhang = { dimension: "overhang" } as const;
  // The axis of a post, one post radius outside the span.
  const axis = sum(scaled(0.5, span), postRadius);
  const posts = [
    { id: "post-left", side: 1, end: "y-max" },
    { id: "post-right", side: -1, end: "y-min" },
  ] as const;
  const give = params.sag === undefined
    ? null
    : saggingBar<AutoMovieArchetypeTightrope.Dimension>({
        part: "wire", span: scaled(2, axis), sag: { dimension: "sag" }, wire: true,
      });
  return {
    type: "model", location: params.location, id: params.id ?? "tightrope",
    name: "tightrope",
    draw,
    ...(give && { bends: [give.bend], rig: { channels: give.channels } }),
    parts: [
      {
        id: "wire",
        color: "#c8c3b8",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: diameter },
          from: {
            part: null,
            offset: { x: scaled(-1, axis), y: height },
          },
          to: { part: null, offset: { x: axis, y: height } },
        },
      },
      ...posts.map((
        { id, side },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTightrope.Dimension> => ({
        id,
        color: "#6b5a46",
        shape: {
          type: "strut",
          radius: postRadius,
          from: { part: null, offset: { x: scaled(side, axis) } },
          to: { part: null, offset: { x: scaled(side, axis), y: sum(height, overhang) } },
        },
      })),
    ],
    sites: touching([
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "wire",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        length: span,
        aperture: diameter,
      },
    ]),
    relations: [
      { type: "above", things: ["wire"] },
      // Each end lies wholly in its post, under the post's head.
      ...posts.map(({ id, end }) => ({ type: "inside", things: [{ part: "wire", end }], of: id } as const)),
    ],
    physics: { mass, material: "steel" },
  };
}
