import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";
import { MEASURE } from "../authored-measures/MEASURE";
import { BOOM_MIC_BUILD } from "../desk-boom-mic/BOOM_MIC_BUILD";
import { BOOM_MIC_LAWS } from "../desk-boom-mic/BOOM_MIC_LAWS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { torusPiece } from "./torusPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The post and both arms, thin steel tubes drawn as full rods, kg/m³. */
const TUBES = { matter: "steel", kgPerM3: 800 } as const;

/**
 * Density of the microphone, a hollow housing with its capsule and coil in it, kg/m³. With it
 * the reference arm has its reference mass.
 */
const MICROPHONE: number = 901;

/** The elastic cords from the shock ring to the microphone, by direction. */
const CORDS = [
  ["cordLeft", 1, 0],
  ["cordRight", -1, 0],
  ["cordTop", 0, 1],
  ["cordBottom", 0, -1],
] as const;

/** A spring arm clamped to a desk's back edge, its microphone in a shock ring toward `+Z`. */
export function declareDeskBoomMicPart(
  params: AutoMovieArchetypeDeskBoomMic.IPartParams,
  reference: typeof AutoMovieArchetypeDeskBoomMic.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { post, springs, ring, popArm, jawBevel }: AutoMovieArchetypeDeskBoomMic.IBuild = {
    ...BOOM_MIC_BUILD,
    ...params.build,
  };
  const { clampWidth, clampDepth, jawThickness, tableThickness, micDiameter, micLength } = size;
  const bevel: Measure = times(jawBevel, jawThickness);
  const arm: Measure = times(0.5, size.armDiameter);
  const spring: Measure = times(0.5, size.springDiameter);

  const shoulder: IObjectPart.Point = [0, plus(jawThickness, size.postHeight), times(0.5, clampDepth)];
  const elbow: IObjectPart.Point = [
    0,
    plus(shoulder[1], size.lowerRise),
    plus(shoulder[2], size.lowerReach),
  ];
  const head: IObjectPart.Point = [
    0,
    less(elbow[1], size.upperDrop),
    plus(elbow[2], size.upperReach),
  ];
  const lowerLength: Measure = { dimension: "lowerLength" };
  const ringRadius: Measure = times(ring.radius, micDiameter);
  const mic: IObjectPart.Point = [0, less(head[1], ringRadius), head[2]];
  const popBack: Measure = plus(head[2], times(0.5, micLength), size.popGap);
  const popRadius: Measure = times(0.5, size.popDiameter);
  const popFront: Measure = plus(popBack, size.popThickness);

  const jaw = (y: Measure): IObjectPart.IPiece =>
    boxPiece([clampWidth, jawThickness, clampDepth], {
      matter: "steel",
      bevel,
      at: [0, y, times(0.5, clampDepth)],
    });
  /** The two springs beside an arm, whose hinges stand where a staging poses them. */
  const beside = (
    name: string,
    from: IObjectPart.Point,
    to: IObjectPart.Point,
    ends: AutoMovieArchetypeDeskBoomMic.ISpring,
    on: string,
  ): Record<string, IObjectPart.IPiece> => {
    const at = (side: 1 | -1, share: number): IObjectPart.Point => [
      times(side, arm),
      plus(from[1], times(share, less(to[1], from[1]))),
      plus(from[2], times(share, less(to[2], from[2]))),
    ];
    return Object.fromEntries(
      ([["Left", 1], ["Right", -1]] as const).map(([side, sign]) => [
        `${name}Spring${side}`,
        rodBetween(spring, at(sign, ends.from), at(sign, ends.to), {
          matter: "steel",
          drawn: true,
          on,
        }),
      ]),
    );
  };
  /** A nod about `+X`, positive down. */
  const nod = (
    at: IObjectPart.Point,
    up: Measure,
    down: Measure,
    on: string,
  ): IObjectPart.IMove => ({
    type: "hinge",
    range: [times(-1, up), down],
    at,
    turn: OBJECT_TURNS.Y_TO_POS_X,
    on,
  });
  const boom = declareObjectPart({
    kg,
    pieces: {
      topJaw: jaw(times(0.5, jawThickness)),
      bottomJaw: jaw(times(-1, plus(tableThickness, times(0.5, jawThickness)))),
      spine: boxPiece([clampWidth, plus(tableThickness, times(2, jawThickness)), jawThickness], {
        matter: "steel",
        bevel,
        at: [0, times(-0.5, tableThickness), times(-0.5, jawThickness)],
      }),
      post: rodPiece(times(post, arm), size.postHeight, {
        ...TUBES,
        at: [0, plus(jawThickness, times(0.5, size.postHeight)), shoulder[2]],
        on: "baseYaw",
      }),
      shoulder: ballPiece(arm, { ...TUBES, at: shoulder, on: "lowerPitch" }),
      lowerArm: rodBetween(arm, shoulder, elbow, { ...TUBES, on: "lowerPitch" }),
      elbow: ballPiece(arm, { ...TUBES, at: elbow, on: "upperPitch" }),
      upperArm: rodBetween(arm, head, elbow, { ...TUBES, on: "upperPitch" }),
      wrist: ballPiece(arm, { ...TUBES, at: head, on: "upperPitch" }),
      ...beside("lower", shoulder, elbow, springs.lower, "lowerPitch"),
      ...beside("upper", elbow, head, springs.upper, "upperPitch"),
      shockRing: torusPiece(ringRadius, times(ring.tube, micDiameter), {
        matter: "plastic",
        at: mic,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "headTilt",
      }),
      ...Object.fromEntries(
        CORDS.map(([name, x, y]) => {
          const middle: Measure = times(times(0.5, plus(ring.radius, 0.5)), micDiameter);
          return [
            name,
            rodPiece(times(ring.cord, micDiameter), times(less(ring.radius, 0.5), micDiameter), {
              matter: "rubber",
              at: [times(x, middle), plus(mic[1], times(y, middle)), mic[2]],
              turn: x === 0 ? OBJECT_TURNS.IDENTITY : OBJECT_TURNS.Y_TO_POS_X_ROLL,
              on: "headTilt",
            }),
          ];
        }),
      ),
      microphone: rodPiece(times(0.5, micDiameter), micLength, {
        matter: "steel",
        kgPerM3: MICROPHONE,
        at: mic,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "headTilt",
      }),
      popFilter: rodPiece(popRadius, size.popThickness, {
        matter: "fabric",
        at: [0, mic[1], times(0.5, plus(popBack, popFront))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "popRemoval",
      }),
      popArm: rodBetween(times(popArm, arm), head, [0, plus(mic[1], popRadius), popBack], {
        matter: "steel",
        on: "popRemoval",
      }),
    },
    moves: {
      baseYaw: {
        type: "hinge",
        range: [times(-1, size.yawTravel), size.yawTravel],
        at: [0, jawThickness, shoulder[2]],
      },
      lowerPitch: nod(shoulder, size.lowerTravel, size.lowerTravel, "baseYaw"),
      upperPitch: nod(elbow, size.upperTravel, size.upperTravel, "lowerPitch"),
      headTilt: nod(head, size.headUp, size.headDown, "upperPitch"),
      popRemoval: {
        type: "slide",
        range: [0, size.popTravel],
        at: [0, mic[1], popBack],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "headTilt",
      },
    },
    sites: {
      deskClamp: {
        at: [0, 0, times(0.5, clampDepth)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: clampWidth, depth: clampDepth },
        matter: "steel",
      },
      // The arm is free up to its springs. The grip's axis leans with it.
      armGrip: {
        at: [
          0,
          plus(shoulder[1], times(times(0.5, springs.lower.from), size.lowerRise)),
          plus(shoulder[2], times(times(0.5, springs.lower.from), size.lowerReach)),
        ],
        facing: { out: [1, 0, 0], along: [0, size.lowerRise, size.lowerReach] },
        surface: { type: "span", length: times(springs.lower.from, lowerLength), radius: arm },
        matter: "steel",
        on: "lowerPitch",
      },
      micMount: {
        at: mic,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        on: "headTilt",
      },
      popFilterFace: {
        at: [0, mic[1], popFront],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: popRadius },
        matter: "fabric",
        on: "popRemoval",
      },
    },
  });
  return passedOn(boom, {
    bindings: { lowerRise: size.lowerRise, lowerReach: size.lowerReach },
    draw: {
      family: "deskBoomMic",
      units: { lowerRise: "m", lowerReach: "m", lowerLength: "m" },
      laws: BOOM_MIC_LAWS,
    },
  });
}
