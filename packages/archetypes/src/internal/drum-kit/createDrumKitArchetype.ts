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
import { declareCymbal } from "./declareCymbal";
import { declareDrum } from "./declareDrum";
import { declareFootPedal } from "./declareFootPedal";
import { declareStandLegs } from "./declareStandLegs";
import { DRUM_KIT_BUILD } from "./DRUM_KIT_BUILD";
import { DRUM_UNITS } from "./DRUM_UNITS";

type Dimension = AutoMovieArchetypeDrumKit.Dimension;

const CHROME = "#b9bcc2";
const FELT = "#33363b";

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
 * and the crash tip on their felts.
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
  } = { ...DRUM_KIT_BUILD, ...params.build };
  /** Height of a cymbal over its bow's lower face, in diameters. */
  const crown = cymbal.bow + cymbal.bell[cymbal.bell.length - 1]!.up;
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
  const spike = scaled(0.4, pole);
  const bore = scaled(0.6, pole);
  const legRadius = scaled(0.7, pole);
  /** The felt washer under a hung cymbal. */
  const felt = scaled(0.25, standDiameter);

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
  const bassAxis = scaled(drum.hoop.wide / 2, bassDiameter);
  const tomBottom = difference(quantity<Dimension>("tomHeight"), tomDepth);
  const tomMiddle = sum(tomBottom, scaled(0.5, tomDepth));
  const drums = [
    declareDrum(
      "bassDrum",
      { diameter: bassDiameter, depth: bassDepth },
      { x: 0, y: bassAxis, z: 0 },
      true,
      drum,
    ),
    declareDrum(
      "snare",
      { diameter: snareDiameter, depth: snareDepth },
      { ...snareAt, y: snareBottom },
      false,
      drum,
    ),
    declareDrum(
      "tomHigh",
      { diameter: tomDiameter, depth: tomDepth },
      { ...tomAt, y: tomBottom },
      false,
      drum,
    ),
    declareDrum(
      "tomFloor",
      { diameter: floorTomDiameter, depth: floorTomDepth },
      { ...floorTomAt, y: floorTomBottom },
      false,
      drum,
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
    ),
    declareCymbal(
      "hiHatLower",
      hiHatDiameter,
      { ...hiHatAt, y: lowerHatTop },
      bore,
      false,
      cymbal,
    ),
  ];
  const hung = [
    {
      id: "rideCymbal",
      at: { x: behind("rideSide"), z: quantity<Dimension>("rideFront") },
      y: quantity<Dimension>("rideHeight"),
      tilt: "rideTilt",
      turns: [0, 120, 240],
    },
    {
      id: "crashCymbal",
      at: {
        x: quantity<Dimension>("crashSide"),
        z: quantity<Dimension>("crashFront"),
      },
      y: quantity<Dimension>("crashHeight"),
      tilt: "crashTilt",
      turns: [60, 180, 300],
    },
  ] as const;
  const cymbals = hung.map(({ id, at, y }) =>
    declareCymbal(id, cymbalDiameter, { ...at, y }, bore, true, cymbal),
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
  const beaterRadius = scaled(strike.head / 2, pedalLength);
  const axle = {
    y: scaled(strike.axle, bassDiameter),
    z: scaled(-1, beaterRadius),
  };
  const kickAt = { x: 0, z: difference(axle.z, scaled(1.05, pedalLength)) };
  const hiHatPedalAt = {
    x: hiHatAt.x,
    z: difference(hiHatAt.z, scaled(0.9, pedalLength)),
  };
  const pedalSize = { length: pedalLength, height: pedalHeight };
  const pedals = [
    declareFootPedal("kickPedal", pedalSize, kickAt, pedal),
    declareFootPedal("hiHatPedal", pedalSize, hiHatPedalAt, pedal),
  ];
  const beaterLength = scaled(strike.rod, bassDiameter);
  const beater = (part: string, reach: typeof beaterLength | 0) => ({
    parent: {
      part: null,
      offset: axle,
      turn: { x: scaled(-strike.gearing, pedalTravel) },
      reach: { y: reach },
    },
    child: { part },
  });
  const axleEnd = (side: 1 | -1) => scaled((pedal.frame / 2) * side, pedalLength);
  const kickRadius = scaled(pedal.rail / 2, pedalLength);

  const throneAt = { x: 0, z: behind("throneBack") };
  const seatBottom = difference(throneHeight, scaled(0.2, throneDiameter));
  /** A leg from the bass drum's shell, an eighth of a turn from its bottom. */
  const spur = (side: 1 | -1) => ({
    id: side === 1 ? "spurLeft" : "spurRight",
    shape: {
      type: "strut" as const,
      radius: legRadius,
      from: {
        part: null,
        offset: { y: bassAxis, z: scaled(spurs.along, bassDepth) },
        turn: { z: 45 * side },
        reach: { y: scaled(-0.5, bassDiameter) },
      },
      to: {
        part: null,
        offset: {
          x: scaled(spurs.out * side, bassDiameter),
          y: legRadius,
          z: scaled(spurs.along, bassDepth),
        },
      },
      round: true,
    },
    color: CHROME,
  });
  const bow = (id: string, diameter: typeof cymbalDiameter) => ({
    part: id,
    align: { y: "max" as const },
    offset: { z: scaled(-0.31, diameter) },
    facing: UP,
  });
  const standing = (stand: string) => [
    stand,
    ...[0, 1, 2].map((leg) => `${stand}Leg${leg}`),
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
        terms: { throneHeight: 1, throneDiameter: -0.2 - legs.throne },
        minimum: 0,
        reason: "The throne's legs leave its column below the seat.",
      },
      {
        terms: { snareHeight: 1, snareDepth: -1, snareDiameter: -legs.snare },
        minimum: 0,
        reason: "The snare drum stands above its legs.",
      },
      {
        terms: { snareHeight: 1, floorTomDepth: -1, floorTomDiameter: -0.05 },
        minimum: 0,
        reason: "The floor tom stands above the floor.",
      },
      {
        terms: {
          bassDiameter: strike.axle,
          pedalHeight: -1,
          pedalLength: -(pedal.thickness + pedal.rail) / 2,
        },
        minimum: 0,
        reason: "The beater's axle stands above the pedal.",
      },
      {
        terms: { pedalHeight: 1, pedalLength: -0.215 - pedal.thickness / 2 },
        minimum: 0,
        reason: "A pressed pedal's toe stays above the floor.",
      },
      {
        terms: { pedalTravel: -1 },
        minimum: -12,
        reason: "A pedal goes down at most 12 degrees.",
      },
    ]),
    stands: true,
    // Each piece stands clear of every other, its pedals and cymbals moved or not.
    relations: pieces.slice(1).map((piece, index) => ({
      type: "apart",
      things: piece,
      from: pieces.slice(0, index + 1).flat(),
    })),
    parts: [
      {
        id: "throneSeat",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: scaled(0.46, throneDiameter) },
            {
              y: scaled(0.03, throneDiameter),
              outer: scaled(0.5, throneDiameter),
            },
            {
              y: scaled(0.17, throneDiameter),
              outer: scaled(0.5, throneDiameter),
            },
            {
              y: scaled(0.2, throneDiameter),
              outer: scaled(0.46, throneDiameter),
            },
          ],
        },
        color: "#1c1c1f",
      },
      rodPart(
        "throneStand",
        pole,
        { ...throneAt, y: scaled(0.2, throneDiameter) },
        { ...throneAt, y: seatBottom },
        CHROME,
        false,
      ),
      ...declareStandLegs(
        "throneStand",
        throneAt,
        scaled(legs.throne, throneDiameter),
        legRadius,
        [60, 180, 300],
      ),
      ...drums.flatMap(({ parts }) => parts),
      spur(1),
      spur(-1),
      rodPart(
        "tomHighStand",
        pole,
        { y: scaled(1.01, bassDiameter), z: tomAt.z },
        { y: tomMiddle, z: tomAt.z },
        CHROME,
        true,
      ),
      rodPart(
        "tomHighArm",
        legRadius,
        { y: tomMiddle, z: tomAt.z },
        {
          x: difference(tomAt.x, scaled(0.49, tomDiameter)),
          y: tomMiddle,
          z: tomAt.z,
        },
        CHROME,
        false,
      ),
      rodPart(
        "snareStand",
        pole,
        { ...snareAt, y: scaled(0.2, snareDiameter) },
        { ...snareAt, y: snareBottom },
        CHROME,
        false,
      ),
      ...declareStandLegs(
        "snareStand",
        snareAt,
        scaled(legs.snare, snareDiameter),
        legRadius,
        [0, 120, 240],
      ),
      ...[60, 180, 300].map((turn, index) => {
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
          color: CHROME,
        };
      }),
      ...hiHat.flatMap(({ parts }) => parts),
      roundPart(
        "hiHatStand",
        pole,
        difference(
          difference(lowerHatTop, scaled(crown, hiHatDiameter)),
          sum(pedalHeight, scaled(0.15, pedalLength)),
        ),
        CHROME,
        bore,
      ),
      ...declareStandLegs(
        "hiHatStand",
        hiHatAt,
        standSpread,
        legRadius,
        [0, 90, 270],
      ),
      rodPart(
        "hiHatRod",
        spike,
        { ...hiHatAt, y: sum(pedalHeight, scaled(0.025, pedalLength)) },
        { ...hiHatAt, y: sum(hiHatHeight, scaled(3, standDiameter)) },
        CHROME,
        false,
      ),
      ...cymbals.flatMap(({ parts }) => parts),
      ...hung.flatMap(({ id, at, y, turns }) => [
        rodPart<Dimension>(
          `${id}Stand`,
          pole,
          { ...at, y: scaled(0.6, standSpread) },
          { ...at, y: difference(y, felt) },
          CHROME,
          false,
        ),
        ...declareStandLegs<Dimension>(
          `${id}Stand`,
          at,
          standSpread,
          legRadius,
          turns,
        ),
        roundPart<Dimension>(
          `${id}Felt`,
          scaled(2, pole),
          felt,
          FELT,
          bore,
        ),
        rodPart<Dimension>(
          `${id}Spike`,
          spike,
          { ...at, y: difference(y, felt) },
          { ...at, y: sum(y, scaled(2.5, standDiameter)) },
          CHROME,
          false,
        ),
      ]),
      ...nuts.map(({ id }) =>
        roundPart<Dimension>(`${id}Nut`, pole, pole, CHROME, spike),
      ),
      ...pedals.flatMap(({ parts }) => parts),
      ...([1, -1] as const).map((side) =>
        rodPart<Dimension>(
          side === 1 ? "kickPostLeft" : "kickPostRight",
          kickRadius,
          { x: axleEnd(side), y: kickRadius, z: axle.z },
          { x: axleEnd(side), ...axle },
          "#8a8f96",
          true,
        ),
      ),
      rodPart(
        "kickAxle",
        scaled(0.6, kickRadius),
        { x: axleEnd(-1), ...axle },
        { x: axleEnd(1), ...axle },
        "#8a8f96",
        false,
      ),
      roundPart("beaterRod", scaled(0.5, kickRadius), beaterLength, CHROME),
      {
        id: "beaterHead",
        shape: { type: "sphere", radius: beaterRadius },
        color: "#e8e4d6",
      },
    ],
    connections: [
      placeAt("throneSeat", { ...throneAt, y: seatBottom }),
      ...drums.flatMap(({ connections }) => connections),
      ...hiHat.flatMap(({ connections }) => connections),
      placeAt("hiHatStand", {
        ...hiHatAt,
        y: sum(pedalHeight, scaled(0.15, pedalLength)),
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
        follows: { type: "ratio", id: "kickPedal", ratio: strike.gearing },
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
        follows: { type: "stroke", id: "hiHatPedal" },
        carries: ["hiHat", "hiHatBell", "hiHatNut", "hiHatRod"],
        rides: null,
      },
      ...hung.map(({ id, at, y, tilt }) => ({
        // @todo No joint returns to rest by itself. Once one can, gravity levels a
        // struck cymbal again.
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
        kind: "surface",
        at: { part: "throneSeat", align: { y: "max" }, facing: UP },
        width: throneDiameter,
        depth: throneDiameter,
      },
      {
        id: "bassDrum",
        kind: "surface",
        direction: "normal",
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
        kind: "surface" as const,
        direction: "normal" as const,
        at: { part: `${id}Head`, align: { y: "max" as const }, facing: UP },
        width: diameter,
        depth: diameter,
      })),
      {
        id: "hiHat",
        kind: "surface",
        direction: "normal",
        at: bow("hiHat", hiHatDiameter),
        rides: "hiHatRod",
        width: scaled(0.36, hiHatDiameter),
        depth: scaled(0.36, hiHatDiameter),
      },
      ...hung.map(({ id, tilt }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: bow(id, cymbalDiameter),
        rides: tilt,
        width: scaled(0.36, cymbalDiameter),
        depth: scaled(0.36, cymbalDiameter),
      })),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
