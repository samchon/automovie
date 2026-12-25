import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { CABLE_MACHINE_UNITS } from "./CABLE_MACHINE_UNITS";
import type { ICableMachineForm } from "./ICableMachineForm";
import { STACK_GUIDE } from "./STACK_GUIDE";
import { declareCableColumn } from "./declareCableColumn";
import { declareCableSeat } from "./declareCableSeat";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/** Declare a cable machine of one column or two, with or without a seat. */
export function createCableMachine(
  params: AutoMovieArchetypeCableMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.cableMachine, ...params.colors };
  const { seat, spacing } = params;
  const { knees, plates } = seat ?? {};
  const q = quantity<Dimension>;
  const one = {
    carriage: "carriage",
    swing: "swing",
    aim: "aim",
    twist: "twist",
    draw: "draw",
    stack: "stack",
    grip: "grip",
  } as const;
  const left = {
    carriage: "leftCarriage",
    swing: "leftSwing",
    aim: "leftAim",
    twist: "leftTwist",
    draw: "leftDraw",
    stack: "leftStack",
    grip: "leftGrip",
  } as const;
  const right = {
    carriage: "rightCarriage",
    swing: "rightSwing",
    aim: "rightAim",
    twist: "rightTwist",
    draw: "rightDraw",
    stack: "rightStack",
    grip: "rightGrip",
  } as const;
  const columns: readonly ICableMachineForm[] = spacing === undefined
    ? [declareCableColumn(params, "", one, 0)]
    : [
        declareCableColumn(params, "-left", left, scaled(0.5, q("spacing"))),
        declareCableColumn(params, "-right", right, scaled(-0.5, q("spacing"))),
      ];
  const names = spacing === undefined ? [""] : ["-left", "-right"];
  const forms = seat === undefined
    ? columns
    : [...columns, declareCableSeat(seat, colors)];
  /** The lesser sizes, which follow the frame where the author states none. */
  const lesser = {
    rodSpacing: params.rodSpacing,
    pulleyArm: params.pulleyArm,
    carriageHeight: params.carriageHeight,
    carriageDepth: params.carriageDepth,
    padPost: knees?.post,
  };
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    // A relation reads only some places of the way, between which a thin stack could pass the beam.
    { terms: { stackHeight: 1, lift: 1, tube: 2, height: -1 }, maximum: 0, reason: "The stack stays under the top beam at the full draw." },
    { terms: { rodSpacing: 1, rod: 1, stackWidth: -1 }, maximum: 0, reason: "The guide rods run through the plates." },
    { terms: { stackMass: names.length, mass: -1 }, maximum: 0, reason: "The machine weighs more than its stacks." },
    ...(params.hands === undefined
      ? []
      : [{ terms: { hands: 1, hand: 1, handleLength: -1 }, maximum: 0, reason: "Both hands fit on the handle." }]),
  ];

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cableMachine",
    name: "cable machine",
    draw: withReference<Dimension>({
      family: "cableMachine",
      units: CABLE_MACHINE_UNITS,
      seed,
      fixed: {
        height: params.height, width: params.width, depth: params.depth, tube: params.tube,
        mass: params.mass, spacing, stackMass: params.stackMass, selected: params.selected,
        stackWidth: params.stackWidth, stackDepth: params.stackDepth, stackHeight: params.stackHeight,
        ratio: params.ratio, low: params.low, high: params.high, reach: params.reach,
        pulley: params.pulley, cable: params.cable, hang: params.hang, draw: params.draw,
        rod: params.rod, pulleyWidth: params.pulleyWidth, ...lesser,
        handleLength: params.handleLength, handleDiameter: params.handleDiameter,
        yoke: params.yoke, hands: params.hands, hand: params.hand,
        seatHeight: seat?.height, seatWidth: seat?.width, seatDepth: seat?.depth,
        seatThickness: seat?.thickness, seatAhead: seat?.ahead,
        padRise: knees?.rise, padAhead: knees?.ahead, padDiameter: knees?.diameter,
        plateAhead: plates?.ahead, plateRise: plates?.rise, plateWidth: plates?.width,
        plateLength: plates?.length, plateThickness: plates?.thickness,
        plateGap: plates?.gap, plateTilt: plates?.tilt,
      },
      limits: {
        ...authoredLimits<Dimension>(CABLE_MACHINE_UNITS, {
          height: "The column stands.",
          width: "The feet stand across the column.",
          depth: "The feet stand behind the column.",
          tube: "The frame is of square tube.",
          mass: "The machine is weighed.",
          stackMass: "A stack is weighed.",
          stackWidth: "A stack is a pile of plates.",
          stackDepth: "A stack is a pile of plates.",
          stackHeight: "A stack is a pile of plates.",
          ratio: "The handle runs a way for each way of the stack.",
          low: "The pulley's axle is over the floor.",
          reach: "The pulley is ahead of the column.",
          pulley: "The cable runs over a wheel.",
          cable: "The cable is round.",
          hang: "The handle hangs under the pulley.",
          draw: "The cable is drawn out.",
          handleLength: "A hand closes on the handle.",
          handleDiameter: "A hand closes round the handle.",
          ...(params.yoke === undefined ? {} : { yoke: "The straps meet before the handle." }),
          ...(params.hands === undefined
            ? {}
            : { hands: "Two hands hold apart.", hand: "A hand has a breadth." }),
          ...(spacing === undefined ? {} : { spacing: "Two columns stand apart." }),
          ...(seat === undefined
            ? {}
            : {
                seatHeight: "The seat is over the floor.",
                seatWidth: "The seat bears a body.",
                seatDepth: "The seat bears a body.",
                seatThickness: "The seat is padded.",
                seatAhead: "The seat is ahead of the column.",
              }),
          ...(knees === undefined
            ? {}
            : {
                padRise: "The thighs pass under the roller.",
                padAhead: "The roller lies over the thighs.",
                padDiameter: "The roller is round.",
              }),
          ...(plates === undefined
            ? {}
            : {
                plateAhead: "The plates are ahead of the column.",
                plateRise: "The plates are over the floor.",
                plateWidth: "A plate bears a sole.",
                plateLength: "A plate bears a sole.",
                plateThickness: "A plate is of metal.",
                plateGap: "The cable passes between the plates.",
              }),
        }),
        ...authoredLimits<Dimension>(CABLE_MACHINE_UNITS, {
          rodSpacing: "The two guide rods stand apart.",
          pulleyArm: "The pulley's arm is a round bar.",
          carriageHeight: "The carriage has a height.",
          carriageDepth: "The carriage has a depth.",
          ...(knees === undefined ? {} : { padPost: "The roller's post is a round bar." }),
        }),
        selected: {
          ...authoredLimit<Dimension>("kg", "The pin stands in one of the stack's plates."),
          maximum: "stackMass",
        },
        high: {
          ...authoredLimit<Dimension>("m", "The carriage slides up from its lowest place."),
          minimum: "low", open: undefined,
        },
        ...(plates === undefined
          ? {}
          : {
              plateTilt: {
                required: true as const, minimum: 0, maximum: 90, open: "maximum" as const,
                unit: "degrees" as const, source: "Angle of a plate from upright.",
              },
            }),
      },
      laws: {
        shift: difference(q("high"), q("low")),
        lift: { operator: "/", left: q("draw"), right: q("ratio") },
        lifted: {
          operator: "*",
          left: q("stackHeight"),
          right: { operator: "/", left: q("selected"), right: q("stackMass") },
        },
        resting: difference(q("stackHeight"), q("lifted")),
        ...{
          rodSpacing: scaled(0.5, q("stackWidth")),
          pulleyArm: scaled(1, q("rod")),
          carriageHeight: scaled(2, q("tube")),
          carriageDepth: scaled(0.5, q("tube")),
          ...(knees === undefined ? {} : { padPost: scaled(0.5, q("tube")) }),
        },
      },
      constraints,
    }, { rod: STACK_GUIDE.rod, pulleyWidth: STACK_GUIDE.pulleyWidth }),
    parts: [
      ...forms.flatMap(({ parts }) => parts),
      ...(spacing === undefined
        ? []
        : [{
            id: "crossbeam", color: colors.frame,
            shape: {
              type: "box" as const, width: difference(q("spacing"), q("tube")),
              height: q("tube"), depth: q("tube"),
            },
          }]),
    ],
    connections: [
      ...forms.flatMap(({ connections }) => connections),
      ...(spacing === undefined
        ? []
        : [{
            parent: { part: null, offset: { y: q("height") } },
            child: { part: "crossbeam", align: { y: "max" as const } },
          }]),
    ],
    fits: forms.flatMap(({ fits }) => fits),
    joints: forms.flatMap(({ joints }) => joints),
    rig: { couplings: forms.flatMap(({ couplings }) => couplings) },
    lines: forms.flatMap(({ lines }) => lines),
    relations: [
      ...names.flatMap((name): Node<IAutoMovieModelRelation<Affordance>>[] => [
        { type: "apart", things: [`stack-lifted${name}`], from: [`post-front${name}`, `post-rear${name}`] },
        { type: "on", things: [`carriage${name}`], of: `post-front${name}` },
        { type: "apart", things: [`pulley${name}`], from: [`carriage${name}`] },
        { type: "apart", things: [`rod-left${name}`], from: [`rod-right${name}`] },
        // A drawn handle goes wherever the hand takes it.
        { type: "above", things: [`handle${name}`], poses: [[]] },
      ]),
      ...(spacing === undefined
        ? []
        : [{ type: "apart", things: ["foot-front-left"], from: ["foot-front-right"] } satisfies Node<IAutoMovieModelRelation<Affordance>>]),
    ],
    sites: touching(forms.flatMap(({ sites }) => sites)),
    physics: {
      mass: q("mass"),
      shares: names.flatMap((name) => [
        { parts: [`stack-lifted${name}`], mass: q("selected") },
        ...(params.selected === params.stackMass
          ? []
          : [{ parts: [`stack-resting${name}`], mass: difference(q("stackMass"), q("selected")) }]),
      ]),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Affordance = AutoMovieArchetypeCableMachine.Affordance;

type Dimension = AutoMovieArchetypeCableMachine.Dimension;
type Node<Value> = ICableMachineForm.Node<Value>;
