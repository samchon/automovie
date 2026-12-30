import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * A frame on a floor base with a saddle, a handlebar and a crank that carries
 * two opposite pedals.
 *
 * A flywheel turns between two stays that take the place of the single tube from
 * the crank to the stem. A saddle or a handlebar that rises stands on a pin in a
 * hollow post.
 */
export function declareExerciseBike(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeExerciseBike.Dimension>,
  params: AutoMovieArchetypeExerciseBike.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseBike.Affordance,
  AutoMovieArchetypeExerciseBike.Dimension
> {
  const colors = { ...TRAINING_COLORS.exerciseBike, ...params.colors };
  type Dimension = AutoMovieArchetypeExerciseBike.Dimension;
  type Id = AutoMovieArchetypeExerciseBike.Affordance;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Id>, Dimension>;
  type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Id>, Dimension>;
  const saddleHeight = { dimension: "saddleHeight" } as const;
  const handlebarHeight = { dimension: "handlebarHeight" } as const;
  const handlebarWidth = { dimension: "handlebarWidth" } as const;
  const saddleWidth = { dimension: "saddleWidth" } as const;
  const crank = { dimension: "crank" } as const;
  const bracket = { dimension: "bracket" } as const;
  const reach = { dimension: "reach" } as const;
  const setback = { dimension: "setback" } as const;
  const stance = { dimension: "stance" } as const;
  const grip = { dimension: "grip" } as const;
  const hand = { dimension: "hand" } as const;
  const pedalWidth = { dimension: "pedalWidth" } as const;
  const pedalDepth = { dimension: "pedalDepth" } as const;
  const pedalThickness = { dimension: "pedalThickness" } as const;
  const saddleDepth = { dimension: "saddleDepth" } as const;
  const saddleThickness = { dimension: "saddleThickness" } as const;
  const baseHeight = { dimension: "baseHeight" } as const;
  const tube = { dimension: "tube" } as const;
  const crankRadius = { dimension: "crankRadius" } as const;
  const mass = { dimension: "mass" } as const;
  const { flywheel, saddleSlide, barSlide } = params;
  const ahead = quantity<Dimension>("flywheelAhead");
  const stay = quantity<Dimension>("stay");
  // The pin fills the bore of its post.
  const pin = quantity<Dimension>("pin");
  // The stays run past whichever stands farther ahead, the stem or the flywheel.
  const front = { operator: "max", left: reach, right: ahead } as const;
  const apart = sum(
    scaled(0.5, quantity<Dimension>("flywheelThickness")),
    scaled(2, stay),
  );
  const slides: Joint[] = [
    ...(saddleSlide?.rise === undefined ? [] : [{
      id: "saddleRise", kind: "slider",
      at: { part: "saddle", align: { y: "min" }, facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } } },
      travel: quantity<Dimension>("saddleRise"),
      carries: saddleSlide.shift === undefined ? ["saddlePin", "saddle"] : ["saddlePin"],
      rides: null,
    } satisfies Joint]),
    ...(saddleSlide?.shift === undefined ? [] : [{
      id: "saddleShift", kind: "slider",
      at: { part: "saddle", align: { y: "min" }, facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
      travel: quantity<Dimension>("saddleShift"), reverse: quantity<Dimension>("saddleShift"),
      carries: ["saddle"],
      rides: saddleSlide.rise === undefined ? null : "saddleRise",
    } satisfies Joint]),
    ...(barSlide?.rise === undefined ? [] : [{
      id: "barRise", kind: "slider",
      at: { part: null, offset: { y: handlebarHeight, z: reach }, facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } } },
      travel: quantity<Dimension>("barRise"),
      carries: barSlide.shift === undefined ? ["barPin", "handlebar"] : ["barPin"],
      rides: null,
    } satisfies Joint]),
    ...(barSlide?.shift === undefined ? [] : [{
      id: "barShift", kind: "slider",
      at: { part: null, offset: { y: handlebarHeight, z: reach }, facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
      travel: quantity<Dimension>("barShift"), reverse: quantity<Dimension>("barShift"),
      carries: ["handlebar", "barSlide"],
      rides: barSlide.rise === undefined ? null : "barRise",
    } satisfies Joint]),
  ];
  /** The hollow post and its pin, or one solid post where nothing rises. */
  const post = (
    names: readonly [post: string, pin: string], rises: boolean, z: typeof reach | typeof aft,
    top: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    end: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>,
  ): Part[] => {
    const foot = { part: "base", align: { y: "max" }, offset: { z } } as const;
    if (!rises)
      return [{ id: names[0], color: colors.frame, shape: { type: "strut", radius: tube, from: foot, to: end } }];
    const wall = { outer: tube, inner: pin };
    return [
      {
        id: names[0],
        color: colors.frame,
        shape: {
          type: "tube",
          stations: [
            { y: 0, ...wall },
            { y: { operator: "-", left: top, right: baseHeight }, ...wall },
          ],
        },
      },
      {
        id: names[1],
        color: colors.alloy,
        shape: { type: "strut", radius: pin, from: foot, to: end },
      },
    ];
  };
  const bars = { y: handlebarHeight, z: reach };
  const aft = { operator: "*", left: -1, right: setback } as const;
  const upright = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } };
  const sides = [
    { side: "left", pedal: "leftPedal", grip: "leftGrip", sign: 1, end: "max" },
    {
      side: "right",
      pedal: "rightPedal",
      grip: "rightGrip",
      sign: -1,
      end: "min",
    },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "exerciseBike",
    name: "exercise bike",
    draw,
    parts: [
      {
        id: "base",
        color: colors.base,
        shape: {
          type: "box",
          width: quantity<Dimension>("width"),
          height: baseHeight,
          depth: quantity<Dimension>("length"),
        },
      },
      ...post(
        ["seatPost", "saddlePin"], saddleSlide?.rise !== undefined, aft,
        { operator: "-", left: saddleHeight, right: saddleThickness },
        { part: "saddle", align: { y: "min" } },
      ),
      ...post(["stem", "barPin"], barSlide?.rise !== undefined, reach, handlebarHeight, { part: "handlebar" }),
      ...(barSlide?.shift === undefined ? [] : [{
        id: "barSlide", color: colors.alloy,
        shape: {
          type: "strut", radius: pin,
          from: { part: "handlebar", axes: "model", offset: { z: scaled(-1, quantity<Dimension>("barShift")) } },
          to: { part: "handlebar", axes: "model", offset: { z: quantity<Dimension>("barShift") } },
        },
      } satisfies Part]),
      ...(flywheel === undefined
        ? [{
            id: "downTube", color: colors.frame,
            shape: {
              type: "strut", radius: tube,
              from: { part: null, offset: { y: bracket } },
              to: { part: null, offset: { y: bracket, z: reach } },
            },
          } satisfies Part]
        : [
            {
              id: "flywheel", color: colors.flywheel, surface: "steel",
              shape: {
                type: "strut", radius: scaled(0.5, quantity<Dimension>("flywheelDiameter")),
                from: { part: null, offset: { x: scaled(-0.5, quantity<Dimension>("flywheelThickness")), y: bracket, z: ahead } },
                to: { part: null, offset: { x: scaled(0.5, quantity<Dimension>("flywheelThickness")), y: bracket, z: ahead } },
              },
            } satisfies Part,
            ...sides.map(({ side, sign }): Part => ({
              id: `stay-${side}`, color: colors.frame,
              shape: {
                type: "strut", radius: stay,
                from: { part: null, offset: { x: scaled(sign, apart), y: bracket } },
                to: { part: null, offset: { x: scaled(sign, apart), y: bracket, z: front } },
              },
            })),
            // Crossbars join the stays at the crank, at the flywheel and at the stem.
            ...([["bottomBracket", 0], ["flywheelAxle", ahead], ["stemBridge", reach]] as const).map((
              [name, z],
            ): Part => ({
              id: name, color: colors.frame,
              shape: {
                type: "strut", radius: stay,
                from: { part: null, offset: { x: scaled(-1, apart), y: bracket, z } },
                to: { part: null, offset: { x: apart, y: bracket, z } },
              },
            })),
          ]),
      {
        id: "saddle",
        color: colors.saddle,
        shape: {
          type: "box",
          width: saddleWidth,
          height: saddleThickness,
          depth: saddleDepth,
        },
      },
      {
        id: "handlebar",
        color: colors.handlebar,
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: grip },
          from: {
            part: null,
            offset: { x: { operator: "*", left: -0.5, right: handlebarWidth }, ...bars },
          },
          to: {
            part: null,
            offset: { x: { operator: "*", left: 0.5, right: handlebarWidth }, ...bars },
          },
        },
      },
      {
        id: "axle", color: colors.frame,
        shape: {
          type: "strut", radius: crankRadius,
          from: { part: null, offset: { x: { operator: "*", left: -0.5, right: stance }, y: bracket } },
          to: { part: null, offset: { x: { operator: "*", left: 0.5, right: stance }, y: bracket } },
        },
      },
      ...sides.flatMap(({ side, sign }): Part[] => [
        {
          id: `crank-${side}`,
          color: colors.alloy,
          shape: {
            type: "strut",
            radius: crankRadius,
            from: {
              part: null,
              offset: {
                x: { operator: "*", left: { operator: "*" as const, left: sign, right: 0.5 }, right: stance },
                y: bracket,
              },
            },
            to: {
              part: null,
              offset: {
                x: { operator: "*", left: { operator: "*" as const, left: sign, right: 0.5 }, right: stance },
                y: { operator: "+", left: bracket, right: { operator: "*", left: sign, right: crank } },
              },
            },
          },
        },
        {
          id: `pedal-${side}`,
          color: colors.pedals,
          shape: {
            type: "box",
            width: pedalWidth,
            height: pedalThickness,
            depth: pedalDepth,
          },
        },
      ]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...([["seatPost", saddleSlide, aft], ["stem", barSlide, reach]] as const).flatMap((
        [id, slide, z],
      ) =>
        slide?.rise === undefined
          ? []
          : [{ parent: { part: "base", align: { y: "max" } as const, offset: { z } }, child: { part: id, align: { y: "min" } as const } }]),
      {
        parent: {
          part: null,
          offset: { y: saddleHeight, z: aft },
        },
        child: { part: "saddle", align: { y: "max" } },
      },
      ...sides.map(({ side, sign }) => ({
        parent: { part: `crank-${side}`, axes: "model" as const, align: { y: "max" } as const, turn: {} },
        child: {
          part: `pedal-${side}`,
          align: { x: sign === 1 ? "min" : "max", y: "max" } as const,
        },
      })),
    ],
    fits: [
      {
        parts: [barSlide?.rise === undefined ? "stem" : "barPin", "handlebar"],
        depth: {
          operator: "max",
          left: barSlide?.rise === undefined ? tube : pin,
          right: { operator: "*", left: 0.5, right: grip },
        },
      },
      ...(barSlide?.shift === undefined
        ? []
        : [{
            parts: ["barSlide", "handlebar", barSlide.rise === undefined ? "stem" : "barPin"],
            depth: { operator: "max" as const, left: pin, right: { operator: "*" as const, left: 0.5, right: grip } },
          }]),
      ...(flywheel === undefined
        ? [
            { parts: ["downTube", "stem"], depth: tube },
            { parts: ["downTube", "axle"], depth: { operator: "max" as const, left: tube, right: crankRadius } },
          ]
        : [
            {
              parts: ["stay-left", "stay-right", "bottomBracket", "flywheelAxle", "stemBridge"],
              depth: stay,
            },
            {
              parts: ["flywheel", "flywheelAxle"],
              depth: {
                operator: "min" as const,
                left: sum(apart, scaled(0.5, quantity<Dimension>("flywheelThickness"))),
                right: sum(scaled(0.5, quantity<Dimension>("flywheelDiameter")), stay),
              },
            },
            {
              parts: ["stemBridge", "stem", ...(barSlide?.rise === undefined ? [] : ["barPin"])],
              depth: sum(tube, stay),
            },
            { parts: ["bottomBracket", "axle"], depth: sum(stay, crankRadius) },
          ]),
      { parts: ["axle", "crank-left", "crank-right"], depth: crankRadius },
      { parts: ["crank-left", "pedal-left"], depth: crankRadius },
      { parts: ["crank-right", "pedal-right"], depth: crankRadius },
    ],
    joints: touching([
      {
        id: "crank",
        kind: "hinge",
        label: "crank",
        endless: true,
        at: {
          part: null,
          offset: { x: { operator: "*", left: 0.5, right: stance }, y: bracket },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: crank,
        carries: ["axle", "crank-left", "crank-right"],
      },
      ...(flywheel === undefined ? [] : [{
        id: "flywheel", kind: "hinge", endless: true,
        at: {
          part: null, offset: { y: bracket, z: ahead },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: scaled(0.5, quantity<Dimension>("flywheelDiameter")),
        carries: ["flywheel"],
        rides: null,
      } satisfies Joint]),
      ...slides,
      ...sides.map(({ side }): Joint => ({
        id: `${side}Spindle`,
        kind: "hinge",
        endless: true,
        at: {
          part: `pedal-${side}`, align: { y: "max" }, axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        rides: "crank",
        carries: [`pedal-${side}`],
      })),
    ]),
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: saddleDepth,
        width: saddleWidth,
        // The rider's feet rest on the two pedals the crank carries.
      }),
      ...sides.map(
        ({ side, pedal }): Site => ({
          id: pedal,
          at: { part: `pedal-${side}`, align: { y: "max" } },
          width: pedalWidth,
          depth: pedalDepth,
        }),
      ),
      ...sides.map(
        ({
          grip: site,
          sign,
          end,
        }): Site => ({
          id: site,
          symmetry: "round",
          at: {
            part: "handlebar",
            axes: "model",
            align: { y: end },
            offset: { x: { operator: "*", left: { operator: "*" as const, left: sign, right: -0.5 }, right: hand } },
            facing: upright,
          },
          aperture: grip,
          length: hand,
        }),
      ),
    ]),
    rig: {
      couplings: [
        // A staging lets the wheel and the pedals run down together; the wheel does not
        // turn on under still pedals.
        ...(flywheel === undefined
          ? []
          : [geared<Dimension>("flywheel", "crank", quantity<Dimension>("flywheelRatio"))]),
        ...sides.map(({ side }) => geared<Dimension>(`${side}Spindle`, "crank", -1)),
      ],
    },
    relations: [
      { type: "on", things: ["seatPost", "stem"], of: "base" },
      // The saddle keeps the whole head of what carries it, wherever it is set.
      { type: "on", things: [{ part: saddleSlide?.rise === undefined ? "seatPost" : "saddlePin", end: "y-max" }], of: "saddle" },
      // The right pedal rests at the bottom of its circle, and both cranks clear the frame over the full turn.
      { type: "apart", things: ["pedal-left", "pedal-right", "saddle"], from: ["base"] },
      { type: "apart", things: ["crank-left", "crank-right"], from: ["base", "seatPost", "stem"] },
      ...(flywheel === undefined ? [] : [
        // The wheel may turn before the stem or beyond it.
        { type: "apart", things: ["flywheel"], from: ["base", "stem", "seatPost", "axle"] },
        { type: "above", things: ["flywheel"] },
        { type: "apart", things: ["crank-left", "crank-right"], from: ["stay-left", "stay-right"] },
      ] as const),
    ],
    physics: {
      mass,
      ...(flywheel === undefined
        ? {}
        : { shares: [{ parts: ["flywheel"], mass: quantity<Dimension>("flywheelMass") }] }),
      material: "composite", acoustic: "metal",
    },
  };
}
