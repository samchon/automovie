import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { declareCymbal } from "./declareCymbal";
import { declareDrum } from "./declareDrum";
import { declareFootPedal } from "./declareFootPedal";
import { declareStandLegs } from "./declareStandLegs";
import { DRUM_UNITS } from "./DRUM_UNITS";

type Dimension = AutoMovieArchetypeDrumKit.Dimension;

const CHROME = "#b9bcc2";
const FELT = "#33363b";

/** Degrees the beater swings for each degree of the kick pedal; authored. */
const BEATER_GEARING = 3.5;

const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

/** A hinge across the drummer's foot, its toe side going down. */
const TOE_DOWN = {
  out: { x: 1, y: 0, z: 0 },
  along: { x: 0, y: 0, z: 1 },
} as const;

/**
 * A seated kit for a right-handed drummer who faces `+Z`: the hi-hat and crash
 * on the drummer's left (`+X`), the ride and floor tom on the right. The bass
 * drum's batter head lies at `Z` zero and the beater strikes it upright.
 */
export function createDrumKitArchetype(
  params: AutoMovieArchetypeDrumKit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDrumKit.Affordance, Dimension> {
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
  const bassAxis = scaled(0.52, bassDiameter);
  const tomBottom = difference(quantity<Dimension>("tomHeight"), tomDepth);
  const tomMiddle = sum(tomBottom, scaled(0.5, tomDepth));
  const drums = [
    declareDrum(
      "bassDrum",
      { diameter: bassDiameter, depth: bassDepth },
      { x: 0, y: bassAxis, z: 0 },
      true,
    ),
    declareDrum(
      "snare",
      { diameter: snareDiameter, depth: snareDepth },
      { ...snareAt, y: snareBottom },
      false,
    ),
    declareDrum(
      "tomHigh",
      { diameter: tomDiameter, depth: tomDepth },
      { ...tomAt, y: tomBottom },
      false,
    ),
    declareDrum(
      "tomFloor",
      { diameter: floorTomDiameter, depth: floorTomDepth },
      { ...floorTomAt, y: floorTomBottom },
      false,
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
    ),
    declareCymbal(
      "hiHatLower",
      hiHatDiameter,
      { ...hiHatAt, y: lowerHatTop },
      bore,
      false,
    ),
  ];
  const hung = [
    {
      id: "rideCymbal",
      at: { x: behind("rideSide"), z: quantity<Dimension>("rideFront") },
      y: quantity<Dimension>("rideHeight"),
      turns: [0, 120, 240],
    },
    {
      id: "crashCymbal",
      at: {
        x: quantity<Dimension>("crashSide"),
        z: quantity<Dimension>("crashFront"),
      },
      y: quantity<Dimension>("crashHeight"),
      turns: [60, 180, 300],
    },
  ] as const;
  const cymbals = hung.map(({ id, at, y }) =>
    declareCymbal(id, cymbalDiameter, { ...at, y }, bore, true),
  );
  const nuts = [
    { id: "hiHat", at: hiHatAt, y: hiHatHeight, diameter: hiHatDiameter },
    ...hung.map(({ id, at, y }) => ({ id, at, y, diameter: cymbalDiameter })),
  ];

  // The beater's axle stands over the pedal's toe, one head's radius behind
  // the skin, so the head touches it when the rod is upright.
  const beaterRadius = scaled(0.09, pedalLength);
  const axle = {
    y: scaled(0.175, bassDiameter),
    z: scaled(-1, beaterRadius),
  };
  const kickAt = { x: 0, z: difference(axle.z, scaled(1.05, pedalLength)) };
  const hiHatPedalAt = {
    x: hiHatAt.x,
    z: difference(hiHatAt.z, scaled(0.9, pedalLength)),
  };
  const pedalSize = { length: pedalLength, height: pedalHeight };
  const pedals = [
    declareFootPedal("kickPedal", pedalSize, kickAt),
    declareFootPedal("hiHatPedal", pedalSize, hiHatPedalAt),
  ];
  const beaterLength = scaled(0.345, bassDiameter);
  const beater = (part: string, reach: typeof beaterLength | 0) => ({
    parent: {
      part: null,
      offset: axle,
      turn: { x: scaled(-BEATER_GEARING, pedalTravel) },
      reach: { y: reach },
    },
    child: { part },
  });
  const axleEnd = (side: 1 | -1) => scaled(0.24 * side, pedalLength);
  const kickRadius = scaled(0.02, pedalLength);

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
        offset: { y: bassAxis, z: scaled(0.8, bassDepth) },
        turn: { z: 45 * side },
        reach: { y: scaled(-0.5, bassDiameter) },
      },
      to: {
        part: null,
        offset: {
          x: scaled(0.55 * side, bassDiameter),
          y: legRadius,
          z: scaled(0.8, bassDepth),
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
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "drumKit",
    name: "drum kit",
    draw: authoredDraw<Dimension>("drumKit", DRUM_UNITS, params, seed, [
      // @todo The compiler cannot refuse sizes at which declared parts meet.
      // A relation that keeps the pieces clear of one another replaces these sums.
      {
        terms: { throneHeight: 1, throneDiameter: -0.7 },
        minimum: 0,
        reason: "The throne's legs leave its column below the seat.",
      },
      {
        terms: { snareHeight: 1, snareDepth: -1, snareDiameter: -0.45 },
        minimum: 0,
        reason: "The snare drum stands above its legs.",
      },
      {
        terms: { snareHeight: 1, floorTomDepth: -1, floorTomDiameter: -0.05 },
        minimum: 0,
        reason: "The floor tom stands above the floor.",
      },
      {
        terms: { snareBack: 1, snareDiameter: -0.52, bassDepth: -0.02 },
        minimum: 0,
        reason: "The snare drum stands clear of the bass drum.",
      },
      {
        terms: { floorTomBack: 1, floorTomDiameter: -0.52, bassDepth: -0.02 },
        minimum: 0,
        reason: "The floor tom stands clear of the bass drum.",
      },
      {
        terms: { floorTomSide: 1, floorTomDiameter: -0.52, pedalLength: -0.26 },
        minimum: 0,
        reason: "The floor tom stands clear of the kick pedal.",
      },
      {
        terms: { hiHatHeight: 1, hiHatGap: -1, hiHatDiameter: -0.05, snareHeight: -1 },
        minimum: 0,
        reason: "The hi-hat hangs above the snare drum.",
      },
      {
        terms: { crashHeight: 1, tomHeight: -1, tomDiameter: -0.05 },
        minimum: 0,
        reason: "The crash cymbal hangs above the high tom.",
      },
      {
        terms: { throneBack: 1, pedalLength: -1.28, throneDiameter: -0.5 },
        minimum: 0,
        reason: "The throne stands behind the kick pedal.",
      },
      {
        terms: { bassDiameter: 0.175, pedalHeight: -1, pedalLength: -0.045 },
        minimum: 0,
        reason: "The beater's axle stands above the pedal.",
      },
      {
        terms: { pedalHeight: 1, pedalLength: -0.24 },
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
        scaled(0.5, throneDiameter),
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
        scaled(0.45, snareDiameter),
        legRadius,
        [0, 120, 240],
      ),
      ...[60, 180, 300].map((turn, index) => {
        const foot = (y: typeof pole | typeof floorTomBottom) => ({
          part: null,
          offset: { ...floorTomAt, y },
          turn: { y: turn },
          reach: { z: sum(scaled(0.52, floorTomDiameter), pole) },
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
          difference(lowerHatTop, scaled(0.05, hiHatDiameter)),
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
      ...nuts.map(({ id, at, y, diameter }) =>
        placeAt<Dimension>(`${id}Nut`, {
          ...at,
          y: sum(y, scaled(0.05, diameter)),
        }),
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
        follows: { type: "ratio", id: "kickPedal", ratio: BEATER_GEARING },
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
    ],
    sites: [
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
      ...(["rideCymbal", "crashCymbal"] as const).map((id) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: bow(id, cymbalDiameter),
        width: scaled(0.36, cymbalDiameter),
        depth: scaled(0.36, cymbalDiameter),
      })),
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
