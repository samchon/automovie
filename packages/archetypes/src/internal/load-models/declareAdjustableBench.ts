import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { touching } from "../contact-surfaces/touching";
import { sitting } from "../contact-surfaces/sitting";
import { LOAD_COLORS } from "./LOAD_COLORS";

/**
 * A back pad and a seat pad, each turning on an axle of its own, over a base of
 * two feet and a spine.
 *
 * The axles run under the pads and end in two side arms beside them. A yoke on
 * the one post carries the arms. It lies below the circle that the inner corner
 * of either pad turns through. A telescoping support under each pad is laid
 * again between its two ends at every angle.
 */
export function declareAdjustableBench(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBench.Dimension>,
  params: AutoMovieArchetypeBench.IAdjustableParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const colors = { ...LOAD_COLORS.bench, ...params.colors };
  type Dimension = AutoMovieArchetypeBench.Dimension;
  type Id = AutoMovieArchetypeBench.Affordance;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Connection = IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;
  type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Id>, Dimension>;
  type Line = IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, Dimension>;
  type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Id>, Dimension>;
  const back = { dimension: "back" } as const;
  const seat = { dimension: "seat" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const pad = { dimension: "pad" } as const;
  const axle = { dimension: "axle" } as const;
  const tube = { dimension: "tube" } as const;
  const front = { dimension: "front" } as const;
  const rear = { dimension: "rear" } as const;
  const backInset = { dimension: "backInset" } as const;
  const seatInset = { dimension: "seatInset" } as const;
  const rollerHeight = { dimension: "rollerHeight" } as const;
  const rollerLength = { dimension: "rollerLength" } as const;
  const rollerDiameter = { dimension: "rollerDiameter" } as const;
  const halfGap = {
    operator: "*",
    left: 0.5,
    right: { dimension: "gap" },
  } as const;
  const halfTube = { operator: "*", left: 0.5, right: tube } as const;
  const thin = { operator: "*", left: 0.5, right: axle } as const;
  /** The height of both axles. */
  const level = {
    operator: "-",
    left: height,
    right: { dimension: "drop" },
  } as const;
  const behind = {
    operator: "*",
    left: -1,
    right: { operator: "+", left: halfGap, right: backInset },
  } as const;
  const ahead = { operator: "+", left: halfGap, right: seatInset } as const;
  /** The height of the risers between the yoke and the arms. */
  const swept = {
    operator: "max",
    left: { dimension: "backNose" },
    right: { dimension: "seatNose" },
  } as const;
  /** Between the two arms: the pad and half an axle's play on either side. */
  const between = { operator: "+", left: width, right: axle } as const;
  const outer = {
    operator: "+",
    left: between,
    right: { operator: "*", left: 2, right: tube },
  } as const;
  const rollerZ = {
    operator: "+",
    left: { operator: "+", left: halfGap, right: seat },
    right: { dimension: "rollerReach" },
  } as const;
  const sides = [
    { name: "left", side: 1, edge: "max" },
    { name: "right", side: -1, edge: "min" },
  ] as const;
  const feet = [
    { name: "foot-front", span: { dimension: "frontFoot" }, z: front },
    {
      name: "foot-rear",
      span: { dimension: "rearFoot" },
      z: { operator: "*", left: -1, right: rear },
    },
  ] as const;
  const axles = [
    { name: "axle-back", z: behind },
    { name: "axle-seat", z: ahead },
  ] as const;
  const held = params.rollerLength !== undefined;
  const tilts = params.tilt !== 0;
  const gives = params.squeeze === undefined ? {} : { yields: params.squeeze };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bench",
    name: "adjustable weight bench",
    draw,
    relations: [
      // The lowered head end stays over the base and the floor.
      { type: "apart", things: ["back-pad"], from: ["spine", ...feet.map(({ name }) => name)] },
      { type: "above", things: ["back-pad", ...(held ? ["roller"] : [])] },
    ],
    parts: [
      { id: "back-pad", color: colors.pads, shape: { type: "box", width, height: pad, depth: back }, ...gives },
      { id: "seat-pad", color: colors.pads, shape: { type: "box", width, height: pad, depth: seat }, ...gives },
      ...feet.map(({ name, span }): Part => ({
        id: name,
        color: colors.frame,
        shape: { type: "box", width: span, height: tube, depth: tube },
      })),
      {
        id: "spine",
        color: colors.frame,
        shape: {
          type: "box",
          width: tube,
          height: tube,
          depth: { operator: "-", left: { operator: "+", left: front, right: rear }, right: tube },
        },
      },
      {
        id: "post",
        color: colors.frame,
        shape: {
          type: "box",
          width: tube,
          height: { dimension: "post" },
          depth: tube,
        },
      },
      { id: "yoke", color: colors.frame, shape: { type: "box", width: outer, height: tube, depth: tube } },
      ...sides.flatMap(({ name }): Part[] => [
        { id: `riser-${name}`, color: colors.frame, shape: { type: "box", width: tube, height: swept, depth: tube } },
        {
          id: `arm-${name}`,
          color: colors.frame,
          shape: {
            type: "box",
            width: tube,
            height: tube,
            depth: { operator: "+", left: { operator: "-", left: ahead, right: behind }, right: tube },
          },
        },
      ]),
      ...axles.map(({ name, z }): Part => ({
        id: name,
        color: colors.metal,
        shape: {
          type: "strut",
          radius: thin,
          from: { part: null, offset: { x: { operator: "*", left: -0.5, right: between }, y: level, z } },
          to: { part: null, offset: { x: { operator: "*", left: 0.5, right: between }, y: level, z } },
        },
      })),
      ...(held
        ? [
            {
              id: "roller",
              color: colors.pads,
              shape: {
                type: "strut",
                radius: { operator: "*", left: 0.5, right: rollerDiameter },
                from: {
                  part: null,
                  offset: { x: { operator: "*", left: -0.5, right: rollerLength }, y: rollerHeight, z: rollerZ },
                },
                to: {
                  part: null,
                  offset: { x: { operator: "*", left: 0.5, right: rollerLength }, y: rollerHeight, z: rollerZ },
                },
              },
            } satisfies Part,
            {
              id: "roller-post",
              color: colors.frame,
              shape: {
                type: "strut",
                radius: thin,
                from: { part: "foot-front", align: { y: "max" } },
                to: { part: "roller" },
              },
            } satisfies Part,
          ]
        : []),
    ],
    // The roller's post ends in the roller's axis, and each prop on what it holds up.
    fits: [
      ...(held
        ? [
            { parts: ["roller-post", "roller"], depth: { operator: "*" as const, left: 0.5, right: rollerDiameter } },
            { parts: ["foot-front", "roller-post"], depth: thin },
          ]
        : []),
      { parts: ["back-support", "spine", "back-pad"], depth: thin },
      { parts: ["seat-support", "yoke", "seat-pad"], depth: thin },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height, z: { operator: "*", left: -1, right: halfGap } } },
        child: { part: "back-pad", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: height, z: halfGap } },
        child: { part: "seat-pad", align: { y: "max", z: "min" } },
      },
      ...feet.map(({ name, z }): Connection => ({
        parent: { part: null, offset: { z } },
        child: { part: name, align: { y: "min" } },
      })),
      {
        parent: { part: "foot-front", align: { y: "min", z: "min" } },
        child: { part: "spine", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: tube } },
        child: { part: "post", align: { y: "min" } },
      },
      {
        parent: { part: "post", align: { y: "max" } },
        child: { part: "yoke", align: { y: "min" } },
      },
      ...sides.flatMap(({ name, side, edge }): Connection[] => [
        {
          parent: { part: "yoke", align: { x: edge, y: "max" } },
          child: { part: `riser-${name}`, align: { x: edge, y: "min" } },
        },
        {
          parent: {
            part: null,
            offset: {
              x: { operator: "*", left: side * 0.5, right: { operator: "+", left: between, right: tube } },
              y: level,
              z: { operator: "+", left: ahead, right: halfTube },
            },
          },
          child: { part: `arm-${name}`, align: { z: "max" } },
        },
      ]),
    ],
    joints: [
      {
        // A positive turn raises the head end, a negative one lowers it.
        id: "backAngle",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: level, z: behind },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: { dimension: "incline" },
        reverse: { dimension: "decline" },
        carries: ["back-pad"],
        rides: null,
      },
      ...(tilts
        ? [
            {
              // A positive turn raises the front edge.
              id: "seatAngle",
              kind: "hinge",
              at: {
                part: null,
                offset: { y: level, z: ahead },
                facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
              },
              travel: { dimension: "tilt" },
              carries: ["seat-pad"],
              rides: null,
            } satisfies Joint,
          ]
        : []),
    ],
    lines: [
      {
        id: "back-support",
        color: colors.metal,
        radius: thin,
        from: { part: null, offset: { y: tube, z: { operator: "*", left: -1, right: { dimension: "propFoot" } } } },
        to: {
          part: "back-pad",
          align: { y: "min", z: "max" },
          offset: { z: { operator: "*", left: -1, right: { operator: "+", left: backInset, right: { dimension: "prop" } } } },
        },
      },
      {
        // Halfway between the seat's axle and its front edge.
        id: "seat-support",
        color: colors.metal,
        radius: thin,
        from: { part: "yoke", align: { z: "max" } },
        to: {
          part: "seat-pad",
          align: { y: "min", z: "max" },
          offset: { z: { operator: "*", left: -0.5, right: { operator: "-", left: seat, right: seatInset } } },
        },
      },
    ] satisfies Line[],
    sites: touching([
      { id: "top", at: { part: "back-pad", align: { y: "max" } }, width, depth: back },
      sitting({ id: "seat", at: { part: "seat-pad", align: { y: "max", z: "max" } }, width, depth: seat }),
      { id: "edge", at: { part: "back-pad", align: { x: "max", y: "max" } }, depth: back },
      ...([
        { id: "leftHeadGrip", side: 1 },
        { id: "rightHeadGrip", side: -1 },
      ] as const).map(({ id, side }): Site => ({
        id,
        symmetry: "none",
        at: {
          part: "back-pad",
          align: { z: "min" },
          offset: { x: { operator: "*", left: side * 0.25, right: width } },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: pad,
        length: { operator: "*", left: 0.5, right: width },
      })),
      ...(held
        ? [
            {
              id: "legRest",
              symmetry: "round",
              materialPart: "roller",
              at: {
                part: null,
                offset: { y: rollerHeight, z: rollerZ },
                facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
              },
              radius: { operator: "*", left: 0.5, right: rollerDiameter },
              length: rollerLength,
            } satisfies Site,
          ]
        : []),
    ]),
    physics: {
      mass: { dimension: "mass" },
      shares: [{ parts: ["back-pad", "seat-pad"], mass: { dimension: "padMass" } }],
      material: "composite",
      acoustic: "soft",
    },
  };
}
