import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { QUOTIENT } from "../model-laws/QUOTIENT";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWaterPoloGoal.Dimension, number>
  >;
  const { width, height, bar, mass } = values;
  const rows: number = 8;
  const columns: number = 23;
  const rear: number = 0.66;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeWaterPoloGoal.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // A post's middle stands half a bar outside the mouth.
  const post = (side: number): number =>
    sum(
      { factor: side * 0.5, powers: { width: 1 } },
      { factor: side * 0.5, powers: { bar: 1 } },
    );
  const crown: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: 0.5, powers: { bar: 1 } },
  );
  const half = (side: number): number =>
    sum({ factor: side * 0.5, powers: { width: 1 } });
  // The frame's back face and the net's rear, behind the mouth.
  const behind: number = sum({ factor: -1, powers: { bar: 1 } });
  const back: number = sum({ factor: -1, powers: { depth: 1 } });
  const span: number = sum(
    { factor: 1, powers: { width: 1 } },
    { factor: 2, powers: { bar: 1 } },
  );
  const floating: number = sum(
    { factor: 1, powers: { depth: 1 } },
    { factor: 1, powers: { bar: 1 } },
  );
  const abeam: number = sum(
    { factor: 0.5, powers: { bar: 1 } },
    { factor: -0.5, powers: { depth: 1 } },
  );
  const sides = [
    {
      name: "left",
      x: post(1),
      mouth: half(1),
      float: 0.08,
      inner: "min",
      edge: columns,
    },
    {
      name: "right",
      x: post(-1),
      mouth: half(-1),
      float: -0.08,
      inner: "max",
      edge: 0,
    },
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
  /** The place of a copy down a part, from its top, a step apart each. */
  function fall(
    part: string,
    align: { x?: "min" | "max"; z?: "min" | "max" },
  ): IAutoMovieModelAnchor {
    return {
      part,
      align: { ...align, y: "max" },
      spread: {
        index: "copy",
        to: { part, align: { ...align, y: "min" } },
        space: "start",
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
      ...sides.flatMap(({ name, x }): IAutoMovieModelElement[] => [
        {
          id: `post-${name}`,
          color: WATER_POLO_GOAL_FRAME,
          shape: { type: "box", width: bar, height, depth: bar },
        },
        {
          id: `float-${name}`,
          color: WATER_POLO_GOAL_FRAME,
          shape: { type: "box", width: 0.14, height: 0.13, depth: floating },
        },
        rod(
          `top-stay-${name}`,
          0.017,
          WATER_POLO_GOAL_FRAME,
          { x, y: crown, z: behind },
          { x, y: rear, z: back },
        ),
        rod(
          `rear-stay-${name}`,
          0.017,
          WATER_POLO_GOAL_FRAME,
          { x, y: 0.03, z: back },
          { x, y: rear, z: back },
        ),
      ]),
      {
        id: "crossbar",
        color: WATER_POLO_GOAL_FRAME,
        shape: { type: "box", width: span, height: bar, depth: bar },
      },
      // One column of the net, from the crossbar's back to the rear and from
      // the water to the rear.
      cord(
        "net-top",
        { x: 0, y: height, z: behind },
        { x: 0, y: rear, z: back },
      ),
      cord("net-back", { x: 0, y: 0, z: back }, { x: 0, y: rear, z: back }),
      cord(
        "net-cross",
        { x: half(-1), y: 0, z: back },
        { x: half(1), y: 0, z: back },
      ),
      // The side cords fan out: each runs from a share of the post's height to
      // the same share of the outer rear column.
      ...sides.map(
        ({ name, inner, edge }): IAutoMovieModelElement => ({
          id: `net-${name}`,
          color: WATER_POLO_GOAL_NET,
          shape: {
            type: "strut",
            radius: 0.003,
            from: fall(`post-${name}`, { x: inner, z: "min" }),
            to: fall(`net-back-${edge}`, {}),
          },
        }),
      ),
    ],
    repeats: [
      // Each copy takes its own share of the post's height and of the rear
      // column's, the first at the top.
      ...sides.map(({ name }) => ({
        parts: [`net-${name}`],
        course: { type: "offset", offset: {} } as const,
        count: rows,
        first: 1,
      })),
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
        spacing: AutoMovieCoreModelCompiler.derive(QUOTIENT, {
          a: rear,
          b: rows,
        }),
        first: 1,
      },
    ],
    connections: [
      ...sides.flatMap(({ name, mouth, float, inner }): IAutoMovieModelConnection[] => [
        {
          parent: { part: null, offset: { x: mouth } },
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
            offset: { x: float, y: -0.03, z: abeam },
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
