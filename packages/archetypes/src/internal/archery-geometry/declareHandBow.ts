import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import type { AutoMovieArchetypeStageHandBowProp } from "../../models/weapons/AutoMovieArchetypeStageHandBowProp";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { PRODUCT } from "../model-laws/PRODUCT";
import { SUM } from "../model-laws/SUM";
import { BOW_BRACE } from "../stage-prop-geometry/BOW_BRACE";
import { BOW_DRAW_LENGTH } from "../stage-prop-geometry/BOW_DRAW_LENGTH";
import { BOW_RISER } from "../stage-prop-geometry/BOW_RISER";
import { BOW_STRING } from "../stage-prop-geometry/BOW_STRING";

/**
 * A braced bow standing on its lower tip, its string toward `+Z`.
 *
 * A longbow's stave bends through the hand. A recurve and a horse bow keep a
 * rigid riser and hinge each working limb at the riser's end. Each limb is a
 * straight bar from its hinge to its nock, and turns with the drawn string so
 * that its half of the string keeps its length.
 */
export function declareHandBow(
  kind: AutoMovieArchetypeStageHandBowProp.Kind,
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBow.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const { length, depth, nockHeight, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBow.Dimension, number>
  >;
  const brace: number =
    dimensions.values.brace ??
    AutoMovieCoreModelCompiler.derive(PRODUCT, { a: BOW_BRACE, b: length });
  const radius: number = AutoMovieCoreModelCompiler.derive(HALF, { a: depth });
  // The string stands the brace height beyond the stave's face.
  const string: number = AutoMovieCoreModelCompiler.derive(SUM, {
    a: radius,
    b: brace,
  });
  const longbow: boolean = kind === "longbow";
  const hinge: number = longbow
    ? 0
    : AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 0.5, powers: { riser: 1, length: 1 } }] },
        { riser: BOW_RISER, length },
      );
  const riser: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.55, powers: { depth: 1 } }] },
    { depth },
  );
  const draw: number = AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
    a: BOW_DRAW_LENGTH[kind],
    b: string,
  });
  const tip: number = AutoMovieCoreModelCompiler.derive(HALF, { a: length });
  const wood = longbow ? ({ surface: "wood" } as const) : {};
  const lowerHinge: number = -hinge;
  const limbs = [
    { id: "lowerLimb", line: "string-lower", side: -1, hinge: lowerHinge },
    { id: "upperLimb", line: "string-upper", side: 1, hinge },
  ] as const;
  return {
    id,
    name: { longbow: "longbow", recurve: "recurve bow", horseBow: "horse bow" }[
      kind
    ],
    dimensions,
    stands: true,
    parts: [
      ...(longbow
        ? []
        : ([
            {
              id: "riser",
              color: "#8a5a2b",
              shape: {
                type: "strut",
                radius: riser,
                from: { part: "grip", offset: { y: lowerHinge } },
                to: { part: "grip", offset: { y: hinge } },
              },
            },
          ] as const)),
      ...limbs.map(
        (limb): IAutoMovieModelElement => ({
          id: limb.id,
          color: "#a8743f",
          ...wood,
          shape: {
            type: "strut",
            radius,
            from: { part: "grip", offset: { y: limb.hinge } },
            to: {
              part: "nockingPoint",
              offset: {
                y: AutoMovieCoreModelCompiler.derive(PRODUCT, {
                  a: limb.side,
                  b: tip,
                }),
              },
            },
          },
        }),
      ),
      {
        id: "grip",
        color: "#8a5a2b",
        ...wood,
        shape: { type: "sphere", radius },
      },
      {
        id: "nockingPoint",
        color: "#c9a227",
        shape: { type: "sphere", radius: BOW_STRING },
      },
    ],
    connections: [
      {
        parent: { part: "grip", offset: { z: string } },
        child: { part: "nockingPoint" },
      },
    ],
    joints: [
      {
        id: "string",
        kind: "slider",
        at: {
          part: "nockingPoint",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: draw,
        carries: ["nockingPoint"],
        rides: null,
      },
      ...limbs.map(
        (limb): IAutoMovieModelJoint<AutoMovieArchetypeBow.Affordance> => ({
          id: limb.id,
          kind: "hinge",
          at: {
            part: "grip",
            offset: { y: limb.hinge },
            facing: {
              out: { x: limb.side, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          carries: [limb.id],
          follows: { type: "line", id: "string", line: limb.line },
        }),
      ),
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
        at: {
          part: "nockingPoint",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: depth,
      },
      {
        id: "rest",
        kind: "surface",
        at: {
          part: "grip",
          offset: { x: -radius, y: -nockHeight },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: depth,
        depth,
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "wood",
      ...(longbow ? { rests: "wood" } : {}),
    },
  };
}
