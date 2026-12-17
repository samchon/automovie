import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../sport/field/AutoMovieArchetypeWaterPoloGoal";
import { WATER_POLO_GOAL_FRAME } from "./WATER_POLO_GOAL_FRAME";
import { WATER_POLO_GOAL_NET } from "./WATER_POLO_GOAL_NET";

/**
 * A square frame standing at the water's surface between two floats, with stays
 * and a cord net that closes the pocket behind it.
 */
export function declareWaterPoloGoal(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeWaterPoloGoal.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloGoal.Affordance,
  AutoMovieArchetypeWaterPoloGoal.Dimension
> {
  const { width, height, bar, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWaterPoloGoal.Dimension, number>
  >;
  const rows: number = 8;
  const columns: number = 23;
  const rear: number = 0.66;
  const sides = [
    { name: "left", sign: 1, inner: "min", edge: columns },
    { name: "right", sign: -1, inner: "max", edge: 0 },
  ] as const;
  function rod(
    part: string,
    radius: number,
    color: string,
    from: { x: number; y: number; z: number },
    to: { x: number; y: number; z: number },
  ): IAutoMovieModelElement {
    return {
      id: part,
      color,
      shape: {
        type: "strut",
        radius,
        from: { part: null, offset: from },
        to: { part: null, offset: to },
      },
    };
  }
  function cord(
    part: string,
    from: { x: number; y: number; z: number },
    to: { x: number; y: number; z: number },
  ): IAutoMovieModelElement {
    return rod(part, 0.003, WATER_POLO_GOAL_NET, from, to);
  }
  return {
    id,
    name: "floating water polo goal",
    dimensions,
    parts: [
      ...sides.flatMap(({ name, sign }): IAutoMovieModelElement[] => {
        const x: number = (sign * (width + bar)) / 2;
        return [
          {
            id: `post-${name}`,
            color: WATER_POLO_GOAL_FRAME,
            shape: { type: "box", width: bar, height, depth: bar },
          },
          {
            id: `float-${name}`,
            color: WATER_POLO_GOAL_FRAME,
            shape: {
              type: "box",
              width: 0.14,
              height: 0.13,
              depth: depth + bar,
            },
          },
          rod(
            `top-stay-${name}`,
            0.017,
            WATER_POLO_GOAL_FRAME,
            { x, y: height + bar / 2, z: -bar },
            { x, y: rear, z: -depth },
          ),
          rod(
            `rear-stay-${name}`,
            0.017,
            WATER_POLO_GOAL_FRAME,
            { x, y: 0.03, z: -depth },
            { x, y: rear, z: -depth },
          ),
        ];
      }),
      {
        id: "crossbar",
        color: WATER_POLO_GOAL_FRAME,
        shape: { type: "box", width: width + 2 * bar, height: bar, depth: bar },
      },
      // One column of the net, from the crossbar's back to the rear and from
      // the water to the rear.
      cord(
        "net-top",
        { x: 0, y: height, z: -bar },
        { x: 0, y: rear, z: -depth },
      ),
      cord(
        "net-back",
        { x: 0, y: 0, z: -depth },
        { x: 0, y: rear, z: -depth },
      ),
      cord(
        "net-cross",
        { x: -width / 2, y: 0, z: -depth },
        { x: width / 2, y: 0, z: -depth },
      ),
      // The side cords fan out: each runs from a share of the post's height to
      // the same share of the outer rear column.
      ...Array.from({ length: rows }, (_, i): IAutoMovieModelElement[] => {
        const share: number = (i + 1) / rows;
        return sides.map(
          ({ name, inner, edge }): IAutoMovieModelElement => ({
            id: `net-${name}-${i + 1}`,
            color: WATER_POLO_GOAL_NET,
            shape: {
              type: "strut",
              radius: 0.003,
              from: {
                part: `post-${name}`,
                align: { x: inner, y: { share }, z: "min" },
              },
              to: { part: `net-back-${edge}`, align: { y: { share } } },
            },
          }),
        );
      }).flat(),
    ],
    repeats: [
      {
        parts: ["net-top", "net-back"],
        course: { type: "line", along: "x", align: "center", length: width },
        count: columns + 1,
        first: 0,
      },
      {
        // From a row above the water to the rear, the last on the rear's top.
        parts: ["net-cross"],
        at: { part: null, offset: { y: rear } },
        course: { type: "line", along: "y", align: "max" },
        count: rows,
        spacing: rear / rows,
        first: 1,
      },
    ],
    connections: [
      ...sides.flatMap(({ name, sign, inner }): IAutoMovieModelConnection[] => [
        {
          parent: { part: null, offset: { x: (sign * width) / 2 } },
          child: {
            part: `post-${name}`,
            align: { x: inner, y: "min", z: "max" },
          },
        },
        {
          // The float lies beside the post, through the water's surface.
          parent: {
            part: `post-${name}`,
            align: { y: "min" },
            offset: { x: sign * 0.08, y: -0.03, z: (bar - depth) / 2 },
          },
          child: { part: `float-${name}` },
        },
      ]),
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "crossbar", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      { id: "mouth", kind: "aperture", at: { part: null }, width, height },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
