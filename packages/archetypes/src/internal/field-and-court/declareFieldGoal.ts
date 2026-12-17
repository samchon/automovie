import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../sport/field/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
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
  const { width, height, bar, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeFieldGoal.Dimension, number>
  >;
  const { kind } = dimensions.choices;
  const round: boolean = kind === "iceHockeyGoal" || kind === "lacrosseGoal";
  const color: string = round ? "#d53635" : "#f7f7f7";
  const x: number = (width + bar) / 2;
  const y: number = height + bar / 2;
  const posts = [
    { name: "post-left", site: "leftPost", x },
    { name: "post-right", site: "rightPost", x: -x },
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
                radius: bar / 2,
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
              radius: bar / 2,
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
                height: height + bar,
                depth: bar,
              },
            }),
          ),
          {
            id: "crossbar",
            color,
            shape: {
              type: "box",
              width: width + 2 * bar,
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
        length: width + 2 * bar,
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
            offset: { y: height / 2 },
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
