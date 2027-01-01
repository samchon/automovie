import { CAMERA_STAND_REFERENCE } from "./CAMERA_STAND_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCameraStand } from "../../../../templates/props/AutoMovieArchetypeCameraStand";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { CAMERA_STAND_BUILD } from "../camera-stand/CAMERA_STAND_BUILD";
import { CAMERA_STAND_DRESS } from "../camera-stand/CAMERA_STAND_DRESS";
import { RING_LIGHT } from "../camera-stand/RING_LIGHT";
import { CAMERA_STAND_COLORS } from "../camera-stand/CAMERA_STAND_COLORS";
import { CAMERA_STAND_UNITS } from "../camera-stand/CAMERA_STAND_UNITS";
import { cameraStandConstraints } from "../camera-stand/cameraStandConstraints";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { withDraw } from "../part-templates/withDraw";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { sprungClampPieces } from "./sprungClampPieces";
import { torusPiece } from "./torusPiece";
import { tripodLegs } from "./tripodLegs";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const TUBES = { matter: "aluminium" } as const;

/** A telescoping tripod with a sprung clamp on a pan and tilt head, plain or in a ring light. */
export function declareCameraStandPart(
  params: AutoMovieArchetypeCameraStand.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCameraStand.REFERENCE = CAMERA_STAND_REFERENCE;
  const colors = { ...CAMERA_STAND_COLORS, ...params.colors };
  const light = params.kind === "ringLightStand"
    ? ownSizes(reference.ringLightStand, params, [params.build])
    : undefined;
  const { size, kg } = light ?? ownSizes(reference.tripod, params, [
    params.build?.sleeve, params.build?.bore, params.build?.knob, params.build?.knobBelow,
    params.build?.clamp, params.build?.leg,
  ]);
  const build: AutoMovieArchetypeCameraStand.IBuild = {
    ...CAMERA_STAND_BUILD,
    ...params.build,
  };
  const { leg } = build;
  const { mass: _referenceMass, ...bindings } = size;
  const hubHeight = quantity("hubHeight");
  const legDiameter = quantity("legDiameter");
  const columnDiameter = quantity("columnDiameter");
  const columnHeight = quantity("columnHeight");
  const overlap = quantity("overlap");
  const column: Measure = times(0.5, columnDiameter);
  const sleeve: Measure = times(times(0.5, build.sleeve), columnDiameter);
  const collar: Measure = less(columnHeight, overlap);
  const inner: Measure = less(collar, overlap);
  const pivot: Measure = times(leg.pivot, columnDiameter);
  const legs = tripodLegs({
    pivot: { y: hubHeight, out: pivot },
    reach: times(0.5, quantity("spread")),
    radius: times(0.5, legDiameter),
    rod: times(times(0.5, leg.rod), legDiameter),
    upper: leg.upper,
    lower: leg.lower,
    first: 180,
    fold: leg.fold,
    draw: times(leg.draw, hubHeight),
    matter: TUBES,
    tubeColor: colors.leg,
    rodColor: colors.tube,
  }, kg !== undefined);

  // The clamp stands on the head. In a ring light half the phone stands under the ring's middle.
  const headTop: Measure = plus(columnHeight, column);
  const ring = light && ringOnHead(headTop, quantity("ringDiameter"), quantity("ringThickness"));
  const foot: Measure = ring
    ? less(ring.y, plus(times(0.5, quantity("clampHeight")), quantity("plateThickness")))
    : headTop;
  const clamp = sprungClampPieces(
    {
      width: quantity("plateWidth"),
      depth: quantity("plateDepth"),
      thickness: quantity("plateThickness"),
      opening: quantity("clampHeight"),
      travel: quantity("clampTravel"),
      backWidth: times(build.clamp.back, quantity("plateWidth")),
      bevel: times(build.clamp.bevel, quantity("plateThickness")),
    },
    foot,
    "tilt",
    colors.clamp,
  );

  const knob: Measure = times(build.knob, quantity("switchDiameter"));
  const knobY: Measure = less(inner, times(build.knobBelow, quantity("switchDiameter")));
  const knobTop: IObjectPart.IPlaced = {
    at: [0, knobY, plus(sleeve, knob)],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  };
  const head: IObjectPart.Point = [0, columnHeight, 0];
  const stand = declareObjectPart({
    kg,
    components: legs,
    pieces: dressPieces({
      hub: rodPiece(plus(pivot, times(0.5, legDiameter)), legDiameter, {
        matter: "plastic",
        color: colors.hub,
        at: [0, hubHeight, 0],
      }),
      sleeve: rodPiece(sleeve, less(collar, hubHeight), {
        ...TUBES,
        color: colors.hub,
        bore: times(times(0.5, build.bore), columnDiameter),
        at: [0, times(0.5, plus(hubHeight, collar)), 0],
      }),
      column: rodPiece(column, less(columnHeight, inner), {
        ...TUBES,
        color: colors.tube,
        at: [0, times(0.5, plus(inner, columnHeight)), 0],
        on: "height",
      }),
      head: {
        shape: { type: "sphere", radius: column },
        matter: "plastic",
        color: colors.leg,
        at: head,
        on: "pan",
      },
      ...clamp.pieces,
      powerKnob: rodPiece(times(0.5, quantity("switchDiameter")), knob, {
        matter: "plastic",
        color: colors.knob,
        at: [0, knobY, plus(sleeve, times(0.5, knob))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "switchSlide",
      }),
      ...(ring
        ? {
            ring: {
              ...torusPiece(ring.radius, ring.tube, {
                matter: "plastic",
                color: colors.ring,
                at: [0, ring.y, 0],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
                on: "tilt",
              }),
              drawing: RING_LIGHT,
            },
            clampPost: rodPiece(times(times(0.5, build.post), columnDiameter), less(foot, headTop), {
              ...TUBES,
              color: colors.leg,
              at: [0, times(0.5, plus(headTop, foot)), 0],
              on: "tilt",
            }),
          }
        : {}),
    }, CAMERA_STAND_DRESS),
    moves: {
      height: { type: "slide", range: [0, quantity("columnTravel")], at: [0, inner, 0] },
      pan: {
        type: "hinge",
        range: [times(-1, quantity("panTravel")), quantity("panTravel")],
        at: head,
        on: "height",
      },
      tilt: {
        type: "hinge",
        range: [times(-1, quantity("tiltUp")), quantity("tiltDown")],
        at: head,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        on: "pan",
      },
      ...clamp.moves,
      switchSlide: {
        control: "powerSwitch",
        type: "slide",
        range: [0, quantity("switchTravel")],
        at: knobTop.at,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
    },
    sites: {
      mount: clamp.mount,
      lensTarget: {
        at: [0, plus(foot, quantity("plateThickness"), times(0.5, quantity("clampHeight"))), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        on: "tilt",
      },
      heightCollar: bodyGrip([0, less(collar, times(0.5, overlap)), 0], "y+z", overlap, sleeve, {
        matter: "aluminium",
      }),
      powerSwitch: {
        ...knobTop,
        surface: { type: "round", radius: times(0.5, quantity("switchDiameter")) },
        matter: "plastic",
        on: "switchSlide",
      },
    },
  });
  return withDraw(stand, {
    bindings,
    draw: {
      family: "cameraStand",
      units: CAMERA_STAND_UNITS,
      limits: authoredLimits(CAMERA_STAND_UNITS, Object.fromEntries(
        Object.keys(bindings).map((name) => [name, `A ${params.kind ?? "tripod"} has a ${name}.`]),
      )),
      constraints: cameraStandConstraints(build),
    },
  });
}

/** The bottom of the lamp housing rests on the head. */
function ringOnHead(top: Measure, diameter: Measure, thickness: Measure) {
  const radius: Measure = times(0.5, diameter);
  const tube: Measure = times(0.5, thickness);
  return { radius, tube, y: plus(top, radius, tube) };
}
