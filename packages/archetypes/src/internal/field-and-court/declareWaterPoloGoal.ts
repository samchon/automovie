import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { touching } from "../contact-surfaces/touching";
import { WATER_POLO_GOAL_BUILD } from "./WATER_POLO_GOAL_BUILD";
import { WATER_POLO_GOAL_NET } from "./WATER_POLO_GOAL_NET";
import { declareWaterPoloNet } from "./declareWaterPoloNet";

/** The water polo goal frame's colour. */
const WATER_POLO_GOAL_FRAME: string = "#fbf9ef";

/**
 * A square frame standing at the water's surface between two floats, with stays
 * and a cord net that closes the pocket behind it.
 *
 * The net's cords are stiff struts, which stop a ball and do not give. With a
 * measured mesh, limp nets between the stays take their place.
 */
export function declareWaterPoloGoal(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWaterPoloGoal.Dimension>,
  params: AutoMovieArchetypeWaterPoloGoal.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloGoal.Affordance,
  AutoMovieArchetypeWaterPoloGoal.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const bar = { dimension: "bar" } as const;
  const mass = { dimension: "mass" } as const;
  const { rows, columns, rear, float: buoy, stay, cord: line } = {
    ...WATER_POLO_GOAL_BUILD,
    ...params.build,
  };
  // A post's middle stands half a bar outside the mouth.
  const post = (side: number) => ({
    operator: "+",
    left: { operator: "*", left: { dimension: "width" }, right: side * 0.5 },
    right: { operator: "*", left: { dimension: "bar" }, right: side * 0.5 },
  } as const);
  const crown = ({
    operator: "+",
    left: { dimension: "height" },
    right: { operator: "*", left: { dimension: "bar" }, right: 0.5 },
  } as const);
  const half = (side: number) => ({
    operator: "*",
    left: { dimension: "width" },
    right: side * 0.5,
  } as const);
  // The frame's back face and the net's rear, behind the mouth.
  const behind = ({
    operator: "*",
    left: { dimension: "bar" },
    right: -1,
  } as const);
  const back = ({
    operator: "*",
    left: { dimension: "depth" },
    right: -1,
  } as const);
  const span = ({
    operator: "+",
    left: { dimension: "width" },
    right: { operator: "*", left: { dimension: "bar" }, right: 2 },
  } as const);
  const floating = ({
    operator: "+",
    left: { dimension: "depth" },
    right: { dimension: "bar" },
  } as const);
  const abeam = ({
    operator: "+",
    left: { operator: "*", left: { dimension: "bar" }, right: 0.5 },
    right: { operator: "*", left: { dimension: "depth" }, right: -0.5 },
  } as const);
  const sides = [
    {
      name: "left",
      x: post(1),
      mouth: half(1),
      float: buoy.out,
      inner: "min",
      edge: columns,
    },
    {
      name: "right",
      x: post(-1),
      mouth: half(-1),
      float: -buoy.out,
      inner: "max",
      edge: 0,
    },
  ] as const;
  function rod(
    part: string,
    radius: number,
    color: string,
    from: IAutoMovieModelDeclaration.IBind<{ x: number; y: number; z: number }, AutoMovieArchetypeWaterPoloGoal.Dimension>,
    to: IAutoMovieModelDeclaration.IBind<{ x: number; y: number; z: number }, AutoMovieArchetypeWaterPoloGoal.Dimension>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeWaterPoloGoal.Dimension> {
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
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeWaterPoloGoal.Dimension> {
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
    from: IAutoMovieModelDeclaration.IBind<{ x: number; y: number; z: number }, AutoMovieArchetypeWaterPoloGoal.Dimension>,
    to: IAutoMovieModelDeclaration.IBind<{ x: number; y: number; z: number }, AutoMovieArchetypeWaterPoloGoal.Dimension>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeWaterPoloGoal.Dimension> {
    return rod(part, line, WATER_POLO_GOAL_NET, from, to);
  }
  const net = params.mesh === undefined
    ? undefined
    : declareWaterPoloNet({ mesh: params.mesh, twine: 2 * line, rear, deep: 4 * stay.radius, post });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "waterPoloGoal",
    name: "floating water polo goal",
    draw,
    parts: [
      ...sides.flatMap((
        { name, x },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeWaterPoloGoal.Dimension>[] => [
        {
          id: `post-${name}`,
          color: WATER_POLO_GOAL_FRAME,
          shape: { type: "box", width: bar, height, depth: bar },
        },
        {
          id: `float-${name}`,
          color: WATER_POLO_GOAL_FRAME,
          shape: { type: "box", width: buoy.width, height: buoy.height, depth: floating },
        },
        rod(
          `top-stay-${name}`,
          stay.radius,
          WATER_POLO_GOAL_FRAME,
          { x, y: crown, z: behind },
          { x, y: rear, z: back },
        ),
        rod(
          `rear-stay-${name}`,
          stay.radius,
          WATER_POLO_GOAL_FRAME,
          { x, y: stay.foot, z: back },
          { x, y: rear, z: back },
        ),
      ]),
      {
        id: "crossbar",
        color: WATER_POLO_GOAL_FRAME,
        shape: { type: "box", width: span, height: bar, depth: bar },
      },
      ...(net === undefined ? [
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
        (
          { name, inner, edge },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeWaterPoloGoal.Dimension> => ({
          id: `net-${name}`,
          color: WATER_POLO_GOAL_NET,
          shape: {
            type: "strut",
            radius: line,
            from: fall(`post-${name}`, { x: inner, z: "min" }),
            to: fall(`net-back-${edge}`, {}),
          },
        }),
      ),
      ] : [
        // The netting folds down over it from the top to the rear.
        rod(
          "rear-rail",
          stay.radius,
          WATER_POLO_GOAL_FRAME,
          { x: post(-1), y: rear, z: back },
          { x: post(1), y: rear, z: back },
        ),
        ...net.parts,
      ]),
    ],
    repeats: net !== undefined ? [] : [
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
        spacing: rear / rows,
        first: 1,
      },
    ],
    connections: [
      ...sides.flatMap((
        { name, mouth, float, inner },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeWaterPoloGoal.Dimension>[] => [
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
            offset: { x: float, y: -buoy.sink, z: abeam },
          },
          child: { part: `float-${name}` },
        },
      ]),
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "crossbar", align: { y: "min", z: "max" } },
      },
      ...(net?.connections ?? []),
    ],
    sites: touching([
      { id: "mouth", at: { part: null }, width, height },
      ...(net?.sites ?? []),
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
