import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { keyBladeOutline } from "../device-parts/keyBladeOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { KEY_RING_COLORS } from "./KEY_RING_COLORS";
import { KEY_RING_UNITS } from "./KEY_RING_UNITS";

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
  const painted = { ...KEY_RING_COLORS, ...params.colors };
  const ringDiameter = quantity<Dimension>("ringDiameter");
  const root = quantity<Dimension>("bladeRoot");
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
  const bladeRoot = difference(bowEnd, root);
  const bladeLength = sum(difference(keyLength, bowLength), root);
  const { keyCount: count, ...fixed } = params;
  const keys = {
    name: "keyCount", value: count, least: 1, most: MOST_COPIES,
    reason: "A bunch has at least one key.",
  };
  const index = "{key}";
  const parent = {
    part: "ring",
    turn: { y: scaled<Scoped>(difference<Scoped>({ dimension: index }, scaled<never>(0.5, difference<never>(count, 1))), keyStep) },
    reach: {
      z: difference(
        ringRadius,
        sum(scaled(0.5, wireDiameter), quantity<Dimension>("play")),
      ),
    },
  };
  const facing = {
    out: { x: 0, y: -1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  };
  const apart = (next: string) => ({
    type: "apart" as const,
    things: keyParts(index),
    from: keyParts(next),
  });
  const draw = authoredDraw<Dimension>(
    "keyRing",
    KEY_RING_UNITS,
    fixed,
    seed,
    // Every row divides one length or orders the widths along one key.
    [
      {
        terms: { keyLength: 1, bowLength: -1 },
        minimum: 0,
        reason: "The blade reaches out of the bow.",
      },
      {
        terms: { bowLength: 1, cornerRadius: -2 },
        minimum: 0,
        reason: "The bow is long enough for its round corners.",
      },
      {
        terms: { keyWidth: 1, cornerRadius: -2 },
        minimum: 0,
        reason: "The bow is wide enough for its round corners.",
      },
      {
        terms: { bowLength: 1, holeSetback: -1, holeDiameter: -1 },
        minimum: 0,
        reason: "The bow closes round its hole.",
      },
      {
        terms: { keyWidth: 1, holeDiameter: -1 },
        minimum: 0,
        reason: "The bow closes round its hole.",
      },
      {
        terms: { holeDiameter: 1, wireDiameter: -1, play: -1 },
        minimum: 0,
        reason: "The wire passes the hole of each bow.",
      },
      ...(count > 1
        ? [
            {
              requires: [keys],
              terms: { keyStep: count },
              maximum: 360,
              reason: "The keys share one turn of the ring.",
            },
          ]
        : []),
    ],
    undefined,
    // Estimates, which stand until the author states the sizes.
    {
      bowLength: scaled(1, keyWidth),
      holeDiameter: scaled(0.34, keyWidth),
      holeSetback: scaled(0.08, keyWidth),
      bladeWidth: scaled(0.36, keyWidth),
      bladeRoot: scaled(0.04, keyWidth),
      cornerRadius: scaled(0.35, keyWidth),
      play: scaled(0.05, wireDiameter),
    },
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keyRing",
    name: "key ring",
    draw,
    stands: true,
    parts: [
      {
        id: "ring",
        shape: {
          type: "torus",
          radius: ringRadius,
          tube: scaled(0.5, wireDiameter),
        },
        color: painted.ring,
      },
    ],
    connections: [{ parent: { part: null, turn: { x: 90 } }, child: { part: "ring" } }],
    groups: [{
      index: "key",
      count: keys,
      beforeLast: { relations: [apart("{key.next}")] },
      ...(count > 2 && { atLast: { relations: [apart("{key.first}")] } }),
      each: {
        parts: [
          extrudedPart<Dimension>(
            `key${index}Bow`,
            roundedOutline(bowLength, keyWidth, quantity("cornerRadius")),
            keyThickness,
            painted.bow,
            [circleOutline(hole, { x: holeX, y: 0 })],
          ),
          extrudedPart<Dimension>(
            `key${index}Blade`,
            keyBladeOutline(
              bladeLength,
              quantity<Dimension>("bladeWidth"),
              params.blade,
            ),
            keyThickness,
            painted.blade,
          ),
        ],
        connections: [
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
        ],
        joints: [{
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
        }],
        fits: [{ parts: keyParts(index), depth: root }],
        sites: touching([
          {
            // The solid of the bow between its hole and its shoulder.
            id: `key${index}Bow` as const,
            symmetry: "none" as const,
            at: {
              part: `key${index}Bow`,
              offset: { x: scaled(0.5, sum(holeFar, bowEnd)) },
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
            },
            rides: `key${index}` as const,
            aperture: keyThickness,
            length: difference(bowEnd, holeFar),
          },
          {
            id: `key${index}Blade` as const,
            at: {
              part: `key${index}Blade`,
              offset: { x: bladeLength },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            rides: `key${index}` as const,
          },
        ]),
      },
    }],
    sites: touching([
      {
        id: "ringLoop",
        at: {
          part: "ring",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          axes: "model",
        },
        radius: difference(ringRadius, scaled(0.5, wireDiameter)),
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}

type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = AutoMovieArchetypeKeyRing.Dimension;

/** The two parts of one key. */
const keyParts = (index: string): [string, string] => [
  `key${index}Bow`,
  `key${index}Blade`,
];
