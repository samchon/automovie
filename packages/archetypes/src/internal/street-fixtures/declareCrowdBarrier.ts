import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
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
  /** `of` shares of the drawn dimensions, plus a fixed figure. */
  const sum = (
    of: Partial<Record<"height" | "length" | "tube", number>>,
    fixed: number = 0,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          ...(["height", "length", "tube"] as const).flatMap((key) =>
            of[key] === undefined
              ? []
              : [{ factor: of[key], powers: { [key]: 1 } }],
          ),
          { factor: fixed },
        ],
      },
      { height, length, tube },
    );
  const radius: number = sum({ tube: 0.5 });
  const span: number = sum({ length: 1, tube: -2 });
  const color: string = "#a7abb0";
  return {
    id,
    name: "crowd barrier",
    dimensions,
    parts: [
      ...[
        { side: "left", x: sum({ length: 0.5, tube: -0.5 }) },
        { side: "right", x: sum({ length: -0.5, tube: 0.5 }) },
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
              offset: { y: sum({ height: 1, tube: -1 }) },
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
            offset: { y: sum({ tube: -1 }, bottomRail) },
          },
          to: {
            part: "post-left",
            align: { y: "min" },
            offset: { y: sum({ tube: -1 }, bottomRail) },
          },
        },
      },
      {
        id: "picket",
        color,
        shape: {
          type: "strut",
          radius: picket / 2,
          from: { part: null },
          to: {
            part: null,
            axes: "model",
            offset: { y: sum({ height: 1, tube: -0.5 }, -bottomRail) },
          },
        },
      },
    ],
    repeats: [
      {
        parts: ["picket"],
        at: {
          part: "rail-bottom",
          align: { y: "min" },
          axes: "model",
          offset: { x: radius },
        },
        course: {
          type: "line",
          along: "x",
          align: "min",
          length: span,
          space: "evenly",
        },
        spacing: { least: spacing },
        first: 1,
      },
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
