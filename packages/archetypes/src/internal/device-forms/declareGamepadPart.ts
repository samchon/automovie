import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { cutOutline } from "./cutOutline";
import { pressedKeys } from "./pressedKeys";
import { sweptSkin } from "./sweptSkin";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, sine, cosine } = MEASURE;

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

/** The arc of a handle's round end, each 22.5 degrees: radius and height, of its radius. */
const DOME = [1, 2, 3, 4].map(
  (step) => [step === 4, cosine(step * 22.5), sine(step * 22.5)] as const,
);

/** A controller lying flat, its triggers toward `+Z` and its left side toward `+X`. */
export function declareGamepadPart(
  params: AutoMovieArchetypeGamepad.IPartParams,
  reference: typeof AutoMovieArchetypeGamepad.REFERENCE,
  build: AutoMovieArchetypeGamepad.IBuild,
): IAutoMoviePartAssembly {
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
          at: times(y - 0.5, bodyHeight),
          outline: cutOutline(
            [times(0.5 * share, bodyDepth), times(0.5 * share, width)],
            times(build.corner * share, bodyDepth),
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
          plus(bodyHeight, times(0.5 * build.hubHeight, bodyHeight)),
          padZ,
        ],
        bevel: times(build.hubBevel, bodyHeight),
      },
    ),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  for (const [side, sign] of SIDES) {
    addHandle(side, sign);
    addStick(side, sign);
    addTrigger(side, sign);
  }

  // Each arm runs from its room beside the hub to the end of the cross.
  const arm: number = (1 - build.arm) / 2 - build.armGap;
  const keyHeight: Measure = times(build.key, bodyHeight);
  const reach: number = 2 * build.buttonSpread + 1;
  const thumb = (sign: 1 | -1, across: Measure): IObjectPart.ISite => ({
    at: [times(sign, size.controlSpread), plus(bodyHeight, keyHeight), padZ],
    surface: { type: "rectangle", width: across, depth: across },
    matter: "plastic",
  });
  return declareObjectPart({
    kg,
    pieces,
    moves,
    components: pressedKeys(
      { at: [0, bodyHeight, 0], width, depth: bodyDepth },
      { height: keyHeight, stroke: size.buttonTravel, edge: times(build.armBevel, bodyHeight) },
      [
        ...ARMS.map(([name, x, z]) => ({
          name,
          control: name,
          site: name,
          x: plus(size.controlSpread, times((x * (1 - arm)) / 2, dPadSize)),
          z: plus(padZ, times((z * (1 - arm)) / 2, dPadSize)),
          width: times(x === 0 ? build.arm : arm, dPadSize),
          depth: times(x === 0 ? arm : build.arm, dPadSize),
        })),
        ...BUTTONS.map(([name, x, z]) => ({
          name,
          control: name,
          site: name,
          x: less(times(build.buttonSpread * x, buttonDiameter), size.controlSpread),
          z: plus(padZ, times(build.buttonSpread * z, buttonDiameter)),
          diameter: buttonDiameter,
        })),
      ],
    ),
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
    const radius: Measure = times(0.5, gripDiameter);
    const end: Measure = times(0.5, less(width, gripDiameter));
    const front: Measure = less(radius, times(0.5, bodyDepth));
    const back: Measure = times(-1, plus(times(0.5, bodyDepth), size.gripLength));
    const aside: Measure = times(sign * (1 - build.handleRoot), end);
    const behind: Measure = less(back, front);
    const length: Measure = MEASURE.root(plus(times(aside, aside), times(behind, behind)));
    const [x, z] = [over(aside, length), over(behind, length)];
    const at: IObjectPart.Point = [
      times((sign * (1 + build.handleRoot)) / 2, end),
      radius,
      times(0.5, plus(front, back)),
    ];
    const half: Measure = times(0.5, length);
    pieces[`${side}Handle`] = {
      ...rodPiece(radius, length, { matter: "plastic", kgPerM3: HOUSING, at }),
      // The shortest turn of +Y to a level direction.
      turn: [times(Math.SQRT1_2, z), 0, times(-Math.SQRT1_2, x), Math.SQRT1_2],
      drawing: {
        type: "revolve",
        profile: [
          { x: radius, y: times(-1, half) },
          { x: radius, y: less(half, radius) },
          ...DOME.map(([tip, out, up]) => ({
            x: tip ? 0 : times(out, radius),
            y: less(half, times(less(1, up), radius)),
          })),
        ],
      },
    };
    // Half the turn about +Y that takes +X along the handle.
    const cosine: Measure = MEASURE.root(times(0.5, plus(1, x)));
    sites[`${side}Grip`] = {
      at,
      turn: [0, over(times(-0.5, z), cosine), 0, cosine],
      surface: { type: "span", length: plus(size.gripLength, radius), radius },
      matter: "plastic",
    };
  }

  /** A stick on a ball in the body's top. Its roll rides its pitch. */
  function addStick(side: string, sign: 1 | -1): void {
    const x: Measure = times(0.5 * sign, size.stickSpread);
    const z: Measure = times(-1, stickBack);
    const at = (y: Measure): IObjectPart.Point => [x, plus(bodyHeight, y), z];
    const [pitch, roll] = [`${side}StickPitch`, `${side}StickRoll`];
    const ball: Measure = times(build.gimbal / 2, stickDiameter);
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
    pieces[`${side}Ring`] = rodPiece(times(build.ring / 2, stickDiameter), rim, {
      matter: "plastic",
      bore: times(build.ringBore / 2, stickDiameter),
      at: at(times(0.5, rim)),
    });
    pieces[`${side}Gimbal`] = {
      shape: { type: "sphere", radius: ball },
      volume: times((4 / 3) * Math.PI, times(ball, times(ball, ball))),
      matter: "plastic",
      on: pitch,
      at: at(0),
    };
    pieces[`${side}Shaft`] = rodPiece(times(build.shaft / 2, stickDiameter), stickHeight, {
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
          at: times(along - 0.5, triggerLength),
          outline: cutOutline(
            [times(0.5, triggerWidth), times(0.5 * tall, triggerHeight)],
            times(build.triggerCorner, triggerHeight),
            [0, times(middle - crest.middle, bodyHeight)],
          ),
        })),
      ),
    };
    sites[`${name}Face`] = {
      at: [
        x,
        plus(y, times(0.5 * crest.tall, triggerHeight)),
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
