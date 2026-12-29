import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBicycle as Bicycle } from "../../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { quotient } from "../../authored-measures/quotient";
import { BICYCLE_REFERENCE } from "../../vehicle-structures/BICYCLE_REFERENCE";
import { CRANK_OFFSETS } from "../CRANK_OFFSETS";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { AutoMovieArchetypeDrive as Drive } from "../../../templates/AutoMovieArchetypeDrive";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
import { rollingWheel } from "../mechanism/rollingWheel";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { spokeCount } from "../mechanism/spokeCount";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { bicycleChain } from "./bicycleChain";

type Direction = Readonly<Record<"up" | "ahead", PartMeasure>>;

/**
 * Declare a bicycle on its wheels with its front toward `+Z` and its bottom bracket over the
 * origin.
 */
export function declareBicyclePart(params: Bicycle.IPartParams = {}): IAutoMoviePartAssembly {
  const { build, drawings, gears = Bicycle.REFERENCE.gears, spokes = 28, ...stated } = params;
  const form: Bicycle.IBuild = { ...Bicycle.BUILD, ...build };
  const { saddle, tubes } = form;
  // The stem is the stock one of 100 mm, a middle one of its maker's eight.
  const given = sized<Bicycle.Dimension>({ ...BICYCLE_REFERENCE, stem: 0.1 }, stated);
  const seatTube: PartMeasure = stated.seatTube ?? times(form.seatTube, given.saddleHeight);
  const size: typeof given = { ...given, seatTube };
  const { headAngle, seatAngle, bottomBracket, saddleLength, saddleWidth, forkOffset } = size;
  const { chainstay, crank, pedalWidth, handlebarWidth } = size;
  const radius: PartMeasure = times(0.5, size.wheelDiameter);
  const tube: PartMeasure = times(0.5, size.frameTube);
  const stay: PartMeasure = times(0.5, size.stayTube);
  const inside = (outer: PartMeasure): PartMeasure => minus(outer, size.frameWall);
  // The clear way beside a tyre, and the middle of a stay that passes one.
  const clear: PartMeasure = plus(times(0.5, size.tyreWidth), size.tyreGap);
  const beside: PartMeasure = plus(clear, stay);
  const along = (from: PartPoint, way: Direction, distance: PartMeasure): PartPoint => [
    from[0],
    plus(from[1], product(distance, way.up)),
    plus(from[2], product(distance, way.ahead)),
  ];
  const aside = (at: PartPoint, x: PartMeasure): PartPoint => [plus(at[0], x), at[1], at[2]];

  const bracket: PartPoint = [0, bottomBracket, 0];
  const seated: Direction = {
    up: { function: "sin", of: seatAngle },
    ahead: times(-1, { function: "cos", of: seatAngle }),
  };
  const seat: PartPoint = along(bracket, seated, seatTube);
  /** The middle of the saddle's top. */
  const saddled: PartPoint = along(bracket, seated, size.saddleHeight);
  const nose: PartPoint = [0, saddled[1], plus(saddled[2], times(0.5, saddleLength))];
  const bars: PartPoint = [0, nose[1], plus(nose[2], size.reach)];

  // Up the steering axis, and square to it ahead.
  const raked: Direction = {
    up: { function: "sin", of: headAngle },
    ahead: times(-1, { function: "cos", of: headAngle }),
  };
  const square: Direction = {
    up: { function: "cos", of: headAngle },
    ahead: { function: "sin", of: headAngle },
  };
  const stemUp: PartMeasure = minus(90 + form.stemRise, headAngle);
  const steerer: PartPoint = along(
    bars,
    { up: { function: "sin", of: stemUp }, ahead: { function: "cos", of: stemUp } },
    times(-1, size.stem),
  );
  // Down beside that axis, the offset of the fork ahead of it, to the height of the axle.
  const dropout: PartPoint = along(steerer, square, forkOffset);
  const column: PartMeasure = product(minus(dropout[1], radius), quotient(1, raked.up));
  const frontAxle: PartPoint = [0, radius, along(dropout, raked, times(-1, column))[2]];
  /** A place on the steering axis, so far up from the front axle. */
  const up = (distance: PartMeasure): PartPoint =>
    along(steerer, raked, minus(distance, column));
  const crown: PartMeasure = plus(radius, size.tyreGap, stay);
  const foot: PartMeasure = plus(crown, times(2 * tubes.foot, stay));
  const neck: PartMeasure = minus(column, times(tubes.neck, tube));

  // Back at the height of the axle until the length of the stay.
  const drop: PartMeasure = minus(bottomBracket, radius);
  const rearAxle: PartPoint = [
    0,
    radius,
    times(-1, {
      function: "sqrt",
      of: minus(product(chainstay, chainstay), product(drop, drop)),
    }),
  ];
  // The middle of what holds an axle, outside its hub.
  const rearOut: PartMeasure = plus(times(0.5, size.rearHub), stay);
  const frontOut: PartMeasure = plus(times(0.5, size.frontHub), stay);
  const arm: PartMeasure = minus(times(0.5, size.stance), 0.5 * form.crank);
  const across = facing("+x");

  const framed = (outer: PartMeasure, from: PartPoint, to: PartPoint): IPartSolid =>
    barSolid("steel", [outer, inside(outer)], from, to);
  /** A bar across the bicycle, as far to either side. */
  const crossing = (
    material: IPartSolid["material"],
    radii: readonly [PartMeasure, PartMeasure],
    at: PartPoint,
    half: PartMeasure,
  ): IPartSolid =>
    tubeSolid(material, radii, times(2, half), aside(at, times(-1, half)), { turn: across });
  const axle: number = 0.5 * form.axle;
  const wheel = (centre: PartPoint, hub: PartMeasure) => ({
    centre,
    radius,
    build: {
      width: size.tyreWidth,
      tyre: size.tyreDepth,
      rim: size.wheelRim,
      hub: times(0.5, size.hubDiameter),
      hubLength: hub,
      axle,
      spoke: times(0.5, size.spokeDiameter),
      spokes,
    },
    materials: { tyre: "rubber", rim: "aluminium", spoke: "steel" } as const,
    // Both wheels weigh what the rest leaves of the bicycle.
    weights: { tyre: BY_VOLUME.weight, rim: BY_VOLUME.weight, spoke: BY_VOLUME.weight },
  });

  const [first] = gears;
  const chainline: PartMeasure = times(-1, size.chainLine);
  const chain =
    first === undefined
      ? undefined
      : bicycleChain(
          first,
          form.chain,
          aside(bracket, chainline),
          aside(rearAxle, chainline),
          chainstay,
        );

  const stays: Record<string, IPartSolid> = {};
  const legs: Record<string, IPartSolid> = {};
  const cranks: Record<string, IPartSolid> = {};
  const grips: Record<string, IPartContact> = {};
  const pedals: Record<string, IPartMember> = {};
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const end: PartPoint = aside(rearAxle, times(sign, rearOut));
    // Closer together at the bracket, where the chainring passes outside.
    stays[`${side}ChainStay`] = framed(
      stay,
      aside(bracket, times(tubes.stays * sign, clear)),
      end,
    );
    stays[`${side}SeatStay`] = framed(stay, end, aside(seat, times(sign, clear)));
    legs[`${side}Fork`] = framed(
      stay,
      aside(frontAxle, times(sign, frontOut)),
      aside(up(crown), times(sign, beside)),
    );
    grips[`${side}Grip`] = gripContact(
      form.grip,
      times(0.5, size.gripDiameter),
      aside(bars, times(sign, minus(times(0.5, handlebarWidth), 0.5 * form.grip))),
      facing("+y", sign > 0 ? "+x" : "-x"),
    );
    // The left crank stands upright at rest.
    const pin: PartPoint = [times(sign, arm), plus(bottomBracket, times(sign, crank)), 0];
    const root: PartPoint = aside(bracket, times(sign, arm));
    cranks[`${side}Crank`] = barSolid(
      "aluminium",
      [0.5 * form.crank, 0],
      sign > 0 ? root : pin,
      sign > 0 ? pin : root,
    );
    const middle: PartPoint = aside(
      [0, pin[1], 0],
      times(0.5 * sign, plus(size.stance, pedalWidth)),
    );
    pedals[`${side}Spindle`] = {
      on: "crank",
      joint: { type: "hinge", at: pin, turn: facing("+x", "+z"), range: "endless", drive: "follower" },
      solids: {
        pedal: boxSolid(
          "nylon",
          [pedalWidth, form.pedal, size.pedalDepth],
          [middle[0], minus(middle[1], 0.5 * form.pedal), 0],
        ),
      },
      sites: { [`${side}Pedal`]: padContact([pedalWidth, size.pedalDepth], middle, facing("+y")) },
    };
  }

  const rear = rollingWheel("rearSpin", wheel(rearAxle, size.rearHub));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          bottomBracket: crossing(
            "steel",
            [times(tubes.bracket, tube), inside(times(tubes.bracket, tube))],
            bracket,
            plus(beside, stay),
          ),
          seatTube: framed(tube, bracket, seat),
          seatPost: barSolid(
            "aluminium",
            [stay, 0],
            seat,
            [0, minus(saddled[1], saddle.thick), saddled[2]],
          ),
          headTube: framed(times(tubes.head, tube), up(foot), up(neck)),
          // High enough on the head tube to pass over the front tyre.
          downTube: framed(tube, bracket, up(plus(foot, times(tubes.down, tube)))),
          topTube: framed(
            tube,
            seat,
            up(plus(times(1 - tubes.top, foot), times(tubes.top, neck))),
          ),
          ...stays,
          rearAxle: crossing("aluminium", [axle, 0], rearAxle, plus(rearOut, stay)),
          saddle: {
            // Wide under the sitting bones, narrow between the thighs.
            material: "foamRubber",
            at: [0, minus(saddled[1], 0.5 * saddle.thick), saddled[2]],
            shape: {
              type: "convex",
              points: [-0.5 * saddle.thick, 0.5 * saddle.thick].flatMap((y) =>
                (
                  [
                    [0.5, -0.5],
                    [0.5, saddle.wide - 0.5],
                    [0.5 * saddle.nose, 0.5],
                  ] as const
                ).flatMap(([x, z]) =>
                  [-1, 1].map((sign) => ({
                    x: times(sign * x, saddleWidth),
                    y,
                    z: times(z, saddleLength),
                  })),
                ),
              ),
            },
          },
        },
        sites: { seat: seatContact([saddleWidth, saddleLength], nose) },
      },
      // The fork in the head tube of the frame, to the left with a positive turn.
      steering: {
        joint: {
          type: "hinge",
          at: steerer,
          turn: tilted("x", minus(headAngle, 90)),
          range: [times(-1, size.steeringLock), size.steeringLock],
          home: 0,
        },
        solids: {
          ...legs,
          frontAxle: crossing("aluminium", [axle, 0], frontAxle, plus(frontOut, stay)),
          forkCrown: crossing("steel", [stay, inside(stay)], up(crown), beside),
          steerer: framed(times(tubes.steerer, tube), up(crown), steerer),
          stem: barSolid("aluminium", [stay, 0], steerer, bars),
          handlebar: crossing(
            "aluminium",
            [times(0.5, size.gripDiameter), inside(times(0.5, size.gripDiameter))],
            bars,
            times(0.5, handlebarWidth),
          ),
        },
        sites: grips,
      },
      ...rollingWheel("frontSpin", wheel(frontAxle, size.frontHub), "steering"),
      rearSpin: {
        ...rear.rearSpin,
        solids: { ...rear.rearSpin?.solids, ...chain?.driven },
      },
      crank: {
        joint: { type: "hinge", at: bracket, turn: facing("+x", "+z"), range: "endless" },
        solids: {
          spindle: crossing("aluminium", [form.axle, 0], bracket, arm),
          ...cranks,
          ...chain?.driving,
        },
      },
      ...pedals,
    },
    ...(chain === undefined ? {} : { fixtures: { chain: chain.fixture } }),
    // The places of `gears`, counted from 0. A single gear needs no choice.
    ...(gears.length < 2
      ? {}
      : {
          channels: [
            { id: "gear", unit: "1", range: { least: 0, most: gears.length - 1 }, rest: 0 },
          ],
        }),
    couplings: [
      // Each pedal stays level as the crank turns.
      Drive.follow({ id: "leftSpindleFollows", follower: "leftSpindle", leader: "crank" }, -1),
      Drive.follow({ id: "rightSpindleFollows", follower: "rightSpindle", leader: "crank" }, -1),
      ...(chain === undefined ? [] : [
        Drive.follow({ id: "chainDriveFollows", follower: "chainDrive", leader: "crank" }),
      ]),
      ...gears.map((gear, place) => freewheel(gear, place, gears.length)),
    ],
    opposed: ["steering"],
    offsets: chain === undefined ? CRANK_OFFSETS : { ...CRANK_OFFSETS, chainDrive: 180 },
    pairs: [
      ["leftGrip", "rightGrip"],
      ["leftPedal", "rightPedal"],
      ["leftSpindle", "rightSpindle"],
    ],
    counts: { spokes: spokeCount(spokes), ...chain?.counts },
    totalKg: size.mass,
    drawings,
  });
}

/**
 * The drive in one gear: the wheel is never behind the crank, and runs on when the crank stands.
 *
 * @param place Where the gear stands among all, which a channel selects.
 */
function freewheel(
  { chainring, sprocket }: Bicycle.IGear,
  place: number,
  count: number,
): IAutoMovieModelCoupling {
  return {
    type: "table",
    id: `freewheel${place}`,
    leader: { of: "crank" },
    follower: { of: "rearSpin" },
    rows: [
      { leader: 0, follower: 0 },
      { leader: 360, follower: (360 * chainring) / sprocket },
    ],
    repeats: true,
    at: "engaged",
    oneWay: { toward: "greater" },
    ...(count < 2
      ? {}
      : { while: [{ coordinate: { of: "gear" }, range: { least: place, most: place } }] }),
  };
}
