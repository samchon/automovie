import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrowdBarrier } from "../../architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { CROWD_BARRIER_ESTIMATES } from "./CROWD_BARRIER_ESTIMATES";

/**
 * A foot under each end post, two rails between the posts and pickets between
 * the rails, evenly apart and as many as keep at least `spacing` between them.
 */
export function declareCrowdBarrier(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCrowdBarrier.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrowdBarrier.Affordance,
  AutoMovieArchetypeCrowdBarrier.Dimension
> {
  const { length, height, tube, spacing, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCrowdBarrier.Dimension, number>
    >;
  const { foot, bottomRail, picket } = CROWD_BARRIER_ESTIMATES;
  const radius: number = tube / 2;
  const span: number = length - 2 * tube;
  const gaps: number = Math.floor(span / spacing);
  const color: string = "#a7abb0";
  return {
    id,
    name: "crowd barrier",
    dimensions,
    parts: [
      ...[
        { side: "left", x: length / 2 - radius },
        { side: "right", x: radius - length / 2 },
      ].flatMap(({ side, x }): IAutoMovieModelElement[] => [
        {
          id: `foot-${side}`,
          color,
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: { x, y: radius } },
            to: { part: null, offset: { x, y: radius, z: foot } },
          },
        },
        {
          id: `post-${side}`,
          color,
          shape: {
            type: "strut",
            radius,
            from: {
              part: `foot-${side}`,
              axes: "model",
              offset: { y: radius },
            },
            to: {
              part: `foot-${side}`,
              axes: "model",
              offset: { y: height - tube },
            },
          },
        },
      ]),
      {
        id: "rail-top",
        color,
        shape: {
          type: "strut",
          radius,
          from: { part: "post-right", align: { y: "max" } },
          to: { part: "post-left", align: { y: "max" } },
        },
      },
      {
        id: "rail-bottom",
        color,
        shape: {
          type: "strut",
          radius,
          from: {
            part: "post-right",
            align: { y: "min" },
            offset: { y: bottomRail - tube },
          },
          to: {
            part: "post-left",
            align: { y: "min" },
            offset: { y: bottomRail - tube },
          },
        },
      },
      ...Array.from(
        { length: gaps - 1 },
        (_, index): IAutoMovieModelElement => {
          const offset = { y: radius + (span * (index + 1)) / gaps };
          return {
            id: `picket-${index + 1}`,
            color,
            shape: {
              type: "strut",
              radius: picket / 2,
              from: { part: "rail-bottom", align: { y: "min" }, offset },
              to: { part: "rail-top", align: { y: "min" }, offset },
            },
          };
        },
      ),
    ],
    sites: [
      {
        id: "rail",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "rail-top",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: tube,
        length: span,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
