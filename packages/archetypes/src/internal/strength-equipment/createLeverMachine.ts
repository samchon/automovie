import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLeverMachine } from "../../models/gym/AutoMovieArchetypeLeverMachine";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { LEVER_MACHINE_UNITS } from "./LEVER_MACHINE_UNITS";
import { STACK_GUIDE } from "./STACK_GUIDE";
import { declareMachineSeat } from "./declareMachineSeat";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * Two arms on one axis beside a seat, which a limb swings against a weight stack
 * behind it.
 *
 * The arms hang from the axis and are turned about it from straight down.
 */
export function createLeverMachine(
  params: AutoMovieArchetypeLeverMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.leverMachine, ...params.colors };
  const q = quantity<Dimension>;
  const { seat, back, holds, pivot, lever, end, lap, stack } = params;
  const raises = lever.way === "raise";
  const whole = stack.selected === stack.mass;
  const form = declareMachineSeat({
    back: back !== undefined,
    holds: holds !== undefined,
  }, colors);
  const tube = q("tube");
  const half = scaled(0.5, tube);
  const middle = scaled(-0.5, q("seatDepth"));
  const rear = scaled(-1, q("behind"));
  const inner = scaled(0.5, q("armSpacing"));
  const outer = sum(inner, tube);
  const upright = sum(scaled(0.5, q("stackWidth")), tube);
  const beamed = difference(q("top"), half);
  const sides = [
    { name: "left", side: 1, grip: "leftGrip" },
    { name: "right", side: -1, grip: "rightGrip" },
  ] as const;
  const at = (x: Length, y: Length, z: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y, z },
  });
  const beam = (
    id: string, from: Node<IAutoMovieModelAnchor>, to: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.frame,
    shape: { type: "strut", section: { width: tube, depth: tube }, from, to },
  });
  const round = (
    id: string, color: string, radius: Length,
    from: Node<IAutoMovieModelAnchor>, to: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color,
    shape: { type: "strut", radius, from, to },
  });
  /** The end of an arm, `x` across the machine, before the lever is moved. */
  const tip = (x: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y: q("pivotHeight"), z: q("pivotAhead") },
    turn: { x: scaled(-1, q("armStart")) },
    reach: { y: scaled(-1, q("arm")) },
  });
  /** The same place facing the limb that moves the lever. */
  const pushed = (x: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y: q("pivotHeight"), z: q("pivotAhead") },
    turn: { x: difference(raises ? -90 : 90, q("armStart")) },
    reach: { z: scaled(raises ? -1 : 1, q("arm")) },
  });
  const plates = (id: string, tall: Length): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.stack,
    shape: {
      type: "box",
      width: q("stackWidth"),
      height: tall,
      depth: q("stackDepth"),
    },
  });
  const held = difference(inner, scaled(0.5, q("handleLength")));
  const lapY = sum(q("seatHeight"), q("lapRise"));
  const lapZ = scaled(-1, q("lapBehind"));
  const lapX = sum(scaled(0.5, q("seatWidth")), scaled(0.5, q("lapPost")));
  /** The lesser sizes, which follow the frame where the author states none. */
  const lesser = {
    axle: pivot.axle,
    rodSpacing: stack.rodSpacing,
    lapPost: lap?.post,
  };

  const moved: Node<IAutoMovieModelElement>[] = [
    ...sides.map(({ name, side }) => beam(
      `arm-${name}`, at(scaled(side, inner), q("pivotHeight"), q("pivotAhead")), tip(scaled(side, inner)),
    )),
    ...(end.type === "roller"
      ? [round("roller", colors.pads, scaled(0.5, q("roller")), tip(scaled(-1, inner)), tip(inner))]
      : sides.map(({ name, side }) => round(
          `handle-${name}`, colors.pads, scaled(0.5, q("handleDiameter")),
          tip(scaled(side, difference(inner, q("handleLength")))), tip(scaled(side, inner)),
        ))),
  ];
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { rodSpacing: 1, rod: 1, stackWidth: -1 }, maximum: 0, reason: "The guide rods run through the plates." },
    // A relation reads only some places of the way, between which a thin stack could pass the beam.
    { terms: { stackHeight: 1, rise: 1, tube: 2, top: -1 }, maximum: 0, reason: "The stack stays under its beam at the full swing." },
    { terms: { stackMass: 1, mass: -1 }, maximum: 0, reason: "The machine weighs more than its stack." },
  ];

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "leverMachine",
    name: "lever machine",
    draw: withReference<Dimension>({
      family: "leverMachine",
      units: LEVER_MACHINE_UNITS,
      seed,
      fixed: {
        tube: params.tube, mass: params.mass,
        seatHeight: seat.height, seatWidth: seat.width, seatDepth: seat.depth, seatThickness: seat.thickness,
        backLength: back?.length, backThickness: back?.thickness, lean: back?.lean,
        holdSpacing: holds?.spacing, holdHeight: holds?.height, holdLength: holds?.length, hold: holds?.diameter,
        pivotHeight: pivot.height, pivotAhead: pivot.ahead,
        arm: lever.arm, armSpacing: lever.spacing, armStart: lever.start, travel: lever.travel,
        roller: end.type === "roller" ? end.diameter : undefined,
        handleLength: end.type === "handles" ? end.length : undefined,
        handleDiameter: end.type === "handles" ? end.diameter : undefined,
        lapRise: lap?.rise, lapBehind: lap?.behind, lap: lap?.diameter,
        stackMass: stack.mass, selected: stack.selected, stackWidth: stack.width, stackDepth: stack.depth,
        stackHeight: stack.height, rise: stack.rise, behind: stack.behind, top: stack.top,
        rod: stack.rod, cable: stack.cable, ...lesser,
      },
      limits: {
        ...authoredLimits<Dimension>(LEVER_MACHINE_UNITS, {
          tube: "The frame is of square tube.",
          mass: "The machine is weighed.",
          seatHeight: "The seat is over the floor.",
          seatWidth: "The seat bears a body.",
          seatDepth: "The seat bears a body.",
          seatThickness: "The seat is padded.",
          pivotHeight: "The axis is over the floor.",
          arm: "The lever has an arm.",
          armSpacing: "The limbs pass between the arms.",
          stackMass: "The stack is weighed.",
          stackWidth: "A stack is a pile of plates.",
          stackDepth: "A stack is a pile of plates.",
          stackHeight: "A stack is a pile of plates.",
          rise: "The stack rises with the lever.",
          behind: "The stack stands behind the seat.",
          top: "The stack runs under a beam.",
          ...(back === undefined
            ? {}
            : { backLength: "The back bears a body.", backThickness: "The back is padded." }),
          ...(holds === undefined
            ? {}
            : {
                holdSpacing: "The hands hold beside the seat.",
                holdHeight: "The hands hold over the floor.",
                holdLength: "A hand closes on the handle.",
                hold: "A hand closes round the handle.",
              }),
          ...(end.type === "roller"
            ? { roller: "The roller is round." }
            : { handleLength: "A hand closes on the handle.", handleDiameter: "A hand closes round the handle." }),
          ...(lap === undefined
            ? {}
            : {
                lapRise: "The thighs pass under the roller.",
                lapBehind: "The roller lies over the thighs.",
                lap: "The roller is round.",
              }),
        }),
        ...authoredLimits<Dimension>(LEVER_MACHINE_UNITS, {
          axle: "The lever turns on a round axle.",
          rodSpacing: "The two guide rods stand apart.",
          lapPost: "The roller's post is a round bar.",
        }),
        pivotAhead: {
          required: true, minimum: null, maximum: null, unit: "m",
          source: "From the seat's front edge forward to the axis; negative behind the edge.",
        },
        armStart: {
          required: true, minimum: -180, maximum: 180, unit: "degrees",
          source: "Angle of the arms from straight down, positive forward.",
        },
        travel: {
          ...authoredLimit<Dimension>("degrees", "The lever swings."),
          maximum: 360,
        },
        selected: {
          ...authoredLimit<Dimension>("kg", "The pin stands in one of the stack's plates."),
          maximum: "stackMass",
        },
        ...(back === undefined
          ? {}
          : {
              lean: {
                required: true as const, minimum: 0, maximum: 90, open: "maximum" as const,
                unit: "degrees" as const, source: "Angle of the back from upright.",
              },
            }),
      },
      laws: {
        ...(back === undefined
          ? {}
          : { backRise: projected("backLength", "lean") }),
        front: { operator: "max", left: q("pivotAhead"), right: 0 },
        lifted: {
          operator: "*",
          left: q("stackHeight"),
          right: { operator: "/", left: q("selected"), right: q("stackMass") },
        },
        resting: difference(q("stackHeight"), q("lifted")),
        // Estimated: the axle runs inside a bearing as wide as the frame's tube.
        axle: scaled(0.6, tube),
        rodSpacing: scaled(0.5, q("stackWidth")),
        ...(lap === undefined ? {} : { lapPost: scaled(0.5, tube) }),
      },
      constraints,
    }, { rod: STACK_GUIDE.rod, cable: STACK_GUIDE.cable }),
    parts: [
      ...form.parts,
      ...sides.flatMap(({ name, side }) => [
        beam(`skid-${name}`, at(scaled(side, outer), half, q("front")), at(scaled(side, outer), half, rear)),
        beam(
          `pillar-${name}`,
          at(scaled(side, outer), half, q("pivotAhead")), at(scaled(side, outer), q("pivotHeight"), q("pivotAhead")),
        ),
        round(
          `axle-${name}`, colors.metal, scaled(0.5, q("axle")),
          at(scaled(side, difference(inner, half)), q("pivotHeight"), q("pivotAhead")),
          at(scaled(side, sum(outer, half)), q("pivotHeight"), q("pivotAhead")),
        ),
        beam(`upright-${name}`, at(scaled(side, upright), half, rear), at(scaled(side, upright), beamed, rear)),
        round(
          `rod-${name}`, colors.metal, scaled(0.5, q("rod")),
          at(scaled(side * 0.5, q("rodSpacing")), tube, rear),
          at(scaled(side * 0.5, q("rodSpacing")), difference(q("top"), tube), rear),
        ),
      ]),
      beam("cross-seat", at(scaled(-1, outer), half, middle), at(outer, half, middle)),
      beam("cross-rear", at(scaled(-1, outer), half, rear), at(outer, half, rear)),
      beam("top", at(scaled(-1, upright), beamed, rear), at(upright, beamed, rear)),
      ...(whole ? [] : [plates("stack-resting", q("resting"))]),
      plates("stack-lifted", q("lifted")),
      ...(lap === undefined
        ? []
        : [
            round("lap-roller", colors.pads, scaled(0.5, q("lap")), at(scaled(-1, lapX), lapY, lapZ), at(lapX, lapY, lapZ)),
            ...sides.map(({ name, side }) => round(
              `lap-post-${name}`, colors.frame, scaled(0.5, q("lapPost")),
              at(scaled(side, lapX), 0, lapZ), at(scaled(side, lapX), lapY, lapZ),
            )),
          ]),
      ...moved,
    ],
    fits: [
      ...form.fits,
      {
        // The beams are welded into each other's axes, and the axles go through the arms.
        // The cables run over the top beam to the stack and to one axle.
        parts: [
          "seat-post", ...(back === undefined ? [] : ["spine", "back-post"]), "cross-seat", "cross-rear", "top",
          ...sides.flatMap(({ name }) => [
            `skid-${name}`, `pillar-${name}`, `axle-${name}`, `arm-${name}`, `upright-${name}`,
          ]),
          "cable-stack", "cable-lever",
        ],
        depth: half,
      },
      {
        // What the user pushes ends in the arms.
        parts: [
          ...sides.map(({ name }) => `arm-${name}`),
          ...(end.type === "roller" ? ["roller"] : sides.map(({ name }) => `handle-${name}`)),
        ],
        depth: {
          operator: "max",
          left: half,
          right: scaled(0.5, q(end.type === "roller" ? "roller" : "handleDiameter")),
        },
      },
      {
        // The plates have no bores for the rods they slide on.
        parts: [...sides.map(({ name }) => `rod-${name}`), "stack-lifted", ...(whole ? [] : ["stack-resting"])],
        depth: scaled(0.5, q("stackDepth")),
      },
      ...(lap === undefined
        ? []
        : [{
            parts: ["lap-roller", ...sides.map(({ name }) => `lap-post-${name}`)],
            depth: scaled(0.5, q("lap")),
          }]),
    ],
    connections: [
      ...form.connections,
      ...(whole
        ? []
        : [{
            parent: { part: null, offset: { y: tube, z: rear } },
            child: { part: "stack-resting", align: { y: "min" as const } },
          }]),
      {
        parent: { part: null, offset: { y: whole ? tube : sum(tube, q("resting")), z: rear } },
        child: { part: "stack-lifted", align: { y: "min" } },
      },
    ],
    relations: [
      {
        type: "apart",
        things: ["arm-left", "arm-right"],
        from: [
          "seat",
          ...(back === undefined ? [] : ["back-pad"]),
          ...(lap === undefined ? [] : ["lap-roller", "lap-post-left", "lap-post-right"]),
        ],
      },
      { type: "apart", things: ["rod-left"], from: ["rod-right"] },
      ...(end.type === "handles"
        ? [{ type: "apart", things: ["handle-left"], from: ["handle-right"] } satisfies Node<IAutoMovieModelRelation<Affordance>>]
        : []),
    ],
    joints: [
      {
        id: "lever", kind: "hinge",
        at: {
          part: null, offset: { y: q("pivotHeight"), z: q("pivotAhead") },
          facing: { out: { x: raises ? -1 : 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: q("travel"),
        carries: moved.map(({ id }) => id),
        rides: null,
      },
      {
        id: "stack", kind: "slider",
        at: {
          part: "stack-lifted", align: { y: "max" }, axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: q("rise"),
        follows: { type: "stroke", id: "lever" },
        carries: ["stack-lifted"],
        rides: null,
      },
    ],
    // The cable is straight between its ends, and `stack` follows the lever by its
    // coupling. The stack does not pull the lever back.
    lines: [
      {
        id: "cable-stack", color: colors.metal, radius: scaled(0.5, q("cable")),
        from: { part: "stack-lifted", align: { y: "max" } }, to: at(0, beamed, rear),
      },
      {
        id: "cable-lever", color: colors.metal, radius: scaled(0.5, q("cable")),
        from: at(scaled(0.5, q("stackWidth")), beamed, rear), to: { part: "axle-left" },
      },
    ],
    sites: touching([
      form.seat,
      ...form.sites,
      ...(end.type === "roller"
        ? [{
            id: "roller", symmetry: "round", materialPart: "roller", at: pushed(0),
            radius: scaled(0.5, q("roller")), length: difference(q("armSpacing"), tube), rides: "lever",
          } satisfies Node<IAutoMovieModelSite<Affordance>>]
        : sides.map((
          { name, side, grip },
        ): Node<IAutoMovieModelSite<Affordance>> => ({
            id: grip, symmetry: "round", materialPart: `handle-${name}`, at: pushed(scaled(side, held)),
            aperture: q("handleDiameter"), length: q("handleLength"), rides: "lever",
          }))),
      ...(lap === undefined
        ? []
        : [{
            // The thighs press up against the roller's underside.
            id: "lapHold", symmetry: "round", materialPart: "lap-roller",
            at: {
              part: null, offset: { y: lapY, z: lapZ },
              facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
            },
            radius: scaled(0.5, q("lap")), length: q("seatWidth"),
          } satisfies Node<IAutoMovieModelSite<Affordance>>]),
    ]),
    physics: {
      mass: q("mass"),
      shares: [
        { parts: ["stack-lifted"], mass: q("selected") },
        ...(whole ? [] : [{ parts: ["stack-resting"], mass: difference(q("stackMass"), q("selected")) }]),
      ],
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Affordance = AutoMovieArchetypeLeverMachine.Affordance;
type Dimension = AutoMovieArchetypeLeverMachine.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
