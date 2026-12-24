import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { keyBladeOutline } from "../device-parts/keyBladeOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { KEY_RING_UNITS } from "./KEY_RING_UNITS";

type Dimension = AutoMovieArchetypeKeyRing.Dimension;

/** Radius of a bow's round corners, as a share of the key's width. */
const CORNER: number = 0.35;

/** How far a blade runs into its bow, as a share of the key's width. */
const ROOT: number = 0.04;

/** The two parts of one key. */
const keyParts = (index: number): [string, string] => [
  `key${index}Bow`,
  `key${index}Blade`,
];

/**
 * A split ring held up in the X and Y plane, its wire passing the bow of every
 * key. The keys fan out from its lowest point, each square to the wire, and
 * swing about it. The lowest key's tip lies at height zero. The ring hangs
 * there from what holds it and does not balance on its keys.
 */
export function createKeyRingArchetype(
  params: AutoMovieArchetypeKeyRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKeyRing.Affordance, Dimension> {
  const ringDiameter = quantity<Dimension>("ringDiameter");
  const wireDiameter = quantity<Dimension>("wireDiameter");
  const keyLength = quantity<Dimension>("keyLength");
  const keyWidth = quantity<Dimension>("keyWidth");
  const keyThickness = quantity<Dimension>("keyThickness");
  const keyStep = quantity<Dimension>("keyStep");
  const swingTravel = quantity<Dimension>("swingTravel");
  const bowLength = quantity<Dimension>("bowLength");
  const holeDiameter = quantity<Dimension>("holeDiameter");
  const ringRadius = scaled(0.5, ringDiameter);
  const hole = scaled(0.5, holeDiameter);
  const bowEnd = scaled(0.5, bowLength);
  /** The hole's edge that hangs on the wire, on the key's own middle line. */
  const hangs = difference(quantity<Dimension>("holeSetback"), bowEnd);
  const holeX = sum(hangs, hole);
  const holeFar = sum(hangs, holeDiameter);
  const bladeRoot = difference(bowEnd, scaled(ROOT, keyWidth));
  const bladeLength = sum(
    difference(keyLength, bowLength),
    scaled(ROOT, keyWidth),
  );
  const count = params.keyCount;
  const keys = Array.from({ length: count }, (_, index) => index);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keyRing",
    name: "key ring",
    draw: authoredDraw<Dimension>(
      "keyRing",
      KEY_RING_UNITS,
      params,
      seed,
      // Every row divides one length or orders the widths along one key.
      [
        {
          terms: { keyLength: 1, bowLength: -1.5 },
          minimum: 0,
          reason: "The blade reaches out of the bow.",
        },
        {
          terms: { bowLength: 1, keyWidth: -2 * CORNER },
          minimum: 0,
          reason: "The bow is long enough for its round corners.",
        },
        {
          terms: { bowLength: 1, holeSetback: -1, holeDiameter: -1.1 },
          minimum: 0,
          reason: "The bow closes round its hole.",
        },
        {
          terms: { keyWidth: 1, holeDiameter: -1.1 },
          minimum: 0,
          reason: "The bow closes round its hole.",
        },
        {
          terms: { holeDiameter: 1, wireDiameter: -1.2 },
          minimum: 0,
          reason: "The wire passes the hole of each bow.",
        },
        ...(count > 1
          ? [
              {
                terms: { keyStep: count },
                maximum: 360,
                reason: "The keys share one turn of the ring.",
              },
            ]
          : []),
      ],
      undefined,
      openLaws<Dimension>(params, {
        bowLength: scaled(1, keyWidth),
        holeDiameter: scaled(0.34, keyWidth),
        holeSetback: scaled(0.08, keyWidth),
        bladeWidth: scaled(0.36, keyWidth),
      }),
    ),
    stands: true,
    // Each key keeps clear of the next, the last one of the first too.
    relations: keys
      .filter((index) => index + 1 < count || count > 2)
      .map((index) => ({
        type: "apart" as const,
        things: keyParts(index),
        from: keyParts((index + 1) % count),
      })),
    parts: [
      {
        id: "ring",
        shape: {
          type: "torus",
          radius: ringRadius,
          tube: scaled(0.5, wireDiameter),
          segments: 40,
        },
        color: "#b9bcc2",
      },
      ...keys.flatMap((index) => [
        extrudedPart<Dimension>(
          `key${index}Bow`,
          roundedOutline(bowLength, keyWidth, scaled(CORNER, keyWidth)),
          keyThickness,
          "#c8a24a",
          [circleOutline(hole, { x: holeX, y: 0 })],
        ),
        extrudedPart<Dimension>(
          `key${index}Blade`,
          keyBladeOutline(bladeLength, quantity<Dimension>("bladeWidth")),
          keyThickness,
          "#b9bcc2",
        ),
      ]),
    ],
    connections: [
      { parent: { part: null, turn: { x: 90 } }, child: { part: "ring" } },
      ...keys.flatMap((index) => {
        const parent = {
          part: "ring",
          turn: { y: scaled(index - (count - 1) / 2, keyStep) },
          // A twentieth of the wire's girth stays free between wire and hole.
          reach: { z: difference(ringRadius, scaled(0.55, wireDiameter)) },
        };
        const facing = {
          out: { x: 0, y: -1, z: 0 },
          along: { x: 0, y: 0, z: 1 },
        };
        return [
          {
            parent,
            child: { part: `key${index}Bow`, offset: { x: hangs }, facing },
          },
          {
            parent,
            child: {
              part: `key${index}Blade`,
              offset: { x: difference(hangs, bladeRoot) },
              facing,
            },
          },
        ];
      }),
    ],
    joints: keys.map((index) => ({
      id: `key${index}` as const,
      kind: "hinge" as const,
      at: {
        part: `key${index}Bow`,
        offset: { x: hangs },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel: swingTravel,
      reverse: swingTravel,
      carries: keyParts(index),
      rides: null,
    })),
    sites: touching([
      {
        id: "ringLoop",
        kind: "circular-aperture",
        at: {
          part: "ring",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          axes: "model",
        },
        radius: difference(ringRadius, scaled(0.5, wireDiameter)),
      },
      {
        // The solid of the bow between its hole and its shoulder.
        id: "keyBow",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "key0Bow",
          offset: { x: scaled(0.5, sum(holeFar, bowEnd)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "key0",
        grip: "precision",
        aperture: keyThickness,
        length: difference(bowEnd, holeFar),
      },
      {
        id: "keyBlade",
        kind: "socket",
        direction: "along",
        at: {
          part: "key0Blade",
          offset: { x: bladeLength },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: "key0",
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
