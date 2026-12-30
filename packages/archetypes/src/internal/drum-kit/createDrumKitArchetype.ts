import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { geared } from "../rig-ties/geared";
import { stroked } from "../rig-ties/stroked";
import { DRUM_KIT_BUILD } from "./DRUM_KIT_BUILD";
import { DRUM_KIT_COLORS } from "./DRUM_KIT_COLORS";
import { DRUM_UNITS } from "./DRUM_UNITS";
import { declareCymbal } from "./declareCymbal";
import { declareDrum } from "./declareDrum";
import { declareFootPedal } from "./declareFootPedal";
import { declareStandLegs } from "./declareStandLegs";

type Dimension = AutoMovieArchetypeDrumKit.Dimension;

const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

/** A hinge under a hung cymbal, its edge toward the drummer going down. */
const EDGE_DOWN = {
  out: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: 0, z: 1 },
} as const;

/** A hinge across the drummer's foot, its toe side going down. */
const TOE_DOWN = {
  out: { x: 1, y: 0, z: 0 },
  along: { x: 0, y: 0, z: 1 },
} as const;

/**
 * A seated kit for a right-handed drummer who faces `+Z`: the hi-hat and crash
 * on the drummer's left (`+X`), the ride and floor tom on the right. The bass
 * drum's batter head lies at `Z` zero and the beater strikes it upright. The ride
 * and the crash tip on their felts and swing there until they come to rest.
 */
