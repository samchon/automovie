import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMotorcycle } from "../../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { figureOptions } from "../../authored-measures/figureOptions";
import { ellipsePoints } from "../../object-parts/ellipsePoints";
import { MOTORCYCLE_FEET } from "../../vehicle-structures/MOTORCYCLE_FEET";
import { MOTORCYCLE_MODELS } from "../../vehicle-structures/MOTORCYCLE_MODELS";
import { MOTORCYCLE_REFERENCE } from "../../vehicle-structures/MOTORCYCLE_REFERENCE";
import { MOTORCYCLE_UNITS } from "../../vehicle-structures/MOTORCYCLE_UNITS";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { passedOn } from "../mechanism/passedOn";
import { rollingWheel } from "../mechanism/rollingWheel";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { spokeCount } from "../mechanism/spokeCount";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { motorcycleLamps } from "./motorcycleLamps";

/**
 * The published mass by estimated weights. The body stands for the engine, the tank and the frame
 * under their covers, and a tyre is hollow. All else together has the weight 1.
 */
const BODY = heft(6);
const FRONT_TYRE = heft(0.2);
const REAR_TYRE = heft(0.25);

/** Both sides of the machine, `+X` its left. */
const SIDES = [["left", 1], ["right", -1]] as const;

/**
 * Declare a motorcycle or a scooter on its wheels with its front toward `+Z` and the middle of its
 * wheelbase over the origin.
 */
export function declareMotorcyclePart(params: AutoMovieArchetypeMotorcycle.IPartParams): IAutoMoviePartAssembly {
  const { kind, model, feet = MOTORCYCLE_FEET[kind], build, spokes = 10, drawings, ...stated } = params;
  const form: AutoMovieArchetypeMotorcycle.IBuild = { ...AutoMovieArchetypeMotorcycle.BUILD, ...build };
  const board: boolean = feet === "board";
  const { lean: _lean, ...frame } = MOTORCYCLE_REFERENCE.both;
  const { pegRadius, ...contacts } = AutoMovieArchetypeMotorcycle.REFERENCE.motorcycle;
  return declareDrawnPart<AutoMovieArchetypeMotorcycle.Dimension>(
    {
      family: "motorcycle",
      units: MOTORCYCLE_UNITS,
      choices: {
        model: {
          value: model ?? (kind === "scooter" ? "pcx125" : "cb500Hornet"),
          options: figureOptions<AutoMovieArchetypeMotorcycle.Dimension>(MOTORCYCLE_MODELS[kind]),
        },
        feet: { value: feet, options: { pegs: {}, board: {} } },
      },
    },
    sized<AutoMovieArchetypeMotorcycle.Dimension>({
      ...frame,
      ...MOTORCYCLE_REFERENCE[feet],
      ...contacts,
      ...(board ? {} : { pegRadius }),
      footrestHeight: AutoMovieArchetypeMotorcycle.REFERENCE[kind].footrestHeight,
    }, stated),
    (size) => machine(size, board, form, spokes, drawings),
  );
}

