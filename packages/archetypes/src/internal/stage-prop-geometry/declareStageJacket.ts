import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageJacket } from "../../props/equipment/AutoMovieArchetypeStageJacket";
import { STAGE_JACKET_WALL } from "./STAGE_JACKET_WALL";

/**
 * A jacket of flat panels: a back, two sides and two fronts that leave the
 * middle open, hung below two square sleeves. A zipper stands in the opening and
 * a round handle at each collar edge.
 */
export function declareStageJacket(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageJacket.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageJacket.Affordance,
  AutoMovieArchetypeStageJacket.Dimension
> {
  const { width, depth, length, sleeveWidth, sleeveLength, zipTravel } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStageJacket.Dimension, number>
    >;
  const wall: number = STAGE_JACKET_WALL;
  const cloth: string = "#437b89";
  const seam: string = "#30616e";
  const panel: number = length - sleeveLength;
  // The back hangs 11 cm farther out than the fronts.
  const front: number = depth / 2 + wall;
  const back: number = front + 0.11;
  const zip: number = -0.58 * length;
  const sides = [
    { side: "left", sign: 1, outer: "max", inner: "min" },
    { side: "right", sign: -1, outer: "min", inner: "max" },
  ] as const;
  const collars = [
    { id: "hold", stripe: "hold-stripe", sign: 1, z: front + 0.035 },
    {
      id: "backCollar",
      stripe: "back-collar-stripe",
      sign: -1,
      z: -(back + 0.035),
    },
  ] as const;

  return {
    id,
    name: "short-sleeve stage jacket",
    dimensions,
    parts: [
      {
        id: "back",
        color: cloth,
        shape: { type: "box", width, height: panel, depth: wall },
      },
      ...sides.flatMap(({ side }): IAutoMovieModelElement[] => [
        {
          id: `${side}-front`,
          color: cloth,
          shape: {
            type: "box",
            width: 0.42 * width,
            height: panel,
            depth: wall,
          },
        },
        {
          id: `${side}-side`,
          color: seam,
          shape: {
            type: "box",
            width: wall,
            height: panel,
            depth: front + back,
          },
        },
        ...["inner", "outer"].map(
          (edge): IAutoMovieModelElement => ({
            id: `${side}-sleeve-${edge}`,
            color: seam,
            shape: {
              type: "box",
              width: wall,
              height: sleeveLength,
              depth: sleeveWidth + 2 * wall,
            },
          }),
        ),
        ...["back", "front"].map(
          (edge): IAutoMovieModelElement => ({
            id: `${side}-sleeve-${edge}`,
            color: cloth,
            shape: {
              type: "box",
              width: sleeveWidth,
              height: sleeveLength,
              depth: wall,
            },
          }),
        ),
      ]),
      {
        id: "closurePath",
        color: "#b6c2b7",
        shape: {
          type: "box",
          width: 0.024,
          height: zipTravel + 0.02,
          depth: wall,
        },
      },
      {
        id: "zipPull",
        color: "#f2b644",
        shape: { type: "box", width: 0.027, height: 0.021, depth: 1.8 * wall },
      },
      ...collars.map(
        ({ stripe, z }): IAutoMovieModelElement => ({
          id: stripe,
          color: "#e4a344",
          shape: {
            type: "strut",
            radius: 0.018,
            from: { part: null, offset: { x: -0.035, y: -sleeveLength, z } },
            to: { part: null, offset: { x: 0.035, y: -sleeveLength, z } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: -sleeveLength, z: -back } },
        child: { part: "back", align: { y: "max" } },
      },
      ...sides.flatMap(
        ({ side, sign, outer, inner }): IAutoMovieModelConnection[] => [
          {
            parent: {
              part: null,
              offset: { x: (sign * width) / 2, y: -sleeveLength, z: front },
            },
            child: { part: `${side}-front`, align: { x: outer, y: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: (sign * width) / 2, y: -sleeveLength, z: front },
            },
            child: {
              part: `${side}-side`,
              align: { x: inner, y: "max", z: "max" },
            },
          },
          ...(
            [
              { wall: "inner", x: -1, z: 0, align: { x: "max" } },
              { wall: "outer", x: 1, z: 0, align: { x: "min" } },
              { wall: "back", x: 0, z: -1, align: { z: "max" } },
              { wall: "front", x: 0, z: 1, align: { z: "min" } },
            ] as const
          ).map(
            (sleeve): IAutoMovieModelConnection => ({
              parent: {
                part: null,
                offset: {
                  x: (sign * width + sleeve.x * sleeveWidth) / 2,
                  z: 3 * wall + (sleeve.z * sleeveWidth) / 2,
                },
              },
              child: {
                part: `${side}-sleeve-${sleeve.wall}`,
                align: { ...sleeve.align, y: "max" },
              },
            }),
          ),
        ],
      ),
      {
        parent: { part: null, offset: { y: zip - 0.01, z: front + wall } },
        child: { part: "closurePath", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: zip, z: front + 2 * wall } },
        child: { part: "zipPull" },
      },
    ],
    joints: [
      {
        id: "zip",
        kind: "slider",
        at: {
          part: "zipPull",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: zipTravel,
        carries: ["zipPull"],
        rides: null,
      },
    ],
    sites: [
      ...sides.flatMap(
        ({
          side,
          sign,
        }): IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>[] => [
          {
            id: `${side}SleeveOpening`,
            kind: "aperture",
            at: {
              part: `${side}-sleeve-front`,
              align: { y: "max", z: "min" },
              facing: { out: { x: 0, y: 0, z: -1 } },
            },
            width: sleeveWidth,
            height: sleeveWidth,
          },
          {
            id: `${side}SleeveExit`,
            kind: "socket",
            at: {
              part: null,
              offset: { x: (sign * width) / 2, y: -sleeveLength, z: 3 * wall },
            },
          },
        ],
      ),
      ...collars.map(
        ({
          id,
          stripe,
          sign,
        }): IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance> => ({
          id,
          kind: "handle",
          symmetry: "round",
          at: {
            part: stripe,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: sign } },
          },
          grip: "power",
          aperture: 0.036,
          length: 0.07,
        }),
      ),
      { id: "wear", kind: "socket", at: { part: null } },
    ],
    physics: { mass: 0.46, material: "composite", acoustic: "soft" },
  };
}
