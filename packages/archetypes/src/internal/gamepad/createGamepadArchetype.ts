import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { GAMEPAD_BUILD } from "./GAMEPAD_BUILD";
import { GAMEPAD_COLORS } from "./GAMEPAD_COLORS";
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
  const { location, id: named, build, colors: chosen, ...fixed } = params;
  const form = { ...GAMEPAD_BUILD, ...build };
  const colors = { ...GAMEPAD_COLORS, ...chosen };
  /** Length of a cross's arm beside the hub, and from the cross's middle to the arm's. */
  const armLength = difference<never>(scaled<never>(0.5, difference<never>(1, form.arm)), form.armGap);
  const armPlace = scaled<never>(0.5, difference<never>(1, armLength));
  /** From the middle of the four face buttons to the farthest edge of one. */
  const buttonReach = sum<never>(form.buttonSpread, 0.5);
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

  const triggerHeight = quantity<Dimension>("triggerHeight");
  const gripRadius = scaled(0.5, gripDiameter);
  const gripX = scaled(0.5, difference(width, gripDiameter));
  const stickZ = scaled(-1, quantity<Dimension>("stickBack"));
  const padZ = quantity<Dimension>("controlAhead");
  const caps = SIDES.map(({ side }) => `${side}Cap`);
  const rings = SIDES.map(({ side }) => `${side}Ring`);
  const cross = ["dPadHub", ...ARMS.map(({ id }) => `${id}Key`)];
  const buttons = BUTTONS.map(({ id }) => `${id}Cap`);
  const gimbalRadius = scaled(scaled<never>(0.5, form.gimbal), stickDiameter);
  const keyHeight = scaled(form.key, bodyHeight);
  const triggerRoot = scaled(form.triggerRoot, bodyDepth);
  const triggerX = (sign: 1 | -1) =>
    scaled(sign, difference(scaled(0.5, width), triggerWidth));
  const shell = (y: number, share: number) =>
    chamferedSection<Dimension>(
      "xz",
      scaled(y, bodyHeight),
      scaled(scaled<never>(0.5, share), width),
      scaled(scaled<never>(0.5, share), bodyDepth),
      scaled(scaled<never>(form.corner, share), bodyDepth),
    );
  return {
    type: "model",
    location,
    id: named ?? "gamepad",
    name: "game controller",
    // Each row divides the body's width or depth or orders one key's heights.
    draw: authoredDraw<Dimension>("gamepad", GAMEPAD_UNITS, fixed, seed, [
      {
        terms: { width: scaled<never>(0.5, form.edge), controlSpread: -1, dPadSize: -0.5 },
        minimum: 0,
        reason: "The d-pad lies on the body.",
      },
      {
        terms: {
          width: scaled<never>(0.5, form.edge),
          controlSpread: -1,
          buttonDiameter: scaled<never>(-1, buttonReach),
        },
        minimum: 0,
        reason: "The face buttons lie on the body.",
      },
      {
        terms: { bodyDepth: scaled<never>(0.5, form.edge), controlAhead: -1, dPadSize: -0.5 },
        minimum: 0,
        reason: "The d-pad lies behind the front edge.",
      },
      {
        terms: {
          bodyDepth: scaled<never>(0.5, form.edge),
          controlAhead: -1,
          buttonDiameter: scaled<never>(-1, buttonReach),
        },
        minimum: 0,
        reason: "The face buttons lie behind the front edge.",
      },
      {
        terms: { bodyHeight: form.key, buttonTravel: -1 },
        minimum: 0,
        reason: "A pressed button stays proud of the body.",
      },
    ], undefined, {
      // Estimates, which stand until the author states the sizes.
      stickBack: scaled(0.2, bodyDepth),
      controlAhead: scaled(0.15, bodyDepth),
      triggerHeight: scaled(0.36, bodyHeight),
    }),
    stands: true,
    relations: [
      { type: "apart", things: cross, from: buttons },
      { type: "on", things: [...rings, "dPadHub"], of: "body" },
      { type: "apart", things: rings, from: [...rings, ...cross, ...buttons] },
      { type: "apart", things: caps, from: [...cross, ...buttons, "body"] },
      {
        type: "apart",
        things: ["leftTriggerLever"],
        from: ["rightTriggerLever"],
      },
      { type: "above", things: ["leftTriggerLever", "rightTriggerLever"] },
    ],
    fits: [
      {
        parts: ["body", "leftHandle", "rightHandle"],
        depth: { operator: "min", left: gripDiameter, right: bodyHeight },
      },
      { parts: ["body", "leftGimbal", "leftShaft"], depth: gimbalRadius },
      { parts: ["body", "rightGimbal", "rightShaft"], depth: gimbalRadius },
      {
        parts: ["body", "leftTriggerLever", "rightTriggerLever"],
        depth: scaled(difference<never>(0.5, form.triggerRoot), bodyDepth),
      },
    ],
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            shell(0, form.edge),
            shell(form.lower, 1),
            shell(form.upper, 1),
            shell(1, form.edge),
          ],
        },
        color: colors.body,
      },
      ...SIDES.map(({ side, sign }) =>
        rodPart<Dimension>(
          `${side}Handle`,
          gripRadius,
          {
            x: scaled(scaled<never>(form.handleRoot, sign), gripX),
            y: gripRadius,
            z: difference(gripRadius, scaled(0.5, bodyDepth)),
          },
          {
            x: scaled(sign, gripX),
            y: gripRadius,
            z: scaled(-1, sum(scaled(0.5, bodyDepth), gripLength)),
          },
          colors.handle,
          true,
        ),
      ),
      ...SIDES.flatMap(({ side }) => [
        // The rim of the opening the stick stands in, wider than the cap over it.
        roundPart<Dimension>(
          `${side}Ring`,
          scaled(scaled<never>(0.5, form.ring), stickDiameter),
          scaled(form.ringHeight, bodyHeight),
          colors.ring,
          scaled(scaled<never>(0.5, form.ringBore), stickDiameter),
        ),
        {
          id: `${side}Gimbal`,
          shape: { type: "sphere" as const, radius: gimbalRadius },
          color: colors.stick,
        },
        roundPart<Dimension>(
          `${side}Shaft`,
          scaled(scaled<never>(0.5, form.shaft), stickDiameter),
          stickHeight,
          colors.stick,
        ),
        roundPart<Dimension>(
          `${side}Cap`,
          scaled(0.5, stickDiameter),
          scaled(form.cap, stickHeight),
          colors.cap,
        ),
      ]),
      bevelledBlock<Dimension>(
        "dPadHub",
        {
          x: scaled(form.arm, dPadSize),
          y: scaled(form.hubHeight, bodyHeight),
          z: scaled(form.arm, dPadSize),
        },
        scaled(form.hubBevel, bodyHeight),
        colors.hub,
      ),
      ...ARMS.map(({ id, x }) =>
        bevelledBlock<Dimension>(
          `${id}Key`,
          {
            x: scaled(x === 0 ? form.arm : armLength, dPadSize),
            y: keyHeight,
            z: scaled(x === 0 ? armLength : form.arm, dPadSize),
          },
          scaled(form.armBevel, bodyHeight),
          colors.arm,
        ),
      ),
      ...BUTTONS.map(({ id }) =>
        roundPart<Dimension>(
          `${id}Cap`,
          scaled(0.5, buttonDiameter),
          keyHeight,
          colors.button,
        ),
      ),
      ...SIDES.map(({ side, sign }) => ({
        id: `${side}TriggerLever`,
        shape: {
          type: "loft" as const,
          outer: [
            { z: triggerRoot, ...form.trigger.root },
            {
              z: sum(triggerRoot, scaled(form.trigger.crest.along, triggerLength)),
              ...form.trigger.crest,
            },
            { z: sum(triggerRoot, triggerLength), ...form.trigger.tip },
          ].map(({ z, tall, middle }) =>
            chamferedSection<Dimension>(
              "xy",
              z,
              scaled(0.5, triggerWidth),
              scaled(scaled<never>(0.5, tall), triggerHeight),
              scaled(form.triggerCorner, triggerHeight),
              { x: triggerX(sign), other: scaled(middle, bodyHeight) },
            ),
          ),
        },
        color: colors.trigger,
      })),
    ],
    connections: [
      ...SIDES.flatMap(({ side, sign }) => {
        const x = scaled(scaled<never>(0.5, sign), stickSpread);
        return [
          placeAt<Dimension>(`${side}Ring`, { x, y: bodyHeight, z: stickZ }),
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
            x: sum(controlSpread, scaled(scaled<never>(armPlace, x), dPadSize)),
            y: bodyHeight,
            z: sum(padZ, scaled(scaled<never>(armPlace, z), dPadSize)),
          },
          { y: "min" },
        ),
      ),
      ...BUTTONS.map(({ id, x, z }) =>
        placeAt<Dimension>(`${id}Cap`, {
          x: difference(scaled(scaled<never>(form.buttonSpread, x), buttonDiameter), controlSpread),
          y: bodyHeight,
          z: sum(padZ, scaled(scaled<never>(form.buttonSpread, z), buttonDiameter)),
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
        kind: "slider" as const,
        axis: PRESSED,
        label: "button",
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
            y: scaled<Dimension>(form.trigger.root.middle, bodyHeight),
            z: triggerRoot,
          },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("triggerTravel"),
        carries: [`${side}TriggerLever`],
        rides: null,
      })),
    ],
    sites: touching([
      ...SIDES.flatMap(({ side, sign }) => [
        {
          id: `${side}Grip` as const,
          symmetry: "round" as const,
          at: {
            part: `${side}Handle`,
            align: { y: "center" as const },
            facing: { out: { x: 0, y: 1, z: 0 }, along: "y" as const },
            axes: "model" as const,
          },
          aperture: gripDiameter,
          length: sum(gripLength, gripRadius),
        },
        {
          id: `${side}Stick` as const,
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
          at: {
            part: `${side}TriggerLever`,
            offset: {
              x: triggerX(sign),
              y: sum(
                scaled(form.trigger.crest.middle, bodyHeight),
                scaled(scaled<never>(0.5, form.trigger.crest.tall), triggerHeight),
              ),
              z: sum(triggerRoot, scaled(form.trigger.crest.along, triggerLength)),
            },
            facing: UP,
          },
          rides: `${side}Trigger` as const,
          width: scaled<Dimension>(form.faceWidth, triggerWidth),
          depth: scaled<Dimension>(form.faceLength, triggerLength),
        },
      ]),
      {
        id: "dPad",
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
        at: {
          part: "body",
          offset: {
            x: scaled(-1, controlSpread),
            y: sum(bodyHeight, keyHeight),
            z: padZ,
          },
          facing: UP,
        },
        width: scaled(scaled<never>(2, buttonReach), buttonDiameter),
        depth: scaled(scaled<never>(2, buttonReach), buttonDiameter),
      },
    ]),
    rig: {
      // Both sticks roll about one axis along the pad, which a mirror turns over.
      symmetries: sidesAlike(
        ["StickPitch", "StickRoll", "Trigger", "Grip", "Stick", "TriggerFace"].map(
          (name) => [`left${name}`, `right${name}`] as const,
        ),
        "x",
        SIDES.map(({ side }) => ({ of: `${side}StickRoll` })),
      ),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
