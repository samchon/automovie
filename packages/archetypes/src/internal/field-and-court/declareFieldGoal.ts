import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";

/**
 * Two posts and a crossbar around the mouth: round pipes for ice hockey and
 * lacrosse, square bars for the others.
 */
export function declareFieldGoal(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeGoal.Dimension,
    { kind: AutoMovieArchetypeFieldGoal.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeFieldGoal.Dimension, number>
  >;
  const { width, height, bar, mass } = values;
  const { kind } = dimensions.choices;
  const round: boolean = kind === "iceHockeyGoal" || kind === "lacrosseGoal";
  const color: string = round ? "#d53635" : "#f7f7f7";
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeFieldGoal.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // Each post's middle stands half a bar outside the mouth, and the bar's
  // middle half a bar above it.
  const x = (side: number): number =>
    sum(
      { factor: side * 0.5, powers: { width: 1 } },
      { factor: side * 0.5, powers: { bar: 1 } },
    );
  const radius: number = sum({ factor: 0.5, powers: { bar: 1 } });
  const y: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: 0.5, powers: { bar: 1 } },
  );
  const tall: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: 1, powers: { bar: 1 } },
  );
  const span: number = sum(
    { factor: 1, powers: { width: 1 } },
    { factor: 2, powers: { bar: 1 } },
  );
  const middle: number = sum({ factor: 0.5, powers: { height: 1 } });
  const posts = [
    { name: "post-left", site: "leftPost", x: x(1) },
    { name: "post-right", site: "rightPost", x: x(-1) },
  ] as const;
  return {
    id,
    name: GOAL_BUILD_NAMES[kind],
    dimensions,
    parts: round
      ? [
          ...posts.map(
            (post): IAutoMovieModelElement => ({
              id: post.name,
              color,
              shape: {
                type: "strut",
                radius,
                from: { part: null, offset: { x: post.x } },
                to: { part: null, offset: { x: post.x, y } },
              },
            }),
          ),
          {
            id: "crossbar",
            color,
            shape: {
              type: "strut",
              radius,
              from: { part: "post-right", align: { y: "max" } },
              to: { part: "post-left", align: { y: "max" } },
            },
          },
        ]
      : [
          ...posts.map(
            (post): IAutoMovieModelElement => ({
              id: post.name,
              color,
              shape: {
                type: "box",
                width: bar,
                height: tall,
                depth: bar,
              },
            }),
          ),
          {
            id: "crossbar",
            color,
            shape: {
              type: "box",
              width: span,
              height: bar,
              depth: bar,
            },
          },
        ],
    connections: round
      ? []
      : [
          ...posts.map(
            (post): IAutoMovieModelConnection => ({
              parent: { part: null, offset: { x: post.x } },
              child: { part: post.name, align: { y: "min" } },
            }),
          ),
          {
            parent: { part: null, offset: { y: height } },
            child: { part: "crossbar", align: { y: "min" } },
          },
        ],
    sites: [
      {
        id: "crossbar",
        kind: "bar",
        symmetry: round ? "round" : "half",
        at: {
          part: "crossbar",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: bar,
        length: span,
      },
      ...posts.map(
        (post): IAutoMovieModelSite<AutoMovieArchetypeFieldGoal.Affordance> => ({
          id: post.site,
          kind: "bar",
          symmetry: "half",
          at: {
            part: post.name,
            align: { y: "min" },
            axes: "model",
            offset: { y: middle },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: bar,
          length: height,
        }),
      ),
      { id: "mouth", kind: "aperture", at: { part: null }, width, height },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
