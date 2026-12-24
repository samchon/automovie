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
import { touching } from "../contact-surfaces/touching";
import { caughtUntil } from "../rig-ties/caughtUntil";
import { pushedBy } from "../rig-ties/pushedBy";
import { BOW_STRING } from "../stage-prop-geometry/BOW_STRING";

/**
 * A crossbow lying on its stock, the butt at the origin and the fore-end toward
 * `+Z`, with a trigger below, a stirrup ahead and a cranequin behind the nut.
 *
 * The bow lies across the fore-stock with its rigid middle in the stock. Each
 * half is a straight bar from the stock's side to its tip. The crank draws the
 * string to the nut, which holds it until the trigger lets it go, and each half
 * turns so that its half of the string keeps its length.
 *
 * The cranequin lies on the stock with its axle upright, so its arm and grip
 * turn above the string and the bolt.
 *
 * The bow does not bend: each half is a straight bar that turns on its hinge.
 *
 * @param build The places along the stock and the spanning gear.
 */
export function declareCrossbow(
  recipe: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  spanning: AutoMovieArchetypeBow.Spanning,
  build: AutoMovieArchetypeBow.ICrossbow,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const brace = { dimension: "brace" } as const;
  const mass = { dimension: "mass" } as const;
  const triggerTravel = { dimension: "triggerTravel" } as const;
  const top = build.fore;
  const bow = { operator: "+", left: build.rest, right: brace } as const;
  const middle = { operator: "*", left: 0.5, right: bow } as const;
  const turn = 360 * build.turns;
  const thickness = build.thickness / 2;
  const trigger = build.triggerDiameter / 2;
  const iron = build.thickness;
  const foot = build.stirrupWidth / 2;
  const tip = { operator: "*", left: 0.5, right: length } as const;
  const steel = { color: build.steelColor, surface: "steel" } as const;
  const stock = { color: build.stockColor, surface: "wood" } as const;
  // The nut stands where the butt-stock meets the fore-stock.
  const nut = { part: "stock", align: { y: "max", z: "max" } } as const;
  const cranked: boolean = spanning === "cranequin";
  // The arm at rest, toward the butt, and the grip that stands on its end.
  const arm = {
    part: "gearCase",
    align: { y: "max" },
    offset: { y: thickness },
  } as const;
  const armEnd = {
    ...arm,
    offset: { y: thickness, z: -build.handle },
  } as const;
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
          depth: build.stock - build.nut,
        },
      },
      {
        id: "foreStock",
        ...stock,
        shape: {
          type: "box",
          width: depth,
          height: top,
          depth: build.nut,
        },
      },
      ...limbs.map(
        (
          limb,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBow.Dimension> => ({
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
        color: build.nockColor,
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
            offset: { z: -build.trigger },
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
            { x: foot + iron, y: build.stirrupReach + iron },
            { x: -foot - iron, y: build.stirrupReach + iron },
          ],
          holes: [
            [
              { x: -foot, y: 0 },
              { x: foot, y: 0 },
              { x: foot, y: build.stirrupReach },
              { x: -foot, y: build.stirrupReach },
            ],
          ],
          depth: build.stirrup,
        },
      },
      ...(cranked
        ? ([
            {
              id: "gearCase",
              ...steel,
              shape: {
                type: "cylinder",
                radius: build.caseRadius,
                height: build.caseHeight,
              },
            },
            {
              id: "crankArm",
              ...steel,
              shape: { type: "strut", radius: thickness, from: arm, to: armEnd },
            },
            {
              id: "crankGrip",
              ...stock,
              shape: {
                type: "strut",
                radius: build.crankGripRadius,
                from: armEnd,
                to: {
                  ...arm,
                  offset: { y: thickness + build.crankGrip, z: -build.handle },
                },
              },
            },
          ] as const)
        : []),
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
        parent: { ...nut, offset: { z: build.rest } },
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
      ...(cranked
        ? ([
            {
              parent: { ...nut, offset: { z: -build.axle } },
              child: { part: "gearCase", align: { y: "min" } },
            },
          ] as const)
        : []),
    ],
    joints: [
      ...(cranked
        ? ([
            {
              id: "crank",
              kind: "crank",
              at: {
                ...arm,
                // The middle of the grip, where the hand holds it.
                offset: { y: thickness + 0.5 * build.crankGrip },
                facing: {
                  out: { x: 0, y: 1, z: 0 },
                  along: { x: 0, y: 0, z: -1 },
                },
              },
              radius: build.handle,
              travel: turn,
              carries: ["crankArm", "crankGrip"],
            },
          ] as const)
        : []),
      {
        id: "string",
        kind: "slider",
        at: {
          part: "nockingPoint",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: build.travel,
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
      (
        limb,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeBow.Dimension> => ({
        id: limb.line,
        color: build.stringColor,
        radius: BOW_STRING,
        from: { part: limb.id, align: { y: "max" } },
        to: { part: "nockingPoint", contact: "nock" },
      }),
    ),
    sites: touching([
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
          offset: { z: -build.trigger },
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
        length: build.nut,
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
        width: build.stirrupWidth,
      },
    ]),
    rig: {
      couplings: [
        caughtUntil<AutoMovieArchetypeBow.Dimension>(
          "string",
          "trigger",
          scaled(build.release, triggerTravel),
          [build.travel],
        ),
        ...(cranked
          ? [
              pushedBy<AutoMovieArchetypeBow.Dimension>(
                "string",
                "crank",
                build.travel,
                turn,
              ),
            ]
          : []),
      ],
    },
    physics: {
      mass,
      material: "composite",
      acoustic: "wood",
      rests: "wood",
    },
  };
}
