import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { keyBladeOutline } from "../device-parts/keyBladeOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { KEY_RING_UNITS } from "./KEY_RING_UNITS";

type Dimension = AutoMovieArchetypeKeyRing.Dimension;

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
  const swingTravel = quantity<Dimension>("swingTravel");
  const ringRadius = scaled(0.5, ringDiameter);
  const hole = scaled(0.17, keyWidth);
  const holeX = scaled(-0.25, keyWidth);
  /** The hole's edge that hangs on the wire, on the key's own middle line. */
  const hangs = difference(holeX, hole);
  const bladeLength = difference(keyLength, scaled(0.96, keyWidth));
  const keyStep = quantity<Dimension>("keyStep");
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
      [
        {
          terms: { keyLength: 1, keyWidth: -1.5 },
          minimum: 0,
          reason: "The blade reaches out of the bow.",
        },
        {
          terms: { keyWidth: 0.34, wireDiameter: -1.2 },
          minimum: 0,
          reason: "The wire passes the hole of each bow.",
        },
        // @todo Waits for the engine's statement that two parts stay clear of
        // one another in every position of their joints. Then it replaces the
        // row on the room between two keys, which sees them at rest only.
        ...(count > 1
          ? [
              {
                terms: { keyStep: count },
                maximum: 360,
                reason: "The keys share one turn of the ring.",
              },
              {
                terms: { keyRoom: 2, keyEdge: -1 },
                minimum: 0,
                reason: "The keys hang side by side on the wire.",
              },
            ]
          : []),
      ],
      undefined,
      {
        // Two keys are closest at the end of the bow inside the ring.
        keyRoot: difference(
          difference(ringRadius, scaled(0.55, wireDiameter)),
          scaled(0.08, keyWidth),
        ),
        keyHalfStep: scaled(0.5, keyStep),
        keyLean: difference<Dimension>(90, scaled(0.5, keyStep)),
        keyRoom: { type: "projection", length: "keyRoot", angle: "keyLean" },
        keyEdge: {
          type: "projection",
          length: "keyThickness",
          angle: "keyHalfStep",
        },
      },
    ),
    stands: true,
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
          roundedOutline(keyWidth, keyWidth, scaled(0.35, keyWidth)),
          keyThickness,
          "#c8a24a",
          [circleOutline(hole, { x: holeX, y: 0 })],
        ),
        extrudedPart<Dimension>(
          `key${index}Blade`,
          keyBladeOutline(bladeLength, scaled(0.36, keyWidth)),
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
              offset: { x: difference(hangs, scaled(0.46, keyWidth)) },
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
      carries: [`key${index}Bow`, `key${index}Blade`],
      rides: null,
    })),
    sites: [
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
        id: "keyBow",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "key0Bow",
          offset: { x: sum(holeX, scaled(0.42, keyWidth)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "key0",
        grip: "precision",
        aperture: keyThickness,
        length: scaled(0.5, keyWidth),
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
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
