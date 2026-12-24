import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { touching } from "../contact-surfaces/touching";

/**
 * A round body with a level handle on two horns over its top.
 *
 * One hand takes the whole handle, two share it by halves, or each hand takes
 * the bare part of one horn, from the handle down to the body. With a `base` it
 * stands on a flat foot, a disc that reaches up to where the ball is as wide.
 */
export function declareKettlebell(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeKettlebell.Dimension>,
  params: AutoMovieArchetypeKettlebell.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKettlebell.Affordance,
  AutoMovieArchetypeKettlebell.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const window = { dimension: "window" } as const;
  const base = { dimension: "base" } as const;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeKettlebell.Dimension>;
  const slim = { operator: "*", left: 0.5, right: handleDiameter } as const;
  const under = { operator: "*", left: -0.5, right: handleDiameter } as const;
  // The handle tops out at the height, and its ends lie its radius beyond the
  // window.
  const end = (side: 1 | -1) =>
    ({
      part: null,
      offset: {
        x: { operator: "*", left: side * 0.5, right: window },
        y: height,
      },
      reach: { x: { operator: "*", left: side, right: slim }, y: under },
    }) as const;
  type Site = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<AutoMovieArchetypeKettlebell.Affordance>,
    AutoMovieArchetypeKettlebell.Dimension
  >;
  const hands = [
    { name: "left", grip: "gripLeft", horn: "hornLeft", edge: "max", side: 1 },
    {
      name: "right",
      grip: "gripRight",
      horn: "hornRight",
      edge: "min",
      side: -1,
    },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "kettlebell",
    name: "kettlebell",
    draw,
    parts: [
      {
        id: "body",
        color: "#ecbe23",
        shape: { type: "sphere", radius: { operator: "*", left: 0.5, right: diameter } },
      },
      ...(params.base === undefined ? [] : [{
        id: "foot",
        color: "#ecbe23",
        shape: {
          type: "strut" as const,
          radius: { operator: "*", left: 0.5, right: base } as const,
          from: { part: null },
          to: {
            part: "body",
            cast: {
              from: { part: null, offset: { x: { operator: "*", left: 0.5, right: base }, y: { operator: "*", left: 0.5, right: diameter } } },
              toward: { x: 0, y: -1, z: 0 },
              stop: "exit",
            },
            offset: { x: { operator: "*", left: -0.5, right: base } },
            axes: "model",
          },
        },
      } satisfies Part]),
      {
        id: "handle",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius: slim,
          from: end(-1),
          to: end(1),
        },
      },
      ...hands.map(
        (
          { name, edge, side },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeKettlebell.Dimension> => ({
          id: `horn-${name}`,
          color: "#b8bcc2",
          shape: {
            type: "strut",
            radius: slim,
            from: { part: "handle", align: { y: edge } },
            to: {
              part: "body",
              offset: { x: { operator: "*", left: side * 0.5, right: window } },
              reach: { x: { operator: "*", left: side, right: slim } },
            },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { y: height }, reach: { y: under } },
        grip: "power",
        aperture: handleDiameter,
        length: window,
      },
      ...hands.flatMap(({ name, grip, horn, side }): Site[] => {
        const beside = {
          operator: "+",
          left: { operator: "*", left: side * 0.5, right: window },
          right: { operator: "*", left: side, right: slim },
        } as const;
        return [
          {
            id: grip,
            kind: "handle",
            symmetry: "round",
            at: {
              part: null,
              offset: { x: { operator: "*", left: side * 0.25, right: window }, y: height },
              reach: { y: under },
            },
            grip: "power",
            aperture: handleDiameter,
            length: { operator: "*", left: 0.5, right: window },
          },
          {
            id: horn,
            kind: "handle",
            symmetry: "round",
            materialPart: `horn-${name}`,
            // From under the handle down to where the horn enters the body.
            at: {
              part: null,
              offset: { x: beside, y: { operator: "-", left: height, right: handleDiameter } },
              facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
            },
            to: {
              part: "body",
              cast: {
                from: { part: null, offset: { x: beside, y: height } },
                toward: { x: 0, y: -1, z: 0 },
              },
            },
            grip: "power",
            aperture: handleDiameter,
          },
        ];
      }),
    ]),
    relations: [
      { type: "apart", things: ["handle"], from: ["body"] },
      { type: "inside", things: hands.map(({ name }) => ({ part: `horn-${name}`, end: "y-max" } as const)), of: "body" },
    ],
    physics: { mass, material: "steel" },
  };
}
