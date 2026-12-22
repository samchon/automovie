import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { mul, sub } from "../hobby-geometry/hobbyGeometry";
import { KEY_RING_UNITS } from "./KEY_RING_UNITS";

type Dimension = AutoMovieArchetypeKeyRing.Dimension;

/** Swing of a hanging key either way about the ring, degrees; authored. */
const SWING = 60;

/**
 * A split ring standing in the X and Y plane with flat keys hanging side by side
 * from its lowest point, each swinging about the ring.
 */
export function createKeyRingArchetype(
  params: AutoMovieArchetypeKeyRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKeyRing.Affordance, Dimension> {
  const ringDiameter = { dimension: "ringDiameter" } as const;
  const wireDiameter = { dimension: "wireDiameter" } as const;
  const keyLength = { dimension: "keyLength" } as const;
  const keyWidth = { dimension: "keyWidth" } as const;
  const keyThickness = { dimension: "keyThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const ringRadius = mul(0.5, ringDiameter);
  const bowTop = sub(0, ringRadius);
  const bowBottom = sub(bowTop, keyWidth);
  const blade = sub(keyLength, keyWidth);
  const keys = Array.from({ length: params.keyCount }, (_, index) => index);
  const keyZ = (index: number) =>
    mul<Dimension>(1.5 * (index - (params.keyCount - 1) / 2), keyThickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keyRing",
    name: "key ring",
    draw: authoredDraw<Dimension>("keyRing", KEY_RING_UNITS, params, seed, [
      {
        terms: { keyLength: 1, keyWidth: -1 },
        minimum: 0,
        reason: "The blade lies below the bow.",
      },
    ]),
    stands: true,
    parts: [
      {
        id: "ring",
        shape: { type: "torus", radius: ringRadius, tube: mul(0.5, wireDiameter), segments: 40 },
        color: "#b9bcc2",
      },
      ...keys.flatMap((index) => [
        boxPart<Dimension>(`key${index}Bow`, keyWidth, keyWidth, keyThickness, "#c8a24a"),
        boxPart<Dimension>(`key${index}Blade`, mul(0.35, keyWidth), blade, keyThickness, "#b9bcc2"),
      ]),
    ],
    connections: [
      { parent: { part: null, turn: { x: 90 } }, child: { part: "ring" } },
      ...keys.flatMap((index) => [
        {
          parent: { part: null, offset: { y: bowTop, z: keyZ(index) } },
          child: { part: `key${index}Bow`, align: { y: "max" as const } },
        },
        {
          parent: { part: null, offset: { y: bowBottom, z: keyZ(index) } },
          child: { part: `key${index}Blade`, align: { y: "max" as const } },
        },
      ]),
    ],
    joints: keys.map((index) => ({
      id: `key${index}` as const,
      kind: "hinge" as const,
      at: {
        part: null,
        offset: { y: bowTop, z: keyZ(index) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel: SWING,
      reverse: SWING,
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
        radius: sub(ringRadius, mul(0.5, wireDiameter)),
      },
      {
        id: "keyBow",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "key0Bow",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          axes: "model",
        },
        grip: "precision",
        aperture: keyThickness,
        length: keyWidth,
      },
      {
        id: "keyBlade",
        kind: "socket",
        direction: "along",
        at: {
          part: "key0Blade",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          axes: "model",
        },
      },
    ],
    physics: { mass, material: "steel" },
  };
}