function machine(
  size: Readonly<Record<AutoMovieArchetypeMotorcycle.Dimension, PartMeasure>>,
  board: boolean,
  form: AutoMovieArchetypeMotorcycle.IBuild,
  spokes: number,
  drawings: AutoMovieArchetypeMotorcycle.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { trail, rake, seatHeight, seatWidth, seatDepth, seatThickness, tyreGap } = size;
  const { bodyWidth, footrestHeight, gripLength, stemShown } = size;
  const frontRadius: PartMeasure = times(0.5, size.frontWheelDiameter);
  const rearRadius: PartMeasure = times(0.5, size.wheelDiameter);
  const stay: PartMeasure = times(0.5, size.forkTube);
  const tube: PartMeasure = times(0.5, size.frameTube);
  const spindle: PartMeasure = times(0.5, size.axleDiameter);
  const grip: PartMeasure = times(0.5, size.gripDiameter);
  const seated: PartMeasure = times(-1, size.seatBack);
  const front: PartMeasure = times(0.5, size.wheelbase);
  const rear: PartMeasure = times(-0.5, size.wheelbase);
  const aside = (at: PartPoint, x: PartMeasure): PartPoint => [plus(at[0], x), at[1], at[2]];

  // The steering axis leans back from the ground, the trail ahead of the front tyre's contact.
  const fit = ellipsePoints("motorcycleFork");
  const axis = ellipsePoints("motorcycleSteering");
  const upAlong = (id: string, from: PartPoint, distance: PartMeasure): PartPoint => {
    const { x, y } = axis.at(id, distance, distance, rake);
    return [from[0], plus(from[1], x), minus(from[2], y)];
  };
  const ground: PartPoint = [0, 0, plus(front, trail)];
  const steerer = (id: string, distance: PartMeasure): PartPoint => upAlong(id, ground, distance);
  const bars: PartPoint = [0, plus(seatHeight, size.forkRise), minus(front, size.forkBack)];
  // Project the upright and rearward distances onto the steering axis.
  const bar = fit.at("bar", bars[1], plus(size.forkBack, trail), rake);
  const axle = fit.at("axle", frontRadius, trail, rake);
  const top = plus(bar.x, bar.y);
  const low = plus(axle.x, axle.y);

  const frontAxle: PartPoint = [0, frontRadius, front];
  const rearAxle: PartPoint = [0, rearRadius, rear];
  // The body ends the gap off either tyre, and a floorboard before a shield.
  const rearEnd: PartMeasure = plus(rear, rearRadius, tyreGap);
  const frontEnd: PartMeasure = minus(front, frontRadius, tyreGap);
  const bodyFront: PartMeasure = board ? plus(seated, size.pedestal) : frontEnd;
  const bodyTop: PartMeasure = minus(seatHeight, seatThickness);
  const shieldBack: PartMeasure = minus(frontEnd, size.shieldThickness);
  const boardUnder: PartMeasure = minus(footrestHeight, size.boardThickness);
  // The legs of a fork end over the tyre where a shield stands behind it.
  const leg: PartMeasure = board ? plus(frontRadius, tyreGap, stay) : minus(top, low);
  const crown: PartPoint = upAlong("crown", frontAxle, leg);
  // The head tube begins where the axis comes free of the shield.
  const throat: PartMeasure = board
    ? { dimension: "shieldLength" }
    : minus(top, stemShown, size.headTube);
  const collar: PartMeasure = minus(top, stemShown);
  const headFoot = steerer("foot", throat);
  const head = steerer("top", top);
  const riser = steerer("riser", minus(top, times(0.5, stemShown)));
  const headMiddle: PartPoint = steerer("middle", times(0.5, plus(throat, collar)));
  const shieldStation: PartMeasure = minus(frontEnd, times(0.5, size.shieldThickness));

  const rod = (
    material: IPartSolid["material"],
    radius: PartMeasure,
    from: PartPoint,
    to: PartPoint,
  ): IPartSolid => barSolid(material, [radius, 0], from, to, BY_VOLUME);
  /** A bar across the machine, as far to either side. */
  const crossing = (
    material: IPartSolid["material"],
    radius: PartMeasure,
    at: PartPoint,
    half: PartMeasure,
  ): IPartSolid =>
    tubeSolid(material, [radius, 0], times(2, half), aside(at, times(-1, half)), {
      turn: facing("+x"),
      ...BY_VOLUME,
    });
  /** How far the middle of a leg stands beside that of its tyre. */
  const beside = (width: PartMeasure): PartMeasure => plus(times(0.5, width), tyreGap, stay);
  const frontLeg: PartMeasure = beside(size.frontTyreWidth);
  const rearLeg: PartMeasure = beside(size.tyreWidth);
  const wheel = (
    centre: PartPoint,
    radius: PartMeasure,
    width: PartMeasure,
    rim: PartMeasure,
    tyre: ReturnType<typeof heft<number>>,
  ) => ({
    centre,
    radius,
    build: {
      width,
      tyre: minus(radius, times(0.5, rim)),
      rim: size.rimDepth,
      hub: times(0.5, size.hubDiameter),
      hubLength: width,
      axle: spindle,
      spoke: times(0.5, size.spokeDiameter),
      spokes,
    },
    materials: { tyre: "rubber", rim: "aluminium", spoke: "aluminium" } as const,
    weights: { tyre: tyre.weight, rim: BY_VOLUME.weight, spoke: BY_VOLUME.weight },
  });

  const lamps = motorcycleLamps(
    form.lamps,
    board
      ? [0, minus(headFoot[1], form.lamps.underShield), frontEnd]
      : [0, minus(bars[1], form.lamps.underBar), plus(bars[2], grip)],
    [0, minus(seatHeight, times(0.5, seatThickness)), minus(seated, times(0.5, seatDepth))],
    board ? "body" : "steering",
  );
  const upward = facing("+y");
  const solids: Record<string, IPartSolid> = {
    body: blockSolid(
      "steel",
      [times(-0.5, bodyWidth), size.groundClearance, rearEnd],
      [times(0.5, bodyWidth), bodyTop, bodyFront],
      BODY,
    ),
    seat: boxSolid(
      "foamRubber",
      [seatWidth, seatThickness, seatDepth],
      [0, minus(seatHeight, times(0.5, seatThickness)), seated],
      BY_VOLUME,
    ),
    rearAxle: crossing("aluminium", spindle, rearAxle, plus(rearLeg, stay)),
    headTube: rod("steel", tube, headFoot, steerer("collar", collar)),
    // Out of the body under the seat, or out of the shield.
    neck: board
      ? rod("steel", tube, [0, headFoot[1], shieldStation], headMiddle)
      : rod("steel", tube, [0, minus(bodyTop, tube), minus(bodyFront, tube)], headFoot),
    ...lamps.rear,
  };
  const sites: Record<string, IPartContact> = {
    seat: seatContact([seatWidth, seatDepth], [0, seatHeight, plus(seated, times(0.5, seatDepth))]),
  };
  const steered: Record<string, IPartSolid> = {
    frontAxle: crossing("aluminium", spindle, frontAxle, plus(frontLeg, stay)),
    yoke: crossing("steel", stay, crown, frontLeg),
    yokeStem: rod(
      "steel",
      spindle,
      crown,
      board ? steerer("shoulder", plus(low, leg, stay)) : riser,
    ),
    stem: rod("steel", spindle, headMiddle, head),
    riser: rod("steel", spindle, riser, bars),
    handlebar: crossing("steel", grip, bars, times(0.5, size.width)),
  };
  const grips: Record<string, IPartContact> = {};
  for (const [side, sign] of SIDES) {
    solids[`${side}Swingarm`] = rod(
      "aluminium",
      stay,
      aside(rearAxle, times(sign, rearLeg)),
      [times(sign, rearLeg), times(0.5, plus(size.groundClearance, bodyTop)), rearEnd],
    );
    steered[`${side}Fork`] = rod(
      "aluminium",
      stay,
      aside(frontAxle, times(sign, frontLeg)),
      aside(crown, times(sign, frontLeg)),
    );
    grips[`${side}Grip`] = gripContact(
      gripLength,
      grip,
      aside(bars, times(times(0.5, sign), minus(size.width, gripLength))),
      facing("+y", sign > 0 ? "+x" : "-x"),
    );
  }

  if (board) {
    const { boardWidth } = size;
    const across: PartMeasure = times(0.5, boardWidth);
    const depth: PartMeasure = minus(shieldBack, bodyFront);
    solids.floorboard = blockSolid(
      "abs",
      [times(-1, across), boardUnder, bodyFront],
      [across, footrestHeight, shieldBack],
      BY_VOLUME,
    );
    solids.shield = blockSolid(
      "abs",
      [times(-1, across), boardUnder, shieldBack],
      [across, headFoot[1], frontEnd],
      BY_VOLUME,
    );
    Object.assign(solids, lamps.front);
    // From the crown of the fork up into the head tube.
    steered.lowerStem = rod("steel", spindle, steerer("lowerStem", plus(low, leg)), headMiddle);
    const middle: PartPoint = [0, footrestHeight, times(0.5, plus(bodyFront, shieldBack))];
    sites.floorboard = padContact([boardWidth, depth], middle, upward);
    for (const [side, sign] of SIDES)
      sites[`${side}Floorboard`] = pointContact(aside(middle, times(times(0.25, sign), boardWidth)), upward);
  } else {
    const { pegRadius, pegLength } = size;
    const { clear, depth } = form.footrest;
    Object.assign(steered, lamps.front);
    for (const [side, sign] of SIDES) {
      const root: PartPoint = [
        times(times(0.5, sign), bodyWidth),
        minus(footrestHeight, pegRadius),
        plus(seated, size.pegAhead),
      ];
      solids[`${side}Peg`] = rod("steel", pegRadius, root, aside(root, times(sign, pegLength)));
      sites[`${side}Footrest`] = padContact(
        [minus(pegLength, times(2, clear)), depth],
        [
          plus(root[0], times(sign, plus(times(0.5, pegLength), clear))),
          footrestHeight,
          root[2],
        ],
        upward,
      );
      sites[`${side}Flank`] = pointContact(
        [times(times(0.5, sign), seatWidth), minus(seatHeight, times(0.5, seatThickness)), seated],
        facing(sign > 0 ? "+x" : "-x", "+z"),
      );
    }
  }

  const lock: PartMeasure = size.steeringLock;
  const motorcycle = declareMechanismPart({
    members: {
      body: { solids, sites },
      // The fork in the head tube of the frame, to the left with a positive turn.
      steering: {
        joint: {
          type: "hinge",
          at: head,
          turn: tilted("x", times(-1, rake)),
          range: [times(-1, lock), lock],
          home: 0,
        },
        solids: steered,
        sites: grips,
      },
      ...rollingWheel(
        "frontSpin",
        wheel(frontAxle, frontRadius, size.frontTyreWidth, size.frontRimDiameter, FRONT_TYRE),
        "steering",
      ),
      ...rollingWheel(
        "rearSpin",
        wheel(rearAxle, rearRadius, size.tyreWidth, size.rimDiameter, REAR_TYRE),
      ),
    },
    channels: lamps.channels,
    lights: lamps.lights,
    outputs: lamps.outputs,
    opposed: ["steering"],
    pairs: [
      ["leftGrip", "rightGrip"],
      ["indicatorLeft", "indicatorRight"],
      ...(board
        ? ([["leftFloorboard", "rightFloorboard"]] as const)
        : ([
            ["leftFootrest", "rightFootrest"],
            ["leftFlank", "rightFlank"],
          ] as const)),
    ],
    counts: { spokes: spokeCount(spokes) },
    totalKg: size.mass,
    drawings,
  });
  const steeredPart = axis.bind(motorcycle);
  return fit.bind(board ? passedOn(steeredPart, {
    bindings: {
      shieldRun: minus(plus(trail, frontRadius, tyreGap), size.shieldGap),
      forkAngle: rake,
    },
    draw: {
      family: "scooterShield",
      units: { shieldRun: "m", forkAngle: "degrees", shieldLength: "m" },
      laws: {
        shieldLength: { type: "incline", projection: "shieldRun", angle: "forkAngle", axis: "across" },
      },
    },
  }) : steeredPart);
}
