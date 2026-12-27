import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { sprungClampPieces } from "./sprungClampPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the grip with the battery and the board in it, kg/m³. With it the reference stick
 * has its reference mass.
 */
const GRIP: number = 1121;

/**
 * A telescoping stick along `+Y` from its grip's end. The first tube stands fast in the grip,
 * and each other one slides in the one before it by an equal share of the whole draw.
 */
export function declareSelfieStickPart(
  params: AutoMovieArchetypeSelfieStick.IPartParams,
  reference: typeof AutoMovieArchetypeSelfieStick.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.tubes]);
  const { gripLength, gripDiameter, shaftDiameter, sectionLength } = size;
  const { jawThickness, buttonDiameter, strapRadius } = size;
  // Estimates, which stand until the author states the sizes.
  const wall: Measure = params.tubeWall ?? times(0.04, shaftDiameter);
  const play: Measure = params.tubePlay ?? times(0.01, shaftDiameter);
  const floor: Measure = params.gripFloor ?? times(0.05, gripLength);
  const headDiameter: Measure = params.headDiameter ?? times(0.9, shaftDiameter);
  const head: Measure = times(0.5, headDiameter);
  const capHeight: Measure = params.buttonHeight ?? times(0.3, buttonDiameter);
  const capSeat: Measure = params.buttonSeat ?? times(0.2, buttonDiameter);
  const strapWidth: Measure = params.strapWidth ?? times(0.2, strapRadius);
  const halfStrap: Measure = times(0.5, params.strapThickness ?? times(0.04, strapRadius));

  /** Tubes that slide. The last of them carries the head. */
  const moving: number = (params.tubes ?? 7) - 1;
  const shaft: Measure = times(0.5, shaftDiameter);
  const bore: Measure = plus(shaft, play);
  /** Outer radius of a tube: a wall and a play less than the one round it. */
  const radius = (index: number): Measure => less(shaft, times(index, plus(wall, play)));
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {
    extension: { type: "slide", range: [0, size.extension], at: [0, floor, 0] },
  };
  const couplings: IAutoMovieModelCoupling[] = [];
  for (let index: number = 0; index <= moving; ++index) {
    const [last, first] = [index === moving, index === 0];
    const length: Measure = last ? plus(sectionLength, size.neckLength) : sectionLength;
    const on: string | undefined = first ? undefined : last ? "extension" : `tube${index}`;
    pieces[last ? "shaft" : `section${index}`] = rodPiece(radius(index), length, {
      matter: "aluminium",
      bore: less(radius(index), wall),
      at: [0, plus(floor, times(0.5, length)), 0],
      on,
    });
    if (first || last) continue;
    moves[`tube${index}`] = {
      type: "slide",
      range: [0, times(index / moving, size.extension)],
      at: [0, floor, 0],
      drive: "follower",
    };
    couplings.push(followingJoint(`tube${index}`, "extension", index / moving));
  }

  const headAt: IObjectPart.Point = [
    0,
    plus(floor, sectionLength, size.neckLength, head),
    0,
  ];
  const clamp = sprungClampPieces(
    {
      width: size.clampWidth,
      depth: size.clampDepth,
      thickness: jawThickness,
      opening: size.clampHeight,
      travel: size.clampTravel,
      backWidth: params.backWidth ?? times(0.6, size.clampWidth),
      bevel: params.bevel ?? times(0.15, jawThickness),
    },
    less(plus(headAt[1], head), params.headSeat ?? times(0.1, headDiameter)),
    "clampPitch",
  );
  const grip: Measure = times(0.5, gripDiameter);
  const capY: Measure = params.buttonPlace ?? times(0.8, gripLength);
  const capTop: IObjectPart.Point = [0, capY, plus(grip, capHeight)];
  return declareObjectPart({
    kg,
    pieces: {
      gripBody: rodPiece(grip, gripLength, {
        matter: "plastic",
        kgPerM3: GRIP,
        bore,
        at: [0, times(0.5, gripLength), 0],
      }),
      gripEnd: rodPiece(bore, floor, { matter: "plastic", at: [0, times(0.5, floor), 0] }),
      ...pieces,
      head: ballPiece(head, { matter: "plastic", at: headAt, on: "clampPitch" }),
      ...clamp.pieces,
      shutterCap: rodPiece(times(0.5, buttonDiameter), plus(capHeight, capSeat), {
        matter: "rubber",
        at: [0, capY, plus(grip, times(0.5, less(capHeight, capSeat)))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "shutterButton",
      }),
      // A stiff ring under the grip's end.
      wristStrap: rodPiece(plus(strapRadius, halfStrap), strapWidth, {
        matter: "fabric",
        bore: less(strapRadius, halfStrap),
        at: [0, times(-1, strapRadius), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
    },
    moves: {
      ...moves,
      clampPitch: {
        type: "hinge",
        range: [times(-1, size.pitchTravel), size.pitchTravel],
        at: headAt,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        on: "extension",
      },
      ...clamp.moves,
      shutterButton: {
        type: "slide",
        range: [0, size.buttonTravel],
        at: capTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
    },
    rig: { couplings },
    sites: {
      grip: bodyGrip([0, times(0.5, gripLength), 0], "y+z", gripLength, grip, {
        matter: "plastic",
      }),
      shutterButtonPush: {
        at: capTop,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: times(0.5, buttonDiameter) },
        matter: "rubber",
        on: "shutterButton",
      },
      phoneMount: clamp.mount,
      // The hanging stick bears on the wrist at the far end of its loop.
      wristStrap: {
        at: [0, less(halfStrap, times(2, strapRadius)), 0],
        turn: OBJECT_TURNS.X_TO_POS_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      strapSeam: {
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "point" },
        matter: "fabric",
      },
    },
  });
}