export function createDrumKitArchetype(
  params: AutoMovieArchetypeDrumKit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDrumKit.Affordance, Dimension> {
  const {
    beater: strike,
    cymbal,
    drum,
    pedal,
    legs,
    spurs,
    stand,
    feet,
    headings,
    seat,
  } = { ...DRUM_KIT_BUILD, ...params.build };
  const colors = { ...DRUM_KIT_COLORS, ...params.colors };
  /** Height of a cymbal over its bow's lower face, in diameters. */
  const crown = sum<Dimension>(cymbal.bow, cymbal.bell[cymbal.bell.length - 1]!.up);
  const throneHeight = quantity<Dimension>("throneHeight");
  const throneDiameter = quantity<Dimension>("throneDiameter");
  const bassDiameter = quantity<Dimension>("bassDiameter");
  const bassDepth = quantity<Dimension>("bassDepth");
  const snareDiameter = quantity<Dimension>("snareDiameter");
  const snareHeight = quantity<Dimension>("snareHeight");
  const tomDiameter = quantity<Dimension>("tomDiameter");
  const floorTomDiameter = quantity<Dimension>("floorTomDiameter");
  const hiHatDiameter = quantity<Dimension>("hiHatDiameter");
  const hiHatHeight = quantity<Dimension>("hiHatHeight");
  const cymbalDiameter = quantity<Dimension>("cymbalDiameter");
  const standDiameter = quantity<Dimension>("standDiameter");
  const standSpread = quantity<Dimension>("standSpread");
  const pedalLength = quantity<Dimension>("pedalLength");
  const pedalHeight = quantity<Dimension>("pedalHeight");
  const pedalTravel = quantity<Dimension>("pedalTravel");
  /** A place behind the batter head, toward the drummer. */
  const behind = (distance: Dimension) =>
    scaled<Dimension>(-1, quantity<Dimension>(distance));

  const pole = scaled(0.5, standDiameter);
  const spike = scaled(stand.spike, pole);
  const bore = scaled(stand.bore, pole);
  const legRadius = scaled(stand.leg, pole);
  /** The felt washer under a hung cymbal. */
  const felt = scaled(stand.felt, standDiameter);

  const snareAt = {
    x: quantity<Dimension>("snareSide"),
    z: behind("snareBack"),
  };
  const snareDepth = quantity<Dimension>("snareDepth");
  const snareBottom = difference(snareHeight, snareDepth);
  const floorTomAt = {
    x: behind("floorTomSide"),
    z: behind("floorTomBack"),
  };
  const floorTomDepth = quantity<Dimension>("floorTomDepth");
  const floorTomBottom = difference(snareHeight, floorTomDepth);
  // An arm holds the high tom from a post on the bass drum's crown.
  const tomAt = {
    x: quantity<Dimension>("tomSide"),
    z: quantity<Dimension>("tomFront"),
  };
  const tomDepth = quantity<Dimension>("tomDepth");
  // The laid drum rests on its hoops.
  const bassAxis = scaled(scaled<Dimension>(0.5, drum.hoop.wide), bassDiameter);
  const tomBottom = difference(quantity<Dimension>("tomHeight"), tomDepth);
  const tomMiddle = sum(tomBottom, scaled(0.5, tomDepth));
  const drums = [
    declareDrum(
      "bassDrum",
      { diameter: bassDiameter, depth: bassDepth },
      { x: 0, y: bassAxis, z: 0 },
      true,
      drum,
      colors,
    ),
    declareDrum(
      "snare",
      { diameter: snareDiameter, depth: snareDepth },
      { ...snareAt, y: snareBottom },
      false,
      drum,
      colors,
    ),
    declareDrum(
      "tomHigh",
      { diameter: tomDiameter, depth: tomDepth },
      { ...tomAt, y: tomBottom },
      false,
      drum,
      colors,
    ),
    declareDrum(
      "tomFloor",
      { diameter: floorTomDiameter, depth: floorTomDepth },
      { ...floorTomAt, y: floorTomBottom },
      false,
      drum,
      colors,
    ),
  ];

  const hiHatAt = {
    x: quantity<Dimension>("hiHatSide"),
    z: behind("hiHatBack"),
  };
  const lowerHatTop = difference(hiHatHeight, quantity<Dimension>("hiHatGap"));
  const hiHat = [
    declareCymbal(
      "hiHat",
      hiHatDiameter,
      { ...hiHatAt, y: hiHatHeight },
      bore,
      true,
      cymbal,
      colors.cymbal,
    ),
    declareCymbal(
      "hiHatLower",
      hiHatDiameter,
      { ...hiHatAt, y: lowerHatTop },
      bore,
      false,
      cymbal,
      colors.cymbal,
    ),
  ];
  const hung = [
    {
      id: "rideCymbal",
      at: { x: behind("rideSide"), z: quantity<Dimension>("rideFront") },
      y: quantity<Dimension>("rideHeight"),
      tilt: "rideTilt",
      turns: headings.rideCymbal,
    },
    {
      id: "crashCymbal",
      at: {
        x: quantity<Dimension>("crashSide"),
        z: quantity<Dimension>("crashFront"),
      },
      y: quantity<Dimension>("crashHeight"),
      tilt: "crashTilt",
      turns: headings.crashCymbal,
    },
  ] as const;
  const cymbals = hung.map(({ id, at, y }) =>
    declareCymbal(
      id,
      cymbalDiameter,
      { ...at, y },
      bore,
      true,
      cymbal,
      colors.cymbal,
    ),
  );
  const nuts = [
    {
      id: "hiHat",
      at: hiHatAt,
      y: sum(hiHatHeight, scaled(crown, hiHatDiameter)),
    },
    // A hung cymbal tips in the room under its nut.
    ...hung.map(({ id, at, y }) => ({
      id,
      at,
      y: sum(sum(y, scaled(crown, cymbalDiameter)), felt),
    })),
  ];

  // The beater's axle stands over the pedal's toe, one head's radius behind
  // the skin, so the head touches it when the rod is upright.
  const beaterRadius = scaled(scaled<Dimension>(0.5, strike.head), pedalLength);
  const axle = {
    y: scaled(strike.axle, bassDiameter),
    z: scaled(-1, beaterRadius),
  };
  const kickAt = {
    x: 0,
    z: difference(axle.z, scaled(pedal.toe, pedalLength)),
  };
  const hiHatPedalAt = {
    x: hiHatAt.x,
    z: difference(hiHatAt.z, scaled(pedal.under, pedalLength)),
  };
  const pedalSize = { length: pedalLength, height: pedalHeight };
  const pedals = [
    declareFootPedal("kickPedal", pedalSize, kickAt, pedal, colors),
    declareFootPedal("hiHatPedal", pedalSize, hiHatPedalAt, pedal, colors),
  ];
  const beaterLength = scaled(strike.rod, bassDiameter);
  const beater = (part: string, reach: typeof beaterLength | 0) => ({
    parent: {
      part: null,
      offset: axle,
      turn: { x: scaled(scaled<Dimension>(-1, strike.gearing), pedalTravel) },
      reach: { y: reach },
    },
    child: { part },
  });
  const axleEnd = (side: 1 | -1) => scaled(
    scaled<Dimension>(side, scaled(0.5, pedal.frame)),
    pedalLength,
  );
  const kickRadius = scaled(scaled<Dimension>(0.5, pedal.rail), pedalLength);

  const throneAt = { x: 0, z: behind("throneBack") };
  const seatBottom = difference(
    throneHeight,
    scaled(seat.height, throneDiameter),
  );
  /** A leg from the bass drum's shell, an eighth of a turn from its bottom. */
  const spur = (side: 1 | -1) => ({
    id: side === 1 ? "spurLeft" : "spurRight",
    shape: {
      type: "strut" as const,
      radius: legRadius,
      from: {
        part: null,
        offset: { y: bassAxis, z: scaled(spurs.along, bassDepth) },
        turn: { z: scaled<Dimension>(45, side) },
        reach: { y: scaled(-0.5, bassDiameter) },
      },
      to: {
        part: null,
        offset: {
          x: scaled(scaled<Dimension>(spurs.out, side), bassDiameter),
          y: legRadius,
          z: scaled(spurs.along, bassDepth),
        },
      },
      round: true,
    },
    color: colors.chrome,
  });
  /** The middle of the bow between its bell and its edge, toward the drummer. */
  const bow = (id: string, diameter: typeof cymbalDiameter) => ({
    part: id,
    align: { y: "max" as const },
    offset: { z: scaled(scaled<Dimension>(-0.25, sum(1, cymbal.bell[0]!.wide)), diameter) },
    facing: UP,
  });
  const standing = (column: string) => [
    column,
    ...[0, 1, 2].map((leg) => `${column}Leg${leg}`),
  ];
  const drummed = (id: string) => [id, `${id}Hoop`, `${id}ResonantHoop`];
  const pedalled = (id: string) =>
    ["Plate", "Heel", "RailLeft", "RailRight", "ToeBar"].map(
      (part) => `${id}${part}`,
    );
  /** What stands on the floor as one piece; the beater strikes the bass drum. */
  const pieces = [
    ["throneSeat", ...standing("throneStand")],
    [...drummed("snare"), ...standing("snareStand")],
    [...drummed("tomFloor"), ...[0, 1, 2].map((leg) => `tomFloorLeg${leg}`)],
    [...drummed("bassDrum"), "spurLeft", "spurRight"],
    drummed("tomHigh"),
    [...pedalled("kickPedal"), "kickPostLeft", "kickPostRight", "kickAxle"],
    [
      ...["hiHat", "hiHatBell", "hiHatLower", "hiHatLowerBell", "hiHatRod"],
      ...standing("hiHatStand"),
      ...pedalled("hiHatPedal"),
    ],
    ...hung.map(({ id }) => [id, `${id}Bell`, ...standing(`${id}Stand`)]),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "drumKit",
    name: "drum kit",
    draw: authoredDraw<Dimension>("drumKit", DRUM_UNITS, params, seed, [
      {
        terms: { throneHeight: 1, throneDiameter: scaled<never>(-1, sum(seat.height, legs.throne)) },
        minimum: 0,
        reason: "The throne's legs leave its column below the seat.",
      },
      {
        terms: { snareHeight: 1, snareDepth: -1, snareDiameter: scaled<never>(-1, legs.snare) },
        minimum: 0,
        reason: "The snare drum stands above its legs.",
      },
      {
        terms: { snareHeight: 1, floorTomDepth: difference<never>(-1, drum.hoop.proud) },
        minimum: 0,
        reason: "The floor tom stands above the floor.",
      },
      {
        terms: {
          bassDiameter: strike.axle,
          pedalHeight: -1,
          pedalLength: scaled<never>(-0.5, sum(pedal.thickness, pedal.rail)),
        },
        minimum: 0,
        reason: "The beater's axle stands above the pedal.",
      },
    ]),
    stands: true,
    relations: [
      { type: "above", things: ["kickPedalPlate", "hiHatPedalPlate"] },
      // Each piece stands clear of every other, its pedals and cymbals moved or not.
      ...pieces.slice(1).map((piece, index) => ({
        type: "apart" as const,
        things: piece,
        from: pieces.slice(0, index + 1).flat(),
      })),
    ],
    fits: [
      ...[
        "throneStand",
        "snareStand",
        "hiHatStand",
        "rideCymbalStand",
        "crashCymbalStand",
      ].map((column) => ({
        parts: standing(column),
        depth: legRadius,
      })),
      {
        parts: ["hiHatRod", "hiHatStandLeg0", "hiHatStandLeg1", "hiHatStandLeg2"],
        depth: spike,
      },
      { parts: ["bassDrum", "spurLeft", "spurRight"], depth: legRadius },
      { parts: ["bassDrum", "tomHighStand"], depth: pole },
      { parts: ["tomHighStand", "tomHighArm"], depth: legRadius },
      { parts: ["tomHigh", "tomHighArm"], depth: legRadius },
      ...(["kickPedal", "hiHatPedal"] as const).map((id) => ({
        parts: [`${id}RailLeft`, `${id}RailRight`, `${id}ToeBar`],
        depth: kickRadius,
      })),
      {
        parts: ["kickPostLeft", "kickPedalRailLeft", "kickPedalToeBar"],
        depth: kickRadius,
      },
      {
        parts: ["kickPostRight", "kickPedalRailRight", "kickPedalToeBar"],
        depth: kickRadius,
      },
      {
        parts: ["kickAxle", "kickPostLeft", "kickPostRight"],
        depth: scaled(strike.bar, kickRadius),
      },
      {
        parts: ["kickAxle", "beaterRod", "beaterHead"],
        depth: scaled(strike.wire, kickRadius),
      },
    ],
    parts: [
      {
        id: "throneSeat",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(scaled<Dimension>(0.5, seat.edge), throneDiameter) },
            {
              y: scaled(seat.bevel, throneDiameter),
              outer: scaled(0.5, throneDiameter),
            },
            {
              y: scaled(difference<Dimension>(seat.height, seat.bevel), throneDiameter),
              outer: scaled(0.5, throneDiameter),
            },
            {
              y: scaled(seat.height, throneDiameter),
              outer: scaled(scaled<Dimension>(0.5, seat.edge), throneDiameter),
            },
          ],
        },
        color: colors.seat,
      },
      rodPart(
        "throneStand",
        pole,
        { ...throneAt, y: scaled(feet.throne, throneDiameter) },
        { ...throneAt, y: seatBottom },
        colors.chrome,
        false,
      ),
      ...declareStandLegs(
        "throneStand",
        throneAt,
        scaled(legs.throne, throneDiameter),
        legRadius,
        headings.throne,
        colors.chrome,
      ),
      ...drums.flatMap(({ parts }) => parts),
      spur(1),
      spur(-1),
      rodPart(
        "tomHighStand",
        pole,
        { y: scaled(scaled<Dimension>(0.5, difference(sum(drum.hoop.wide, 1), drum.shell)), bassDiameter), z: tomAt.z },
        { y: tomMiddle, z: tomAt.z },
        colors.chrome,
        true,
      ),
      rodPart(
        "tomHighArm",
        legRadius,
        { y: tomMiddle, z: tomAt.z },
        {
          x: difference(tomAt.x, scaled(scaled<Dimension>(0.5, difference(1, drum.shell)), tomDiameter)),
          y: tomMiddle,
          z: tomAt.z,
        },
        colors.chrome,
        false,
      ),
      rodPart(
        "snareStand",
        pole,
        { ...snareAt, y: scaled(feet.snare, snareDiameter) },
        { ...snareAt, y: snareBottom },
        colors.chrome,
        false,
      ),
      ...declareStandLegs(
        "snareStand",
        snareAt,
        scaled(legs.snare, snareDiameter),
        legRadius,
        headings.snare,
        colors.chrome,
      ),
      ...headings.floorTom.map((turn, index) => {
        const foot = (y: typeof pole | typeof floorTomBottom) => ({
          part: null,
          offset: { ...floorTomAt, y },
          turn: { y: turn },
          reach: { z: sum(scaled(legs.floorTom, floorTomDiameter), pole) },
        });
        return {
          id: `tomFloorLeg${index}`,
          shape: {
            type: "strut" as const,
            radius: pole,
            from: foot(pole),
            to: foot(sum(floorTomBottom, scaled(0.5, floorTomDepth))),
            round: true,
          },
          color: colors.chrome,
        };
      }),
      ...hiHat.flatMap(({ parts }) => parts),
      roundPart(
        "hiHatStand",
        pole,
        difference(
          difference(lowerHatTop, scaled(crown, hiHatDiameter)),
          sum(pedalHeight, scaled(stand.overPedal, pedalLength)),
        ),
        colors.chrome,
        bore,
      ),
      ...declareStandLegs(
        "hiHatStand",
        hiHatAt,
        standSpread,
        legRadius,
        headings.hiHat,
        colors.chrome,
      ),
      rodPart(
        "hiHatRod",
        spike,
        { ...hiHatAt, y: sum(pedalHeight, scaled(scaled<Dimension>(0.5, pedal.thickness), pedalLength)) },
        { ...hiHatAt, y: sum(hiHatHeight, scaled(stand.overHiHat, standDiameter)) },
        colors.chrome,
        false,
      ),
      ...cymbals.flatMap(({ parts }) => parts),
      ...hung.flatMap(({ id, at, y, turns }) => [
        rodPart<Dimension>(
          `${id}Stand`,
          pole,
          { ...at, y: scaled(feet.cymbal, standSpread) },
          { ...at, y: difference(y, felt) },
          colors.chrome,
          false,
        ),
        ...declareStandLegs<Dimension>(
          `${id}Stand`,
          at,
          standSpread,
          legRadius,
          turns,
          colors.chrome,
        ),
        roundPart<Dimension>(
          `${id}Felt`,
          scaled(stand.feltWide, pole),
          felt,
          colors.felt,
          bore,
        ),
        rodPart<Dimension>(
          `${id}Spike`,
          spike,
          { ...at, y: difference(y, felt) },
          { ...at, y: sum(y, scaled(stand.overHung, standDiameter)) },
          colors.chrome,
          false,
        ),
      ]),
      ...nuts.map(({ id }) =>
        roundPart<Dimension>(
          `${id}Nut`,
          scaled(stand.nut.width, pole),
          scaled(stand.nut.height, standDiameter),
          colors.chrome,
          spike,
        ),
      ),
      ...pedals.flatMap(({ parts }) => parts),
      ...([1, -1] as const).map((side) =>
        rodPart<Dimension>(
          side === 1 ? "kickPostLeft" : "kickPostRight",
          kickRadius,
          { x: axleEnd(side), y: kickRadius, z: axle.z },
          { x: axleEnd(side), ...axle },
          colors.steel,
          true,
        ),
      ),
      rodPart(
        "kickAxle",
        scaled(strike.bar, kickRadius),
        { x: axleEnd(-1), ...axle },
        { x: axleEnd(1), ...axle },
        colors.steel,
        false,
      ),
      roundPart("beaterRod", scaled(strike.wire, kickRadius), beaterLength, colors.chrome),
      {
        id: "beaterHead",
        shape: { type: "sphere", radius: beaterRadius },
        color: colors.beater,
      },
    ],
    connections: [
      placeAt("throneSeat", { ...throneAt, y: seatBottom }),
      ...drums.flatMap(({ connections }) => connections),
      ...hiHat.flatMap(({ connections }) => connections),
      placeAt("hiHatStand", {
        ...hiHatAt,
        y: sum(pedalHeight, scaled(stand.overPedal, pedalLength)),
      }),
      ...cymbals.flatMap(({ connections }) => connections),
      ...hung.map(({ id, at, y }) =>
        placeAt<Dimension>(
          `${id}Felt`,
          { ...at, y: difference(y, felt) },
        ),
      ),
      ...nuts.map(({ id, at, y }) =>
        placeAt<Dimension>(`${id}Nut`, { ...at, y }),
      ),
      ...pedals.flatMap(({ connections }) => connections),
      beater("beaterRod", 0),
      beater("beaterHead", beaterLength),
    ],
    joints: [
      ...(["kickPedal", "hiHatPedal"] as const).map((id) => ({
        id,
        kind: "hinge" as const,
        at: {
          part: `${id}Plate`,
          align: { z: "min" as const },
          facing: TOE_DOWN,
        },
        travel: pedalTravel,
        carries: [`${id}Plate`],
        rides: null,
      })),
      {
        id: "kickBeater",
        kind: "hinge",
        at: { part: null, offset: axle, facing: TOE_DOWN },
        carries: ["beaterRod", "beaterHead"],
        rides: null,
      },
      {
        id: "hiHatRod",
        kind: "slider",
        at: {
          part: null,
          offset: { ...hiHatAt, y: hiHatHeight },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        // The whole press shuts the cymbals.
        travel: quantity<Dimension>("hiHatGap"),
        carries: ["hiHat", "hiHatBell", "hiHatNut", "hiHatRod"],
        rides: null,
      },
      ...hung.map(({ id, at, y, tilt }) => ({
        id: tilt,
        kind: "hinge" as const,
        at: { part: null, offset: { ...at, y }, facing: EDGE_DOWN },
        travel: cymbal.tilt,
        reverse: cymbal.tilt,
        carries: [id, `${id}Bell`],
        rides: null,
      })),
    ],
    sites: touching([
      {
        id: "seat",
        at: { part: "throneSeat", align: { y: "max" }, facing: UP },
        width: throneDiameter,
        depth: throneDiameter,
      },
      {
        id: "bassDrum",
        at: {
          part: "bassDrumHead",
          axes: "model",
          align: { y: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bassDiameter,
        depth: bassDiameter,
      },
      ...(
        [
          { id: "snare", diameter: snareDiameter },
          { id: "tomHigh", diameter: tomDiameter },
          { id: "tomFloor", diameter: floorTomDiameter },
        ] as const
      ).map(({ id, diameter }) => ({
        id,
        at: { part: `${id}Head`, align: { y: "max" as const }, facing: UP },
        width: diameter,
        depth: diameter,
      })),
      {
        id: "hiHat",
        at: bow("hiHat", hiHatDiameter),
        rides: "hiHatRod",
        width: scaled(cymbal.struck, hiHatDiameter),
        depth: scaled(cymbal.struck, hiHatDiameter),
      },
      ...(["kick", "hiHat"] as const).map((of) => ({
        id: `${of}Plate` as const,
        at: { part: `${of}PedalPlate`, align: { y: "max" as const }, facing: UP },
        width: scaled(pedal.plate, pedalLength),
        depth: pedalLength,
      })),
      ...hung.map(({ id, tilt }) => ({
        id,
        at: bow(id, cymbalDiameter),
        rides: tilt,
        width: scaled(cymbal.struck, cymbalDiameter),
        depth: scaled(cymbal.struck, cymbalDiameter),
      })),
    ]),
    rig: {
      couplings: [
        geared<Dimension>("kickBeater", "kickPedal", strike.gearing),
        stroked<Dimension>("hiHatRod", "hiHatPedal"),
      ],
      coordinates: hung.map(({ tilt }) => ({
        coordinate: { of: tilt },
        ...cymbal.felt,
      })),
      loose: [
        {
          type: "joints",
          id: "hungCymbals",
          joints: hung.map(({ tilt }) => tilt),
        },
      ],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
