import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { larger } from "../authored-measures/larger";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { caughtUntil } from "../rig-ties/caughtUntil";
import { pushedBy } from "../rig-ties/pushedBy";

type Dimension = AutoMovieArchetypeBow.Dimension;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A crossbow lying on its stock, the butt at the origin and the fore-end toward
 * `+Z`, with a trigger below, a stirrup ahead and a cranequin behind the nut.
 *
 * The bow lies across the fore-stock with its rigid middle in the stock. The
 * crank draws the string to the nut, which holds it until the trigger lets it go.
 * Each half of the bow turns so that its half of the string keeps its length, and
 * bends on so that it stays square to the stock where it enters it.
 *
 * The cranequin lies on the stock with its axle upright, so its arm and grip
 * turn above the string and the bolt.
 *
 * @param build The places along the stock and the spanning gear.
 */
export function declareCrossbow(
  recipe: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  spanning: AutoMovieArchetypeBow.Spanning,
  build: AutoMovieArchetypeBow.ICrossbow,
  colors: Readonly<Record<AutoMovieArchetypeBow.Colored, string>>,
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
  const turn = scaled<Dimension>(360, build.turns);
  const thickness = scaled<Dimension>(0.5, build.thickness);
  const trigger = scaled<Dimension>(0.5, build.triggerDiameter);
  const iron = build.thickness;
  const foot = scaled<Dimension>(0.5, build.stirrupWidth);
  const outer = sum<Dimension>(foot, iron);
  const front = sum<Dimension>(build.stirrupReach, iron);
  const tip = { operator: "*", left: 0.5, right: length } as const;
  const steel = { color: colors.steel, surface: "steel" } as const;
  const stock = { color: colors.stock, surface: "wood" } as const;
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
    offset: { y: thickness, z: scaled<never>(-1, build.handle) },
  } as const;
  const limbs = [
    {
      id: "upperLimb",
      bend: "upperBend",
      line: "string-upper",
      side: 1,
      face: "max",
    },
    {
      id: "lowerLimb",
      bend: "lowerBend",
      line: "string-lower",
      side: -1,
      face: "min",
    },
  ] as const;
  const hinge = scaled<Dimension>(0.5, depth);
  const reach = difference<Dimension>(tip, hinge);
  const end = (side: 1 | -1) => ({
    x: scaled<Dimension>(side, reach), y: 0, z: scaled<Dimension>(-1, brace),
  });
  const bent = (side: 1 | -1, travel: Measure) => ({
    type: "path",
    radius: thickness,
    round: true,
    points: [{ x: 0, y: 0, z: 0 }, end(side)],
    fixedEnds: {
      pull: { x: 0, y: 0, z: -1 },
      offset: hinge,
      travel,
      segments: 8,
    },
  }) as const;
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
          depth: difference<Dimension>(build.stock, build.nut),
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
          // From the stock's side, in the model's axes.
          shape: bent(limb.side, 0),
        }),
      ),
      {
        id: "nockingPoint",
        color: colors.nock,
        shape: { type: "sphere", radius: build.string },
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
            offset: { z: scaled<never>(-1, build.trigger) },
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
            { x: scaled<Dimension>(-1, outer), y: scaled<Dimension>(-1, iron) },
            { x: outer, y: scaled<Dimension>(-1, iron) },
            { x: outer, y: front },
            { x: scaled<Dimension>(-1, outer), y: front },
          ],
          holes: [
            [
              { x: scaled<Dimension>(-1, foot), y: 0 },
              { x: foot, y: 0 },
              { x: foot, y: build.stirrupReach },
              { x: scaled<Dimension>(-1, foot), y: build.stirrupReach },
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
                  offset: { y: sum<Dimension>(thickness, build.crankGrip), z: scaled<never>(-1, build.handle) },
                },
              },
            },
          ] as const)
        : []),
    ],
    fits: [
      { parts: ["foreStock", "upperLimb", "lowerLimb"], depth: thickness },
      { parts: ["foreStock", "nockingPoint"], depth: build.string },
      { parts: ["stock", "trigger"], depth: trigger },
      ...(cranked
        ? [
            {
              parts: ["crankArm", "crankGrip"],
              depth: larger(thickness, build.crankGripRadius),
            },
          ]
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
      ...limbs.map((limb) => ({
        parent: {
          part: "stock",
          align: { x: limb.face, y: "max", z: "max" } as const,
          offset: { z: bow },
        },
        child: { part: limb.id },
      })),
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
              parent: { ...nut, offset: { z: scaled<never>(-1, build.axle) } },
              child: { part: "gearCase", align: { y: "min" } },
            },
          ] as const)
        : []),
    ],
    formings: limbs.map((limb) => ({
      id: limb.bend,
      part: limb.id,
      by: { of: "string" },
      rows: [
        { at: 0 },
        { at: build.travel, shape: bent(limb.side, build.travel) },
      ],
    })),
    joints: [
      ...(cranked
        ? ([
            {
              id: "crank",
              kind: "hinge",
              label: "crank",
              endless: true,
              at: {
                ...arm,
                // The middle of the grip, where the hand holds it.
                offset: { y: sum<Dimension>(thickness, scaled<Dimension>(0.5, build.crankGrip)) },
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
        }),
      ),
      {
        id: "trigger",
        kind: "slider",
        axis: PRESSED,
        label: "trigger",
        at: {
          part: "trigger",
          axes: "model",
          offset: { y: scaled<Dimension>(-1, trigger) },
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
        color: colors.string,
        radius: build.string,
        from: { part: limb.id, offset: end(limb.side) },
        to: { part: "nockingPoint", contact: "nock" },
      }),
    ),
    sites: touching([
      {
        id: "nock",
        at: { part: "nockingPoint", facing: ahead },
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "stock",
          align: { z: "max" },
          offset: { z: scaled<never>(-1, build.trigger) },
          facing: held,
        },
        aperture: depth,
      },
      {
        id: "foreEnd",
        symmetry: "none",
        at: { part: "foreStock", facing: held },
        aperture: depth,
        length: build.nut,
      },
      {
        id: "rail",
        at: { ...nut, offset: { z: bow }, facing: ahead },
      },
      {
        id: "rest",
        at: { ...nut, offset: { z: middle } },
        width: depth,
        depth: bow,
      },
      {
        id: "butt",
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
        // The far bar's inner face, which the sole presses away from the stock.
        at: {
          part: "stirrup",
          align: { y: "max" },
          axes: "model",
          offset: { z: scaled<Dimension>(-1, iron) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: build.stirrupWidth,
      },
    ]),
    rig: {
      couplings: [
        ...limbs.map(({ id, line }) => ({
          type: "line" as const,
          id: `${id}Tension`,
          leader: { of: "string" },
          follower: { of: id },
          line,
        })),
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
