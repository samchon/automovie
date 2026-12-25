import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { touching } from "../contact-surfaces/touching";
import { STREET_COLORS } from "./STREET_COLORS";

/**
 * A foot under each end post, two rails between the posts and pickets between
 * the rails, evenly apart and as many as keep at least `spacing` between them.
 */
export function declareCrowdBarrier(
  params: AutoMovieArchetypeCrowdBarrier.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeObstacle.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrowdBarrier.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const tube = { dimension: "tube" } as const;
  const spacing = { dimension: "spacing" } as const;
  const mass = { dimension: "mass" } as const;
  const foot = { dimension: "foot" } as const;
  const bottomRail = { dimension: "bottomRail" } as const;
  const picket = { dimension: "picket" } as const;
  const radius = { operator: "*", left: 0.5, right: tube } as const;
  const span = {
    operator: "-",
    left: length,
    right: { operator: "*", left: 2, right: tube },
  } as const;
  const track = { operator: "-", left: length, right: tube } as const;
  const color: string = params.colors?.frame ?? STREET_COLORS.crowdBarrier.frame;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "crowdBarrier",
    name: "crowd barrier",
    draw,
    parts: [
      ...[
        { side: "left", x: { operator: "*", left: 0.5, right: track } as const },
        { side: "right", x: { operator: "*", left: -0.5, right: track } as const },
      ].flatMap((
        { side, x },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeObstacle.Dimension>[] => [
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
              offset: { y: { operator: "-", left: height, right: tube } },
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
            offset: { y: { operator: "-", left: bottomRail, right: tube } },
          },
          to: {
            part: "post-left",
            align: { y: "min" },
            offset: { y: { operator: "-", left: bottomRail, right: tube } },
          },
        },
      },
      {
        id: "picket",
        color,
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: picket },
          from: { part: null },
          to: {
            part: null,
            axes: "model",
            offset: { y: { operator: "-", left: { operator: "-", left: height, right: radius }, right: bottomRail } },
          },
        },
      },
    ],
    // The tubes are welded into each other's axes.
    fits: [{ parts: ["post-left", "post-right", "rail-top", "rail-bottom", "picket"], depth: radius }],
    repeats: [
      {
        parts: ["picket"],
        at: {
          part: "rail-bottom",
          align: { y: "min" },
          axes: "model",
          offset: { x: radius },
          turn: {},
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
    sites: touching([
      {
        id: "rail",
        symmetry: "round",
        at: {
          part: "rail-top",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: tube,
        length: span,
      },
    ]),
    physics: { mass, material: "steel" },
  };
}
