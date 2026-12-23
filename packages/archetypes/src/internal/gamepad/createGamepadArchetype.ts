import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { GAMEPAD_UNITS } from "./GAMEPAD_UNITS";

type Dimension = AutoMovieArchetypeGamepad.Dimension;

const SIDES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/** The cross's four arms, by the way each points. */
const ARMS = [
  { id: "dPadUp", x: 0, z: 1 },
  { id: "dPadDown", x: 0, z: -1 },
  { id: "dPadLeft", x: 1, z: 0 },
  { id: "dPadRight", x: -1, z: 0 },
] as const;

/** The four face buttons, by the way each lies from their middle. */
const BUTTONS = [
  { id: "buttonNorth", x: 0, z: 1 },
  { id: "buttonSouth", x: 0, z: -1 },
  { id: "buttonWest", x: 1, z: 0 },
  { id: "buttonEast", x: -1, z: 0 },
] as const;

const UP = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } } as const;

/**
 * A dual-handle controller lying flat, its triggers toward `+Z` and its
 * handles running back toward the player.
 */
export function createGamepadArchetype(
  params: AutoMovieArchetypeGamepad.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGamepad.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const bodyDepth = quantity<Dimension>("bodyDepth");
  const bodyHeight = quantity<Dimension>("bodyHeight");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const gripLength = quantity<Dimension>("gripLength");
  const stickDiameter = quantity<Dimension>("stickDiameter");
  const stickHeight = quantity<Dimension>("stickHeight");
  const stickSpread = quantity<Dimension>("stickSpread");
  const stickTilt = quantity<Dimension>("stickTilt");
  const dPadSize = quantity<Dimension>("dPadSize");
  const buttonDiameter = quantity<Dimension>("buttonDiameter");
  const buttonTravel = quantity<Dimension>("buttonTravel");
  const controlSpread = quantity<Dimension>("controlSpread");
  const triggerWidth = quantity<Dimension>("triggerWidth");
  const triggerLength = quantity<Dimension>("triggerLength");

  const gripRadius = scaled(0.5, gripDiameter);
  const gripX = scaled(0.5, difference(width, gripDiameter));
  const stickZ = scaled(-0.2, bodyDepth);
  const padZ = scaled(0.15, bodyDepth);
  const shaftRadius = scaled(0.25, stickDiameter);
  const keyHeight = scaled(0.12, bodyHeight);
  const triggerRoot = scaled(0.44, bodyDepth);
  const triggerX = (sign: 1 | -1) =>
    scaled(sign, difference(scaled(0.5, width), triggerWidth));
  const shell = (y: 0 | 0.25 | 0.8 | 1, share: number) =>
    chamferedSection<Dimension>(
      "xz",
      scaled(y, bodyHeight),
      scaled(0.5 * share, width),
      scaled(0.5 * share, bodyDepth),
      scaled(0.25 * share, bodyDepth),
    );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "gamepad",
    name: "game controller",
    // @todo Waits for the engine's statement that two parts stay clear of one
    // another in every position of their joints. Then it replaces the rows
    // that say "clear", "apart" and "above".
    draw: authoredDraw<Dimension>("gamepad", GAMEPAD_UNITS, params, seed, [
      {
        terms: { width: 0.9, stickSpread: -1, stickDiameter: -1 },
        minimum: 0,
        reason: "The sticks stand on the body.",
      },
      {
        terms: { width: 0.45, controlSpread: -1, dPadSize: -0.5 },
        minimum: 0,
        reason: "The d-pad lies on the body.",
      },
      {
        terms: { width: 0.45, controlSpread: -1, buttonDiameter: -1.6 },
        minimum: 0,
        reason: "The face buttons lie on the body.",
      },
      {
        terms: { controlSpread: 2, dPadSize: -0.5, buttonDiameter: -1.6 },
        minimum: 0,
        reason: "The d-pad and the buttons stand apart.",
      },
      {
        // A circle round the cross passes the corners of its arms.
        terms: { controlGap: 1, dPadSize: -0.522, stickDiameter: -0.5 },
        minimum: 0,
        reason: "The left stick stands clear of the d-pad.",
      },
      {
        terms: { controlGap: 1, buttonDiameter: -1.6, stickDiameter: -0.5 },
        minimum: 0,
        reason: "The right stick stands clear of the buttons.",
      },
      {
        terms: { bodyHeight: 0.12, buttonTravel: -1 },
        minimum: 0,
        reason: "A pressed button stays proud of the body.",
      },
      {
        terms: { stickRise: 1, stickDip: -0.5, bodyHeight: -0.12 },
        minimum: 0,
        reason: "A tilted stick's cap stays above the keys.",
      },
      {
        terms: { width: 0.5, triggerWidth: -1.5 },
        minimum: 0,
        reason: "The two triggers stand side by side.",
      },
    ], undefined, {
      controlAcross: difference(controlSpread, scaled(0.5, stickSpread)),
      controlAlong: scaled(0.35, bodyDepth),
      controlGap: {
        type: "distance",
        offsets: ["controlAcross", "controlAlong"],
      },
      stickRise: {
        type: "projection",
        length: "stickHeight",
        angle: "stickTilt",
      },
      stickLean: difference<Dimension>(90, stickTilt),
      stickDip: {
        type: "projection",
        length: "stickDiameter",
        angle: "stickLean",
      },
    }),
    stands: true,
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [shell(0, 0.9), shell(0.25, 1), shell(0.8, 1), shell(1, 0.9)],
        },
        color: "#2b2d31",
      },
      ...SIDES.map(({ side, sign }) =>
        rodPart<Dimension>(
          `${side}Handle`,
          gripRadius,
          {
            x: scaled(0.9 * sign, gripX),
            y: gripRadius,
            z: difference(gripRadius, scaled(0.5, bodyDepth)),
          },
          {
            x: scaled(sign, gripX),
            y: gripRadius,
            z: scaled(-1, sum(scaled(0.5, bodyDepth), gripLength)),
          },
          "#25272b",
          true,
        ),
      ),
      ...SIDES.flatMap(({ side }) => [
        {
          id: `${side}Gimbal`,
          shape: { type: "sphere" as const, radius: shaftRadius },
          color: "#15161a",
        },
        roundPart<Dimension>(
          `${side}Shaft`,
          scaled(0.8, shaftRadius),
          stickHeight,
          "#15161a",
        ),
        roundPart<Dimension>(
          `${side}Cap`,
          scaled(0.5, stickDiameter),
          scaled(0.25, stickHeight),
          "#44474e",
        ),
      ]),
      bevelledBlock<Dimension>(
        "dPadHub",
        {
          x: scaled(0.3, dPadSize),
          y: scaled(0.08, bodyHeight),
          z: scaled(0.3, dPadSize),
        },
        scaled(0.01, bodyHeight),
        "#111216",
      ),
      ...ARMS.map(({ id, x }) =>
        bevelledBlock<Dimension>(
          `${id}Key`,
          {
            x: scaled(x === 0 ? 0.3 : 0.34, dPadSize),
            y: keyHeight,
            z: scaled(x === 0 ? 0.34 : 0.3, dPadSize),
          },
          scaled(0.02, bodyHeight),
          "#1b1c21",
        ),
      ),
      ...BUTTONS.map(({ id }) =>
        roundPart<Dimension>(
          `${id}Cap`,
          scaled(0.5, buttonDiameter),
          keyHeight,
          "#b8433d",
        ),
      ),
      ...SIDES.map(({ side, sign }) => ({
        id: `${side}TriggerLever`,
        shape: {
          type: "loft" as const,
          outer: [
            { z: triggerRoot, half: 0.12, middle: 0.6 },
            {
              z: sum(triggerRoot, scaled(0.6, triggerLength)),
              half: 0.18,
              middle: 0.56,
            },
            { z: sum(triggerRoot, triggerLength), half: 0.12, middle: 0.46 },
          ].map(({ z, half, middle }) =>
            chamferedSection<Dimension>(
              "xy",
              z,
              scaled(0.5, triggerWidth),
              scaled(half, bodyHeight),
              scaled(0.05, bodyHeight),
              { x: triggerX(sign), other: scaled(middle, bodyHeight) },
            ),
          ),
        },
        color: "#55595f",
      })),
    ],
    connections: [
      ...SIDES.flatMap(({ side, sign }) => {
        const x = scaled(0.5 * sign, stickSpread);
        return [
          placeAt<Dimension>(`${side}Gimbal`, { x, y: bodyHeight, z: stickZ }),
          placeAt<Dimension>(`${side}Shaft`, { x, y: bodyHeight, z: stickZ }),
          placeAt<Dimension>(`${side}Cap`, {
            x,
            y: sum(bodyHeight, stickHeight),
            z: stickZ,
          }),
        ];
      }),
      placeAt<Dimension>(
        "dPadHub",
        { x: controlSpread, y: bodyHeight, z: padZ },
        { y: "min" },
      ),
      ...ARMS.map(({ id, x, z }) =>
        placeAt<Dimension>(
          `${id}Key`,
          {
            x: sum(controlSpread, scaled(0.33 * x, dPadSize)),
            y: bodyHeight,
            z: sum(padZ, scaled(0.33 * z, dPadSize)),
          },
          { y: "min" },
        ),
      ),
      ...BUTTONS.map(({ id, x, z }) =>
        placeAt<Dimension>(`${id}Cap`, {
          x: difference(scaled(1.1 * x, buttonDiameter), controlSpread),
          y: bodyHeight,
          z: sum(padZ, scaled(1.1 * z, buttonDiameter)),
        }),
      ),
    ],
    joints: [
      ...SIDES.flatMap(({ side }) => [
        {
          id: `${side}StickPitch` as const,
          kind: "hinge" as const,
          at: {
            part: `${side}Gimbal`,
            axes: "model" as const,
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          travel: stickTilt,
          reverse: stickTilt,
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
          travel: stickTilt,
          reverse: stickTilt,
          carries: [`${side}Shaft`, `${side}Cap`],
          rides: `${side}StickPitch` as const,
        },
      ]),
      ...[
        ...ARMS.map(({ id }) => ({ id, part: `${id}Key` })),
        ...BUTTONS.map(({ id }) => ({ id, part: `${id}Cap` })),
      ].map(({ id, part }) => ({
        id,
        kind: "button" as const,
        at: { part, align: { y: "max" as const }, facing: UP },
        travel: buttonTravel,
        carries: [part],
        rides: null,
      })),
      ...SIDES.map(({ side, sign }) => ({
        id: `${side}Trigger` as const,
        kind: "hinge" as const,
        at: {
          part: `${side}TriggerLever`,
          offset: {
            x: triggerX(sign),
            y: scaled<Dimension>(0.6, bodyHeight),
            z: triggerRoot,
          },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("triggerTravel"),
        carries: [`${side}TriggerLever`],
        rides: null,
      })),
    ],
    sites: [
      ...SIDES.flatMap(({ side, sign }) => [
        {
          id: `${side}Grip` as const,
          kind: "handle" as const,
          symmetry: "round" as const,
          at: {
            part: `${side}Handle`,
            align: { y: "center" as const },
            facing: { out: { x: 0, y: 1, z: 0 }, along: "y" as const },
            axes: "model" as const,
          },
          grip: "power" as const,
          aperture: gripDiameter,
          length: sum(gripLength, gripRadius),
        },
        {
          id: `${side}Stick` as const,
          kind: "surface" as const,
          direction: "normal" as const,
          at: {
            part: `${side}Cap`,
            align: { y: "max" as const },
            facing: UP,
          },
          rides: `${side}StickRoll` as const,
          width: stickDiameter,
          depth: stickDiameter,
        },
        {
          id: `${side}TriggerFace` as const,
          kind: "surface" as const,
          direction: "normal" as const,
          at: {
            part: `${side}TriggerLever`,
            offset: {
              x: triggerX(sign),
              y: scaled<Dimension>(0.74, bodyHeight),
              z: sum(triggerRoot, scaled(0.6, triggerLength)),
            },
            facing: UP,
          },
          rides: `${side}Trigger` as const,
          width: scaled<Dimension>(0.9, triggerWidth),
          depth: scaled<Dimension>(0.5, triggerLength),
        },
      ]),
      {
        id: "dPad",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          offset: { x: controlSpread, y: sum(bodyHeight, keyHeight), z: padZ },
          facing: UP,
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
          offset: {
            x: scaled(-1, controlSpread),
            y: sum(bodyHeight, keyHeight),
            z: padZ,
          },
          facing: UP,
        },
        width: scaled(3.2, buttonDiameter),
        depth: scaled(3.2, buttonDiameter),
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
