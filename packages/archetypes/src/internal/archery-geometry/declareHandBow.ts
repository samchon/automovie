import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IBowLimbPlace } from "./IBowLimbPlace";
import { bowLimbCurve } from "./bowLimbCurve";

/**
 * A braced bow standing on its lower tip, its string toward `+Z`.
 *
 * A stave without a riser bends through the hand. With a rigid riser each working
 * limb is hinged at the riser's end. Each limb turns with the drawn string so that
 * its half of the string keeps its length, and bends on so that its root stays
 * square to the string.
 *
 * @param build Its parts and its measures beside the drawn ones.
 * @param braced Whether its brace height is measured; it otherwise follows from
 *   its length by the build's share.
 */
export function declareHandBow(
  recipe: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  build: AutoMovieArchetypeBow.IHandBow,
  braced: boolean,
  colors: Readonly<Record<AutoMovieArchetypeBow.Colored, string>>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const nockHeight = { dimension: "nockHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const brace =
    braced || build.brace === null
      ? ({ dimension: "brace" } as const)
      : ({ operator: "*", left: build.brace, right: length } as const);
  const radius = { operator: "*", left: 0.5, right: depth } as const;
  const string = { operator: "+", left: radius, right: brace } as const;
  const hinge = build.riser === null
    ? 0
    : { operator: "*", left: 0.5, right: { dimension: "riserLength" } } as const;
  const drawLength = sum<AutoMovieArchetypeBow.Dimension>(
    build.drawLength,
    scaled(0, length),
  );
  const draw = {
    operator: "-",
    left: drawLength,
    right: string,
  } as const;
  const tip = { operator: "*", left: 0.5, right: length } as const;
  const look = build.surface === null ? {} : { surface: build.surface };
  const lowerHinge = { operator: "*", left: -1, right: hinge } as const;
  const limbs = [
    {
      id: "lowerLimb",
      bend: "lowerBend",
      line: "string-lower",
      side: -1,
      hinge: lowerHinge,
    },
    { id: "upperLimb", bend: "upperBend", line: "string-upper", side: 1, hinge },
  ] as const;
  const curve = bowLimbCurve<AutoMovieArchetypeBow.Dimension>(
    tip,
    string,
    drawLength,
    build.riser === null ? undefined : hinge,
  );
  const place = (
    side: number,
    { out, back }: IBowLimbPlace<AutoMovieArchetypeBow.Dimension>,
  ) => ({ x: 0, y: scaled(side, out), z: back });
  const bent = (
    side: number,
    places: readonly IBowLimbPlace<AutoMovieArchetypeBow.Dimension>[],
  ) =>
    ({
      type: "path",
      radius,
      round: true,
      points: places.map((at) => place(side, at)),
    }) as const;
  return {
    type: "model",
    location,
    id: id ?? "bow",
    name: build.name,
    draw: recipe,
    stands: true,
    parts: [
      ...(build.riser === null
        ? []
        : ([
            {
              id: "riser",
              color: colors.riser,
              shape: {
                type: "strut",
                radius: scaled(0.5 * build.riser, depth),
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
          color: colors.limbs,
          ...look,
          // From its hinge, in the model's axes.
          shape: bent(limb.side, curve.braced),
        }),
      ),
      {
        id: "grip",
        color: colors.riser,
        ...look,
        shape: { type: "sphere", radius },
      },
      {
        id: "nockingPoint",
        color: colors.nock,
        shape: { type: "sphere", radius: build.string },
      },
    ],
    fits: [
      {
        parts: [
          "grip",
          ...(build.riser === null ? [] : ["riser"]),
          "lowerLimb",
          "upperLimb",
        ],
        depth:
          build.riser === null
            ? radius
            : {
                operator: "max",
                left: radius,
                right: scaled(0.5 * build.riser, depth),
              },
      },
    ],
    connections: [
      {
        parent: { part: "grip", offset: { z: string } },
        child: { part: "nockingPoint" },
      },
      ...limbs.map((limb) => ({
        parent: { part: "grip", offset: { y: limb.hinge } },
        child: { part: limb.id },
      })),
    ],
    formings: limbs.map((limb) => ({
      id: limb.bend,
      part: limb.id,
      by: { of: "string" },
      rows: [{ at: 0 }, { at: draw, shape: bent(limb.side, curve.drawn) }],
    })),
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
        }),
      ),
    ],
    lines: limbs.map(
      (
        limb,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeBow.Dimension> => ({
        id: limb.line,
        color: colors.string,
        radius: build.string,
        from: { part: limb.id, offset: place(limb.side, curve.braced.at(-1)!) },
        to: { part: "nockingPoint", contact: "nock" },
      }),
    ),
    sites: touching([
      {
        id: "nock",
        at: {
          part: "nockingPoint",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: depth,
      },
      {
        id: "rest",
        at: {
          part: "grip",
          offset: { x: { operator: "*", left: -1, right: radius }, y: { operator: "*", left: -1, right: nockHeight } },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: depth,
        depth,
      },
    ]),
    rig: {
      couplings: limbs.map(({ id, line }) => ({
        type: "line",
        id: `${id}Tension`,
        leader: { of: "string" },
        follower: { of: id },
        line,
      })),
    },
    physics: {
      mass,
      material: "composite",
      acoustic: "wood",
      ...(build.surface === null ? {} : { rests: build.surface }),
    },
  };
}
