import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, chamferedXZ, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { GAMEPAD_UNITS } from "./GAMEPAD_UNITS";

type Dimension = AutoMovieArchetypeGamepad.Dimension;

/** Tilt of each analog stick either way, degrees; authored, not measured. */
const TILT = 20;

/**
 * A dual-handle controller lying flat, its triggers toward `+Z` and its
 * handles running back toward the player.
 */
export function createGamepadArchetype(
  params: AutoMovieArchetypeGamepad.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGamepad.Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const bodyDepth = { dimension: "bodyDepth" } as const;
  const bodyHeight = { dimension: "bodyHeight" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const gripLength = { dimension: "gripLength" } as const;
  const stickDiameter = { dimension: "stickDiameter" } as const;
  const stickHeight = { dimension: "stickHeight" } as const;
  const stickSpread = { dimension: "stickSpread" } as const;
  const dPadSize = { dimension: "dPadSize" } as const;
  const buttonDiameter = { dimension: "buttonDiameter" } as const;
  const controlSpread = { dimension: "controlSpread" } as const;
  const triggerWidth = { dimension: "triggerWidth" } as const;
  const triggerTravel = { dimension: "triggerTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const halfDepth = mul(0.5, bodyDepth);
  const gripX = mul(0.5, sub(width, gripDiameter));
  const gripStartZ = sub(mul(0.5, gripDiameter), halfDepth);
  const gripEndZ = sub(sub(0, halfDepth), gripLength);
  const stickZ = mul(-0.2, bodyDepth);
  const padZ = mul(0.15, bodyDepth);
  const shaftRadius = mul(0.25, stickDiameter);
  const capBottom = add(bodyHeight, stickHeight);
  const buttonOffsets = [
    { id: "buttonNorth", x: 0, z: 1.1 },
    { id: "buttonSouth", x: 0, z: -1.1 },
    { id: "buttonEast", x: -1.1, z: 0 },
    { id: "buttonWest", x: 1.1, z: 0 },
  ] as const;
  const sticks = [
    { side: "left", x: mul(0.5, stickSpread) },
    { side: "right", x: mul(-0.5, stickSpread) },
  ] as const;
  const triggers = [
    { side: "left", x: sub(mul(0.5, width), triggerWidth) },
    { side: "right", x: sub(triggerWidth, mul(0.5, width)) },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "gamepad",
    name: "game controller",
    draw: authoredDraw<Dimension>("gamepad", GAMEPAD_UNITS, params, seed, [
      {
        terms: { width: 1, stickSpread: -1, stickDiameter: -1 },
        minimum: 0,
        reason: "The sticks stand on the body.",
      },
      {
        terms: { controlSpread: 2, dPadSize: -1, buttonDiameter: -4 },
        minimum: 0,
        reason: "The d-pad and the buttons stand apart.",
      },
    ]),
    stands: true,
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ<Dimension>(width, bodyDepth, 0),
            chamferedXZ<Dimension>(mul(0.9, width), mul(0.9, bodyDepth), bodyHeight),
          ],
        },
        color: "#2b2d31",
      },
      ...sticks.map(({ side, x }) => ({
        id: `${side}Handle`,
        shape: {
          type: "strut" as const,
          radius: mul<Dimension>(0.5, gripDiameter),
          from: { part: null, offset: { x: side === "left" ? gripX : sub(0, gripX), y: mul(0.5, bodyHeight), z: gripStartZ } },
          to: { part: null, offset: { x, y: 0, z: gripEndZ } },
          round: true,
        },
        color: "#25272b",
      })),
      ...sticks.flatMap(({ side }) => [
        {
          id: `${side}Gimbal`,
          shape: { type: "sphere" as const, radius: shaftRadius },
          color: "#15161a",
        },
        roundPart<Dimension>(`${side}Shaft`, shaftRadius, stickHeight, "#15161a"),
        roundPart<Dimension>(`${side}Cap`, mul(0.5, stickDiameter), mul(0.25, stickHeight), "#44474e"),
      ]),
      boxPart<Dimension>("dPadAcross", dPadSize, mul(0.1, bodyHeight), mul(0.3, dPadSize), "#111216"),
      boxPart<Dimension>("dPadAlong", mul(0.3, dPadSize), mul(0.12, bodyHeight), dPadSize, "#111216"),
      ...buttonOffsets.map(({ id }) =>
        roundPart<Dimension>(id, mul(0.5, buttonDiameter), mul(0.12, bodyHeight), "#b8433d"),
      ),
      ...triggers.map(({ side }) =>
        boxPart<Dimension>(`${side}TriggerBar`, triggerWidth, mul(0.5, bodyHeight), mul(0.4, triggerWidth), "#55595f"),
      ),
    ],
    connections: [
      ...sticks.flatMap(({ side, x }) => [
        placeAt<Dimension>(`${side}Gimbal`, { x, y: bodyHeight, z: stickZ }),
        placeAt<Dimension>(`${side}Shaft`, { x, y: bodyHeight, z: stickZ }, { y: "min" }),
        placeAt<Dimension>(`${side}Cap`, { x, y: capBottom, z: stickZ }, { y: "min" }),
      ]),
      placeAt<Dimension>("dPadAcross", { x: controlSpread, y: bodyHeight, z: padZ }, { y: "min" }),
      placeAt<Dimension>("dPadAlong", { x: controlSpread, y: bodyHeight, z: padZ }, { y: "min" }),
      ...buttonOffsets.map(({ id, x, z }) =>
        placeAt<Dimension>(
          id,
          {
            x: add(sub(0, controlSpread), mul(x, buttonDiameter)),
            y: bodyHeight,
            z: add(padZ, mul(z, buttonDiameter)),
          },
          { y: "min" },
        ),
      ),
      ...triggers.map(({ side, x }) =>
        placeAt<Dimension>(`${side}TriggerBar`, { x, y: mul(0.5, bodyHeight), z: halfDepth }, { z: "min" }),
      ),
    ],
    joints: [
      ...sticks.flatMap(({ side }) => [
        {
          id: `${side}StickPitch` as const,
          kind: "hinge" as const,
          at: {
            part: `${side}Gimbal`,
            axes: "model" as const,
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          travel: TILT,
          reverse: TILT,
          carries: [`${side}Gimbal`],
          rides: null,
        },
        {
          id: `${side}StickRoll` as const,
          kind: "hinge" as const,
          at: {
            part: `${side}Gimbal`,
            axes: "model" as const,
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          travel: TILT,
          reverse: TILT,
          carries: [`${side}Shaft`, `${side}Cap`],
          rides: `${side}StickPitch` as const,
        },
      ]),
      ...triggers.map(({ side }) => ({
        id: `${side}Trigger` as const,
        kind: "trigger" as const,
        at: {
          part: `${side}TriggerBar`,
          align: { z: "max" as const },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: triggerTravel,
        carries: [`${side}TriggerBar`],
        rides: null,
      })),
    ],
    sites: [
      ...sticks.flatMap(({ side }) => [
        {
          id: `${side}Grip` as const,
          kind: "handle" as const,
          symmetry: "round" as const,
          at: {
            part: `${side}Handle`,
            facing: { out: { x: 0, y: 1, z: 0 }, along: "y" as const },
            axes: "model" as const,
          },
          grip: "power" as const,
          aperture: gripDiameter,
          length: mul<Dimension>(0.8, gripLength),
        },
        {
          id: `${side}Stick` as const,
          kind: "surface" as const,
          direction: "normal" as const,
          at: {
            part: `${side}Cap`,
            align: { y: "max" as const },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          width: stickDiameter,
          depth: stickDiameter,
        },
      ]),
      {
        id: "dPad",
        kind: "surface",
        direction: "normal",
        at: {
          part: "dPadAlong",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: dPadSize,
        depth: dPadSize,
      },
      {
        id: "faceButtons",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "max" },
          offset: { x: sub(0, controlSpread), z: padZ },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(3.2, buttonDiameter),
        depth: mul(3.2, buttonDiameter),
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
