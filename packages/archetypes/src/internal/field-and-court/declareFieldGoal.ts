import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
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
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension>,
  params: AutoMovieArchetypeFieldGoal.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const bar = { dimension: "bar" } as const;
  const mass = { dimension: "mass" } as const;
  const kind = params.kind ?? "footballGoal";
  const round: boolean = kind === "iceHockeyGoal" || kind === "lacrosseGoal";
  const color: string = round ? "#d53635" : "#f7f7f7";
  // Each post's middle stands half a bar outside the mouth, and the bar's
  // middle half a bar above it.
  const x = (side: number) => ({ operator: "+", left: { operator: "*", left: { dimension: "width" }, right: side * 0.5 }, right: { operator: "*", left: { dimension: "bar" }, right: side * 0.5 } } as const);
  const radius = ({ operator: "*", left: { dimension: "bar" }, right: 0.5 } as const);
  const y = ({ operator: "+", left: { dimension: "height" }, right: { operator: "*", left: { dimension: "bar" }, right: 0.5 } } as const);
  const tall = ({ operator: "+", left: { dimension: "height" }, right: { dimension: "bar" } } as const);
  const span = ({ operator: "+", left: { dimension: "width" }, right: { operator: "*", left: { dimension: "bar" }, right: 2 } } as const);
  const middle = ({ operator: "*", left: { dimension: "height" }, right: 0.5 } as const);
  const posts = [
    { name: "post-left", site: "leftPost", x: x(1) },
    { name: "post-right", site: "rightPost", x: x(-1) },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "fieldGoal",
    name: GOAL_BUILD_NAMES[kind],
    draw,
    parts: round
      ? [
          ...posts.map(
            (post): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension> => ({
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
            (post): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension> => ({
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
            (post): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeGoal.Dimension> => ({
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
        (post): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeFieldGoal.Affordance>, AutoMovieArchetypeGoal.Dimension> => ({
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
