import { SELFIE_STICK_REFERENCE } from "./SELFIE_STICK_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../../../templates/props/AutoMovieArchetypeSelfieStick";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { followingJoint } from "../part-templates/followingJoint";
import { SELFIE_COLORS } from "../selfie-stick/SELFIE_COLORS";
import { SELFIE_LAWS } from "../selfie-stick/SELFIE_LAWS";
import { SELFIE_STICK_DRESS } from "../selfie-stick/SELFIE_STICK_DRESS";
import { SELFIE_UNITS } from "../selfie-stick/SELFIE_UNITS";
import { selfieStickConstraints } from "../selfie-stick/selfieStickConstraints";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { sprungClampPieces } from "./sprungClampPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A telescoping stick along `+Y` from its grip's end. The first tube stands fast in the grip,
 * and each other one slides in the one before it by an equal share of the whole draw.
 */
export function declareSelfieStickPart(
  params: AutoMovieArchetypeSelfieStick.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSelfieStick.REFERENCE = SELFIE_STICK_REFERENCE;
  const colors = { ...SELFIE_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.tubes, params.tubeWall, params.tubePlay, params.gripFloor, params.headDiameter,
    params.buttonHeight, params.buttonSeat, params.strapWidth, params.strapThickness,
    params.backWidth,
  ]);
  const { mass: _referenceMass, ...main } = size;
  const lesser = Object.keys(SELFIE_LAWS) as AutoMovieArchetypeSelfieStick.LesserDimension[];
  const bindings = {
    ...main,
    ...Object.fromEntries(lesser.flatMap((name) =>
      params[name] === undefined ? [] : [[name, params[name]]],
    )),
  };
  const gripLength = quantity("gripLength");
  const gripDiameter = quantity("gripDiameter");
  const shaftDiameter = quantity("shaftDiameter");
  const sectionLength = quantity("sectionLength");
  const jawThickness = quantity("jawThickness");
  const buttonDiameter = quantity("buttonDiameter");
  const strapRadius = quantity("strapRadius");
  const wall = quantity("tubeWall");
  const play = quantity("tubePlay");
  const floor = quantity("gripFloor");
  const head: Measure = times(0.5, quantity("headDiameter"));
  const capHeight = quantity("buttonHeight");
  const capSeat = quantity("buttonSeat");
  const strapWidth = quantity("strapWidth");
  const halfStrap: Measure = times(0.5, quantity("strapThickness"));

  /** Tubes that slide. The last of them carries the head. */
  const { count, moving, constraints } = selfieStickConstraints(
    params.tubes ?? 7,
    params.overlap !== undefined,
  );
  const shaft: Measure = times(0.5, shaftDiameter);
  const bore: Measure = plus(shaft, play);
  /** Outer radius of a tube: a wall and a play less than the one round it. */
  const radius = (index: Measure): Measure => less(shaft, times(index, plus(wall, play)));
  const tube = (index: Measure, length: Measure, on?: string) =>
    rodPiece(radius(index), length, {
      matter: "aluminium",
      color: colors.tube,
      bore: less(radius(index), wall),
      at: [0, plus(floor, times(0.5, length)), 0],
      on,
    });
  const index = { dimension: "{tube}" } as const;
  const share = MEASURE.over(index, moving);

  const headAt: IObjectPart.Point = [
    0,
    plus(floor, sectionLength, quantity("neckLength"), head),
    0,
  ];
  const clamp = sprungClampPieces(
    {
      width: quantity("clampWidth"),
      depth: quantity("clampDepth"),
      thickness: jawThickness,
      opening: quantity("clampHeight"),
      travel: quantity("clampTravel"),
      backWidth: quantity("backWidth"),
      bevel: quantity("bevel"),
    },
    less(plus(headAt[1], head), quantity("headSeat")),
    "clampPitch",
    colors.clamp,
  );
  const grip: Measure = times(0.5, gripDiameter);
  const capY: Measure = quantity("buttonPlace");
  const capTop: IObjectPart.Point = [0, capY, plus(grip, capHeight)];
  const stick = declareObjectPart({
    groups: [{
      count,
      index: "end",
      atFirst: {
        pieces: {
          section0: tube(0, sectionLength),
          shaft: tube(moving, plus(sectionLength, quantity("neckLength")), "extension"),
        },
      },
    }, {
      count,
      index: "tube",
      first: 1,
      extra: -2,
      each: {
        pieces: { "section{tube}": tube(index, sectionLength, "tube{tube}") },
        moves: {
          "tube{tube}": {
            type: "slide",
            range: [0, times(share, quantity("extension"))],
            at: [0, floor, 0],
            drive: "follower",
          },
        },
        rig: { couplings: [followingJoint("tube{tube}", "extension", share)] },
      },
    }],
    kg,
    pieces: dressPieces({
      gripBody: rodPiece(grip, gripLength, {
        matter: "plastic",
        color: colors.grip,
        bore,
        at: [0, times(0.5, gripLength), 0],
      }),
      gripEnd: rodPiece(bore, floor, { matter: "plastic", color: colors.grip, at: [0, times(0.5, floor), 0] }),
      head: ballPiece(head, { matter: "plastic", color: colors.clamp, at: headAt, on: "clampPitch" }),
      ...clamp.pieces,
      shutterCap: rodPiece(times(0.5, buttonDiameter), plus(capHeight, capSeat), {
        matter: "rubber",
        color: colors.button,
        at: [0, capY, plus(grip, times(0.5, less(capHeight, capSeat)))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "shutterButton",
      }),
      // The seam at the top of the loop is fast to the end of the grip.
      wristStrap: rodPiece(plus(strapRadius, halfStrap), strapWidth, {
        matter: "fabric",
        color: colors.strap,
        bore: less(strapRadius, halfStrap),
        mount: [0, 0, times(-1, strapRadius)],
        sites: {
          wristStrap: {
            at: [0, 0, less(strapRadius, halfStrap)],
            facing: { out: [0, 0, -1], along: [0, 1, 0] },
            surface: { type: "point" },
            matter: "fabric",
          },
        },
        yields: params.sheet && { type: "sheet", along: "x", ...params.sheet },
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
    }, SELFIE_STICK_DRESS),
    moves: {
      extension: { type: "slide", range: [0, quantity("extension")], at: [0, floor, 0] },
      clampPitch: {
        type: "hinge",
        range: [times(-1, quantity("pitchTravel")), quantity("pitchTravel")],
        at: headAt,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        on: "extension",
      },
      ...clamp.moves,
      shutterButton: {
        type: "slide",
        range: [0, quantity("buttonTravel")],
        at: capTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
    },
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
      strapSeam: {
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "point" },
        matter: "fabric",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(stick, {
        bindings,
        draw: {
          family: "selfieStick",
          units: SELFIE_UNITS,
          laws: SELFIE_LAWS,
          limits: authoredLimits(SELFIE_UNITS, Object.fromEntries(
            [...Object.keys(main), ...lesser].map((name) => [name, `The object has a ${name}.`]),
          )),
          constraints,
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", stick),
  });
}
