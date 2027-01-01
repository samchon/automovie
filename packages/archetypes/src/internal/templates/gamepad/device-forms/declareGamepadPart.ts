import { GAMEPAD_REFERENCE } from "./GAMEPAD_REFERENCE";
import { GAMEPAD_BUILD } from "../gamepad/GAMEPAD_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGamepad } from "../../../../templates/props/AutoMovieArchetypeGamepad";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pieceLeaf } from "../object-parts/pieceLeaf";
import { rodPiece } from "../object-parts/rodPiece";
import { cutOutline } from "./cutOutline";
import { pressedKeys } from "./pressedKeys";
import { sweptSkin } from "./sweptSkin";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the body and the handles with the boards, motors and battery in them, kg/m³.
 * With it the reference controller has its reference mass.
 */
const HOUSING: number = 440;

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** The cross's arms, by the way each points. */
const ARMS = [
  ["dPadUp", 0, 1],
  ["dPadDown", 0, -1],
  ["dPadLeft", 1, 0],
  ["dPadRight", -1, 0],
] as const;

/** The face buttons, by the way each lies from their middle. */
const BUTTONS = [
  ["buttonNorth", 0, 1],
  ["buttonSouth", 0, -1],
  ["buttonWest", 1, 0],
  ["buttonEast", -1, 0],
] as const;

