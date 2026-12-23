import type {
  IAutoMovieModelDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { BOW_CROSSBOW } from "../stage-prop-geometry/BOW_CROSSBOW";
import { BOW_STRING } from "../stage-prop-geometry/BOW_STRING";

/**
 * A crossbow lying on its stock, the butt at the origin and the fore-end toward
 * `+Z`, with a trigger below, a stirrup ahead and a cranequin's crank behind
 * the nut.
 *
 * The bow lies across the fore-stock with its rigid middle in the stock. Each
 * half is a straight bar from the stock's side to its tip. The string follows
 * the crank, and each half turns so that its half of the string keeps its
 * length.
 */
export function declareCrossbow(
  recipe: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  spanning: AutoMovieArchetypeBow.Spanning,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const brace = { dimension: "brace" } as const;
  const mass = { dimension: "mass" } as const;
  const triggerTravel = { dimension: "triggerTravel" } as const;
  const top = BOW_CROSSBOW.fore;
  const bow = { operator: "+", left: BOW_CROSSBOW.rest, right: brace } as const;
  const middle = { operator: "*", left: 0.5, right: bow } as const;
  const turn = 360 * BOW_CROSSBOW.turns;
  const thickness = BOW_CROSSBOW.thickness / 2;
  const trigger = BOW_CROSSBOW.triggerDiameter / 2;
  const iron = BOW_CROSSBOW.thickness;
  const foot = BOW_CROSSBOW.stirrupWidth / 2;
  const tip = { operator: "*", left: 0.5, right: length } as const;
  const steel = { color: "#55595f", surface: "steel" } as const;
  const stock = { color: "#7a5230", surface: "wood" } as const;
  // The nut stands where the butt-stock meets the fore-stock.
  const nut = { part: "stock", align: { y: "max", z: "max" } } as const;
  const limbs = [
    { id: "upperLimb", line: "string-upper", side: 1, face: "max" },
    { id: "lowerLimb", line: "string-lower", side: -1, face: "min" },
  ] as const;
  const held = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  const ahead = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location,
    id: id ?? "bow",
    name: "crossbow",
    draw: recipe,
    parts: [
      {
        id: "stock",
        ...stock,
        shape: {
          type: "box",
          width: depth,
          height: top,
          depth: BOW_CROSSBOW.stock - BOW_CROSSBOW.nut,
        },
      },
      {
        id: "foreStock",
        ...stock,
        shape: {
          type: "box",
          width: depth,
          height: top,
          depth: BOW_CROSSBOW.nut,
        },
      },
      ...limbs.map(
        (limb): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBow.Dimension> => ({
          id: limb.id,
          ...steel,
          shape: {
            type: "strut",
            radius: thickness,
            from: {
              part: "stock",
              align: { x: limb.face, y: "max", z: "max" },
              offset: { z: bow },
            },
            to: {
              part: "nockingPoint",
              offset: {
                x: { operator: "*", left: limb.side, right: tip },
              },
            },
          },
        }),
      ),
      {
        id: "nockingPoint",
        color: "#c9a227",
        shape: { type: "sphere", radius: BOW_STRING },
      },
      {
        id: "trigger",
        ...steel,
        shape: {
          type: "strut",
          radius: trigger,
          from: { part: "stock", align: { y: "min", z: "max" } },
          to: {
            part: "stock",
            align: { y: "min", z: "max" },
            offset: { z: -BOW_CROSSBOW.trigger },
          },
        },
      },
      {
        // A ring in the stock's plane, open for the foot from top to bottom.
        id: "stirrup",
        ...steel,
        shape: {
          type: "extrusion",
          outer: [
            { x: -foot - iron, y: -iron },
            { x: foot + iron, y: -iron },
            { x: foot + iron, y: BOW_CROSSBOW.stirrupReach + iron },
            { x: -foot - iron, y: BOW_CROSSBOW.stirrupReach + iron },
          ],
          holes: [
            [
              { x: -foot, y: 0 },
              { x: foot, y: 0 },
              { x: foot, y: BOW_CROSSBOW.stirrupReach },
              { x: -foot, y: BOW_CROSSBOW.stirrupReach },
            ],
          ],
          depth: BOW_CROSSBOW.stirrup,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "stock", align: { y: "min", z: "min" } },
      },
      {
        parent: nut,
        child: { part: "foreStock", align: { y: "max", z: "min" } },
      },
      {
        parent: { ...nut, offset: { z: BOW_CROSSBOW.rest } },
        child: { part: "nockingPoint" },
      },
      {
        parent: {
          part: "foreStock",
          align: { y: "max", z: "max" },
          turn: { x: 90 },
        },
        child: { part: "stirrup", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      ...(spanning === "cranequin"
        ? [
            {
              id: "crank" as const,
              kind: "crank" as const,
              at: {
                part: "stock",
                align: { x: "max" as const, y: "max" as const, z: "max" as const },
                offset: { z: -BOW_CROSSBOW.axle },
                facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
              },
              radius: BOW_CROSSBOW.handle,
              travel: turn,
              carries: [],
            },
          ]
        : []),
      {
        id: "string",
        kind: "slider",
        at: {
          part: "nockingPoint",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: BOW_CROSSBOW.travel,
        carries: ["nockingPoint"],
        rides: null,
        ...(spanning === "cranequin"
          ? { follows: { type: "stroke" as const, id: "crank" as const } }
          : {}),
      },
      ...limbs.map(
        (limb): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<AutoMovieArchetypeBow.Affordance>, AutoMovieArchetypeBow.Dimension> => ({
          id: limb.id,
          kind: "hinge",
          at: {
            part: "stock",
            align: { x: limb.face, y: "max", z: "max" },
            offset: { z: bow },
            facing: {
              out: { x: 0, y: limb.side, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          carries: [limb.id],
          follows: { type: "line", id: "string", line: limb.line },
        }),
      ),
      {
        id: "trigger",
        kind: "trigger",
        at: {
          part: "trigger",
          axes: "model",
          offset: { y: -trigger },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        travel: triggerTravel,
        carries: ["trigger"],
        rides: null,
      },
    ],
    lines: limbs.map(
      (limb): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeBow.Dimension> => ({
        id: limb.line,
        color: "#e8e1cf",
        radius: BOW_STRING,
        from: { part: limb.id, align: { y: "max" } },
        to: { part: "nockingPoint", contact: "nock" },
      }),
    ),
    sites: [
      {
        id: "nock",
        kind: "socket",
        at: { part: "nockingPoint", facing: ahead },
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "stock",
          align: { z: "max" },
          offset: { z: -BOW_CROSSBOW.trigger },
          facing: held,
        },
        grip: "power",
        aperture: depth,
      },
      {
        id: "foreEnd",
        kind: "handle",
        symmetry: "none",
        at: { part: "foreStock", facing: held },
        grip: "power",
        aperture: depth,
        length: BOW_CROSSBOW.nut,
      },
      {
        id: "rail",
        kind: "socket",
        at: { ...nut, offset: { z: bow }, facing: ahead },
      },
      {
        id: "rest",
        kind: "surface",
        at: { ...nut, offset: { z: middle } },
        width: depth,
        depth: bow,
      },
      {
        id: "butt",
        kind: "surface",
        at: {
          part: "stock",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: top,
        depth,
      },
      {
        id: "stirrup",
        kind: "stirrup",
        // The far bar's inner face, which the sole presses away from the stock.
        at: {
          part: "stirrup",
          align: { y: "max" },
          axes: "model",
          offset: { z: -iron },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: BOW_CROSSBOW.stirrupWidth,
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "wood",
      rests: "wood",
    },
  };
}
