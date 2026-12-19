import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { PRODUCT } from "../model-laws/PRODUCT";
import { QUOTIENT } from "../model-laws/QUOTIENT";
import { SUM } from "../model-laws/SUM";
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
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBow.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const { length, depth, brace, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBow.Dimension, number>
  >;
  const top: number = BOW_CROSSBOW.fore;
  const bow: number = AutoMovieCoreModelCompiler.derive(SUM, {
    a: BOW_CROSSBOW.rest,
    b: brace,
  });
  const middle: number = AutoMovieCoreModelCompiler.derive(HALF, { a: bow });
  const turn: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 360, powers: { turns: 1 } }] },
    { turns: BOW_CROSSBOW.turns },
  );
  const thickness: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: BOW_CROSSBOW.thickness,
  });
  const trigger: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: BOW_CROSSBOW.triggerDiameter,
  });
  const tip: number = AutoMovieCoreModelCompiler.derive(HALF, { a: length });
  const iron = { color: "#55595f", surface: "steel" } as const;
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
    id,
    name: "crossbow",
    dimensions,
    parts: [
      {
        id: "stock",
        ...stock,
        shape: {
          type: "box",
          width: depth,
          height: top,
          depth: AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
            a: BOW_CROSSBOW.stock,
            b: BOW_CROSSBOW.nut,
          }),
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
        (limb): IAutoMovieModelElement => ({
          id: limb.id,
          ...iron,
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
                x: AutoMovieCoreModelCompiler.derive(PRODUCT, {
                  a: limb.side,
                  b: tip,
                }),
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
        ...iron,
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
        id: "stirrup",
        ...iron,
        shape: {
          type: "box",
          width: BOW_CROSSBOW.stirrup,
          height: thickness,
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
        parent: { part: "foreStock", align: { y: "max", z: "max" } },
        child: { part: "stirrup", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "crank",
        kind: "crank",
        at: {
          part: "stock",
          align: { x: "max", y: "max", z: "max" },
          offset: { z: -BOW_CROSSBOW.axle },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        radius: BOW_CROSSBOW.handle,
        travel: turn,
        carries: [],
      },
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
        follows: {
          type: "ratio",
          id: "crank",
          ratio: AutoMovieCoreModelCompiler.derive(QUOTIENT, {
            a: BOW_CROSSBOW.travel,
            b: turn,
          }),
        },
      },
      ...limbs.map(
        (limb): IAutoMovieModelJoint<AutoMovieArchetypeBow.Affordance> => ({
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
        travel: BOW_CROSSBOW.release,
        carries: ["trigger"],
        rides: null,
      },
    ],
    lines: limbs.map(
      (limb): IAutoMovieModelLine => ({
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
        at: { part: "stirrup", align: { y: "max" } },
        width: BOW_CROSSBOW.stirrup,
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