/** A controller lying flat, its triggers toward `+Z` and its left side toward `+X`. */
export function declareGamepadPart(
  params: AutoMovieArchetypeGamepad.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeGamepad.REFERENCE = GAMEPAD_REFERENCE;
  const build: AutoMovieArchetypeGamepad.IBuild = { ...GAMEPAD_BUILD, ...params.build };
  const { size, kg } = ownSizes(reference, params, [params.triggerHeight]);
  const { width, bodyDepth, bodyHeight, gripDiameter, dPadSize, buttonDiameter } = size;
  const { stickDiameter, stickHeight, stickTilt, triggerWidth, triggerLength } = size;
  // Estimates, which stand until the author states the sizes.
  const stickBack: Measure = params.stickBack ?? times(0.2, bodyDepth);
  const padZ: Measure = params.controlAhead ?? times(0.15, bodyDepth);
  const triggerHeight: Measure = params.triggerHeight ?? times(0.36, bodyHeight);

  const pieces: Record<string, IObjectPart.IPiece> = {
    body: {
      ...boxPiece([width, bodyHeight, bodyDepth], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, times(0.5, bodyHeight), 0],
      }),
      drawing: sweptSkin(
        "y",
        (
          [
            [0, build.edge],
            [build.lower, 1],
            [build.upper, 1],
            [1, build.edge],
          ] as const
        ).map(([y, share]) => ({
          at: times(difference<never>(y, 0.5), bodyHeight),
          outline: cutOutline(
            [times(scaled<never>(0.5, share), bodyDepth), times(scaled<never>(0.5, share), width)],
            times(scaled<never>(build.corner, share), bodyDepth),
          ),
        })),
      ),
    },
    dPadHub: boxPiece(
      [times(build.arm, dPadSize), times(build.hubHeight, bodyHeight), times(build.arm, dPadSize)],
      {
        matter: "plastic",
        at: [
          size.controlSpread,
          plus(bodyHeight, times(scaled<never>(0.5, build.hubHeight), bodyHeight)),
          padZ,
        ],
        bevel: times(build.hubBevel, bodyHeight),
      },
    ),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const handles: Record<string, IObjectPart.IComponent> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  for (const [side, sign] of SIDES) {
    addHandle(side, sign);
    addStick(side, sign);
    addTrigger(side, sign);
  }

  // Each arm runs from its room beside the hub to the end of the cross.
  const arm = difference<never>(scaled<never>(0.5, difference<never>(1, build.arm)), build.armGap);
  const keyHeight: Measure = times(build.key, bodyHeight);
  const reach = sum<never>(scaled<never>(2, build.buttonSpread), 1);
  const thumb = (sign: 1 | -1, across: Measure): IObjectPart.ISite => ({
    at: [times(sign, size.controlSpread), plus(bodyHeight, keyHeight), padZ],
    surface: { type: "rectangle", width: across, depth: across },
    matter: "plastic",
  });
  return declareObjectPart({
    kg,
    pieces,
    moves,
    components: { ...handles, ...pressedKeys(
      { at: [0, bodyHeight, 0], width, depth: bodyDepth },
      { height: keyHeight, stroke: size.buttonTravel, edge: times(build.armBevel, bodyHeight) },
      [
        ...ARMS.map(([name, x, z]) => ({
          name,
          control: name,
          site: `${name}Push`,
          x: plus(size.controlSpread, times(scaled<never>(0.5, scaled<never>(x, difference<never>(1, arm))), dPadSize)),
          z: plus(padZ, times(scaled<never>(0.5, scaled<never>(z, difference<never>(1, arm))), dPadSize)),
          width: times(x === 0 ? build.arm : arm, dPadSize),
          depth: times(x === 0 ? arm : build.arm, dPadSize),
        })),
        ...BUTTONS.map(([name, x, z]) => ({
          name,
          control: name,
          site: `${name}Push`,
          x: less(times(scaled<never>(build.buttonSpread, x), buttonDiameter), size.controlSpread),
          z: plus(padZ, times(scaled<never>(build.buttonSpread, z), buttonDiameter)),
          diameter: buttonDiameter,
        })),
      ],
    ) },
    sites: {
      ...sites,
      dPad: thumb(1, dPadSize),
      faceButtons: thumb(-1, times(reach, buttonDiameter)),
    },
    rig: {
      // Both sticks roll about one axis along the pad, which a mirror turns over.
      symmetries: sidesAlike(
        ["StickPitch", "StickRoll", "Trigger", "Grip", "Stick", "TriggerFace"].map(
          (name) => [`left${name}`, `right${name}`] as const,
        ),
        "x",
        SIDES.map(([side]) => ({ of: `${side}StickRoll` })),
      ),
    },
  });

  /** A round handle that starts in the body and leans outward to the back. */
  function addHandle(side: string, sign: 1 | -1): void {
    const radius: Measure = { dimension: "radius" };
    const gripRadius = times(0.5, gripDiameter);
    const end: Measure = times(0.5, less(width, gripDiameter));
    const front: Measure = less(gripRadius, times(0.5, bodyDepth));
    const back: Measure = times(-1, plus(times(0.5, bodyDepth), size.gripLength));
    const aside: Measure = times(scaled<never>(sign, difference<never>(1, build.handleRoot)), end);
    const behind: Measure = less(back, front);
    const length: Measure = { dimension: "length" };
    const at: IObjectPart.Point = [
      times(scaled<never>(0.5, scaled<never>(sign, sum<never>(1, build.handleRoot))), end),
      gripRadius,
      times(0.5, plus(front, back)),
    ];
    const half: Measure = times(0.5, length);
    const grip: string = `${side}Grip`;
    const handle = rodPiece(radius, length, {
      matter: "plastic",
      kgPerM3: HOUSING,
      sites: {
        [grip]: {
          turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
          surface: { type: "span", length: plus({ dimension: "grip" }, radius), radius },
          matter: "plastic",
        },
      },
      drawing: {
        type: "revolve",
        profile: [
          { x: radius, y: times(-1, half) },
          {
            center: { x: 0, y: less(half, radius) },
            radii: { x: radius, y: radius },
            from: 0,
            to: 90,
          },
        ],
      },
    });
    handles[`${side}Handle`] = {
      at,
      part: {
        draw: {
          family: "gamepadHandle",
          units: { length: "m", aside: "m", behind: "m", grip: "m", radius: "m" },
          laws: { length: { type: "distance", offsets: ["aside", "behind"] } },
        },
        bindings: { aside, behind, grip: size.gripLength, radius: gripRadius },
        part: {
          ...pieceLeaf(handle, kg !== undefined),
          ports: {
            base: {
              // The handle's X is up. Its Y follows the handle to the back.
              frame: {
                type: "facing",
                xyz: [0, 0, 0],
                out: [1, 0, 0],
                along: [0, { dimension: "aside" }, { dimension: "behind" }],
              },
              accepts: "both",
            },
          },
        },
      },
      sites: { [grip]: grip },
    };
  }

  /** A stick on a ball in the body's top. Its roll rides its pitch. */
  function addStick(side: string, sign: 1 | -1): void {
    const x: Measure = times(scaled<never>(0.5, sign), size.stickSpread);
    const z: Measure = times(-1, stickBack);
    const at = (y: Measure): IObjectPart.Point => [x, plus(bodyHeight, y), z];
    const [pitch, roll] = [`${side}StickPitch`, `${side}StickRoll`];
    const ball: Measure = times(scaled<never>(0.5, build.gimbal), stickDiameter);
    const rim: Measure = times(build.ringHeight, bodyHeight);
    const cap: Measure = times(build.cap, stickHeight);
    const lean = [times(-1, stickTilt), stickTilt] as const;
    moves[pitch] = {
      type: "hinge",
      range: lean,
      at: at(0),
      turn: OBJECT_TURNS.Y_TO_POS_X,
    };
    moves[roll] = {
      type: "hinge",
      range: lean,
      at: at(0),
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      on: pitch,
    };
    pieces[`${side}Ring`] = rodPiece(times(scaled<never>(0.5, build.ring), stickDiameter), rim, {
      matter: "plastic",
      bore: times(scaled<never>(0.5, build.ringBore), stickDiameter),
      at: at(times(0.5, rim)),
    });
    pieces[`${side}Gimbal`] = {
      shape: { type: "sphere", radius: ball },
      matter: "plastic",
      on: pitch,
      at: at(0),
    };
    pieces[`${side}Shaft`] = rodPiece(times(scaled<never>(0.5, build.shaft), stickDiameter), stickHeight, {
      matter: "plastic",
      on: roll,
      at: at(times(0.5, stickHeight)),
    });
    pieces[`${side}Cap`] = rodPiece(times(0.5, stickDiameter), cap, {
      matter: "rubber",
      on: roll,
      at: at(plus(stickHeight, times(0.5, cap))),
    });
    sites[`${side}Stick`] = {
      at: at(plus(stickHeight, cap)),
      surface: { type: "round", radius: times(0.5, stickDiameter) },
      matter: "rubber",
      on: roll,
    };
  }

  /** A lever on the front edge that a finger pulls down. */
  function addTrigger(side: string, sign: 1 | -1): void {
    const { root, crest, tip } = build.trigger;
    const x: Measure = times(sign, less(times(0.5, width), triggerWidth));
    const back: Measure = times(build.triggerRoot, bodyDepth);
    const y: Measure = times(crest.middle, bodyHeight);
    const name: string = `${side}Trigger`;
    moves[name] = {
      type: "hinge",
      range: [0, size.triggerTravel],
      at: [x, times(root.middle, bodyHeight), back],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    };
    pieces[`${name}Lever`] = {
      ...boxPiece([triggerWidth, triggerHeight, triggerLength], {
        matter: "plastic",
        on: name,
        at: [x, y, plus(back, times(0.5, triggerLength))],
      }),
      drawing: sweptSkin(
        "z",
        [
          { along: 0, ...root },
          crest,
          { along: 1, ...tip },
        ].map(({ along, tall, middle }) => ({
          at: times(difference<never>(along, 0.5), triggerLength),
          outline: cutOutline(
            [times(0.5, triggerWidth), times(scaled<never>(0.5, tall), triggerHeight)],
            times(build.triggerCorner, triggerHeight),
            [0, times(difference<never>(middle, crest.middle), bodyHeight)],
          ),
        })),
      ),
    };
    sites[`${name}Face`] = {
      at: [
        x,
        plus(y, times(scaled<never>(0.5, crest.tall), triggerHeight)),
        plus(back, times(crest.along, triggerLength)),
      ],
      surface: {
        type: "rectangle",
        width: times(build.faceWidth, triggerWidth),
        depth: times(build.faceLength, triggerLength),
      },
      matter: "plastic",
      on: name,
    };
  }
}
