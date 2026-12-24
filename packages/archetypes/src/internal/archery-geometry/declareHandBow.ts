import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import type { AutoMovieArchetypeStageHandBowProp } from "../../models/weapons/AutoMovieArchetypeStageHandBowProp";
import { touching } from "../contact-surfaces/touching";

/**
 * A braced bow standing on its lower tip, its string toward `+Z`.
 *
 * A longbow's stave bends through the hand. A recurve and a horse bow keep a
 * rigid riser and hinge each working limb at the riser's end. Each limb is a
 * straight bar from its hinge to its nock, and turns with the drawn string so
 * that its half of the string keeps its length.
 *
 * @param build Its measures beside the drawn ones.
 * @param braced Whether its brace height is measured. A longbow's otherwise
 *   follows from its length.
 * @todo A limb is a straight bar on a hinge. The compiler has no rod that bends
 *   under a drawn string; one replaces the bar and its hinge.
 */
export function declareHandBow(
  kind: AutoMovieArchetypeStageHandBowProp.Kind,
  recipe: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  build: AutoMovieArchetypeBow.IHandBow,
  braced: boolean,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const nockHeight = { dimension: "nockHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const longbow = kind === "longbow";
  const brace = braced
    ? ({ dimension: "brace" } as const)
    : ({ operator: "*", left: build.brace, right: length } as const);
  const radius = { operator: "*", left: 0.5, right: depth } as const;
  const string = { operator: "+", left: radius, right: brace } as const;
  const hinge = longbow
    ? 0
    : { operator: "*", left: 0.5, right: { dimension: "riserLength" } } as const;
  const riser = {
    operator: "*",
    left: 0.5 * build.riser,
    right: depth,
  } as const;
  const draw = {
    operator: "-",
    left: build.drawLength,
    right: string,
  } as const;
  const tip = { operator: "*", left: 0.5, right: length } as const;
  const wood = longbow ? ({ surface: "wood" } as const) : {};
  const lowerHinge = { operator: "*", left: -1, right: hinge } as const;
  const limbs = [
    { id: "lowerLimb", line: "string-lower", side: -1, hinge: lowerHinge },
    { id: "upperLimb", line: "string-upper", side: 1, hinge },
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "bow",
    name: { longbow: "longbow", recurve: "recurve bow", horseBow: "horse bow" }[
      kind
    ],
    draw: recipe,
    stands: true,
    parts: [
      ...(longbow
        ? []
        : ([
            {
              id: "riser",
              color: build.riserColor,
              shape: {
                type: "strut",
                radius: riser,
                from: { part: "grip", offset: { y: lowerHinge } },
                to: { part: "grip", offset: { y: hinge } },
              },
            },
          ] as const)),
      ...limbs.map(
        (
          limb,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBow.Dimension> => ({
          id: limb.id,
          color: build.limbColor,
          ...wood,
          shape: {
            type: "strut",
            radius,
            from: { part: "grip", offset: { y: limb.hinge } },
            to: {
              part: "nockingPoint",
              offset: {
                y: { operator: "*", left: limb.side, right: tip },
              },
            },
          },
        }),
      ),
      {
        id: "grip",
        color: build.riserColor,
        ...wood,
        shape: { type: "sphere", radius },
      },
      {
        id: "nockingPoint",
        color: build.nockColor,
        shape: { type: "sphere", radius: build.string },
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
        (
          limb,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<AutoMovieArchetypeBow.Affordance>, AutoMovieArchetypeBow.Dimension> => ({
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
      (
        limb,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeBow.Dimension> => ({
        id: limb.line,
        color: build.stringColor,
        radius: build.string,
        from: { part: limb.id, align: { y: "max" } },
        to: { part: "nockingPoint", contact: "nock" },
      }),
    ),
    sites: touching([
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
          offset: { x: { operator: "*", left: -1, right: radius }, y: { operator: "*", left: -1, right: nockHeight } },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: depth,
        depth,
      },
    ]),
    physics: {
      mass,
      material: "composite",
      acoustic: "wood",
      ...(longbow ? { rests: "wood" } : {}),
    },
  };
}
