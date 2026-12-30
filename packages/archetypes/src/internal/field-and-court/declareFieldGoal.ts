import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { touching } from "../contact-surfaces/touching";
import { COURT_COLORS } from "./COURT_COLORS";
import { declareGoalPocket } from "./declareGoalPocket";

/**
 * Two posts and a crossbar around the mouth, round pipes or square bars as the
 * frame's section says, and the net on its stays behind them.
 *
 * @param frame What the goal is called and how its posts and crossbar are made.
 * @param pocket The net's sizes, or `null` for a goal open behind.
 */
export function declareFieldGoal(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeFieldGoal.Dimension>,
  params: AutoMovieArchetypeFieldGoal.IParams,
  { name, section, color }: Readonly<AutoMovieArchetypeFieldGoal.IFrame & { name: string; color: string }>,
  pocket: AutoMovieArchetypeFieldGoal.IPocket | null,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeFieldGoal.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const bar = { dimension: "bar" } as const;
  const mass = { dimension: "mass" } as const;
  const round = section === "round";
  // Each post's middle stands half a bar outside the mouth, and the bar's
  // middle half a bar above it.
  const x = (side: number) => ({
    operator: "+",
    left: { operator: "*", left: { dimension: "width" }, right: { operator: "*" as const, left: side, right: 0.5 } },
    right: { operator: "*", left: { dimension: "bar" }, right: { operator: "*" as const, left: side, right: 0.5 } },
  } as const);
  const radius = ({
    operator: "*",
    left: { dimension: "bar" },
    right: 0.5,
  } as const);
  const y = ({
    operator: "+",
    left: { dimension: "height" },
    right: { operator: "*", left: { dimension: "bar" }, right: 0.5 },
  } as const);
  const span = ({
    operator: "+",
    left: { dimension: "width" },
    right: { operator: "*", left: { dimension: "bar" }, right: 2 },
  } as const);
  const middle = ({
    operator: "*",
    left: { dimension: "height" },
    right: 0.5,
  } as const);
  const posts = [
    { name: "post-left", site: "leftPost", x: x(1) },
    { name: "post-right", site: "rightPost", x: x(-1) },
  ] as const;
  const behind =
    pocket === null
      ? { parts: [], connections: [], sites: [] }
      : declareGoalPocket(
          pocket,
          x,
          { ...COURT_COLORS.goalPocket, ...params.colors },
          params.mesh,
        );
  const frame: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeFieldGoal.Dimension>[] = round
    ? [
        ...posts.map(
          (
            post,
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeFieldGoal.Dimension> => ({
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
          (
            post,
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeFieldGoal.Dimension> => ({
            id: post.name,
            color,
            shape: {
              type: "box",
              width: bar,
              height,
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
      ];
  const joined: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeFieldGoal.Dimension>[] = round
    ? []
    : [
        ...posts.map(
          (
            post,
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeFieldGoal.Dimension> => ({
            parent: { part: null, offset: { x: post.x } },
            child: { part: post.name, align: { y: "min" } },
          }),
        ),
        {
          parent: { part: null, offset: { y: height } },
          child: { part: "crossbar", align: { y: "min" } },
        },
      ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "fieldGoal",
    name,
    draw,
    parts: [...frame, ...behind.parts],
    // The bars, the stays and the nets' edges meet in one another's axes.
    fits: [{ parts: [...frame, ...behind.parts].map(({ id }) => id), depth: radius }],
    connections: [...joined, ...behind.connections],
    sites: touching([
      {
        id: "crossbar",
        symmetry: round ? "round" : "half",
        at: {
          part: "crossbar",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: bar,
        length: span,
      },
      ...posts.map(
        (
          post,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeFieldGoal.Affordance>, AutoMovieArchetypeFieldGoal.Dimension> => ({
          id: post.site,
          symmetry: "half",
          at: {
            part: post.name,
            align: { y: "min" },
            axes: "model",
            offset: { y: middle },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: bar,
          length: height,
        }),
      ),
      { id: "mouth", at: { part: null }, width, height },
      ...behind.sites,
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
