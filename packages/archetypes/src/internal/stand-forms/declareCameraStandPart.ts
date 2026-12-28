import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { MEASURE } from "../authored-measures/MEASURE";
import { CAMERA_STAND_BUILD } from "../camera-stand/CAMERA_STAND_BUILD";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { sprungClampPieces } from "./sprungClampPieces";
import { torusPiece } from "./torusPiece";
import { tripodLegs } from "./tripodLegs";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The legs, the column and its sleeve: aluminium tubes, drawn as full rods. With this density
 * the reference tripod has its reference mass, kg/m³.
 */
const TUBES = { matter: "aluminium", kgPerM3: 1690 } as const;

/**
 * Density of the ring light's hollow housing with the lamps in it, kg/m³. With it the
 * reference ring light stand has its reference mass.
 */
const LAMP: number = 376;

/** The housing of a ring light, its diffuser sunk behind two lips: out of and along its tube. */
const HOUSING = [
  [-0.64, -1],
  [0.64, -1],
  [0.9, -0.88],
  [1, -0.6],
  [1, 0.6],
  [0.9, 0.88],
  [0.72, 1],
  [0.6, 1],
  [0.56, 0.8],
  [-0.56, 0.8],
  [-0.6, 1],
  [-0.72, 1],
  [-0.9, 0.88],
  [-1, 0.6],
  [-1, -0.6],
  [-0.9, -0.88],
] as const;

/** A telescoping tripod with a sprung clamp on a pan and tilt head, plain or in a ring light. */
export function declareCameraStandPart(
  params: AutoMovieArchetypeCameraStand.IPartParams,
  reference: typeof AutoMovieArchetypeCameraStand.REFERENCE,
): IAutoMoviePartAssembly {
  const ringed: boolean = params.kind === "ringLightStand";
  const { size, kg } = ringed
    ? ownSizes(reference.ringLightStand, params)
    : ownSizes({ ...reference.tripod, ringDiameter: 0, ringThickness: 0 }, params);
  const build: AutoMovieArchetypeCameraStand.IBuild = {
    ...CAMERA_STAND_BUILD,
    ...params.build,
  };
  const { leg } = build;
  const { hubHeight, legDiameter, columnDiameter, columnHeight, overlap } = size;
  const column: Measure = times(0.5, columnDiameter);
  const sleeve: Measure = times(build.sleeve / 2, columnDiameter);
  const collar: Measure = less(columnHeight, overlap);
  const inner: Measure = less(collar, overlap);
  const pivot: Measure = times(leg.pivot, columnDiameter);
  const legs = tripodLegs({
    pivot: { y: hubHeight, out: pivot },
    reach: times(0.5, size.spread),
    radius: times(0.5, legDiameter),
    rod: times(leg.rod / 2, legDiameter),
    upper: leg.upper,
    lower: leg.lower,
    first: 180,
    fold: leg.fold,
    draw: times(leg.draw, hubHeight),
    matter: TUBES,
  });

  // The clamp stands on the head. In a ring light half the phone stands under the ring's middle.
  const headTop: Measure = plus(columnHeight, column);
  const tube: Measure = times(0.5, size.ringThickness);
  const ringRadius: Measure = times(0.5, size.ringDiameter);
  const ringY: Measure = plus(headTop, ringRadius, tube);
  const foot: Measure = ringed
    ? less(ringY, plus(times(0.5, size.clampHeight), size.plateThickness))
    : headTop;
  const clamp = sprungClampPieces(
    {
      width: size.plateWidth,
      depth: size.plateDepth,
      thickness: size.plateThickness,
      opening: size.clampHeight,
      travel: size.clampTravel,
      backWidth: times(build.clamp.back, size.plateWidth),
      bevel: times(build.clamp.bevel, size.plateThickness),
    },
    foot,
    "tilt",
  );

  const knob: Measure = times(build.knob, size.switchDiameter);
  const knobY: Measure = less(inner, times(build.knobBelow, size.switchDiameter));
  const knobTop: IObjectPart.IPlaced = {
    at: [0, knobY, plus(sleeve, knob)],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  };
  const head: IObjectPart.Point = [0, columnHeight, 0];
  return declareObjectPart({
    kg,
    pieces: {
      ...legs.pieces,
      hub: rodPiece(plus(pivot, times(0.5, legDiameter)), legDiameter, {
        matter: "plastic",
        at: [0, hubHeight, 0],
      }),
      sleeve: rodPiece(sleeve, less(collar, hubHeight), {
        ...TUBES,
        bore: times(build.bore / 2, columnDiameter),
        at: [0, times(0.5, plus(hubHeight, collar)), 0],
      }),
      column: rodPiece(column, less(columnHeight, inner), {
        ...TUBES,
        at: [0, times(0.5, plus(inner, columnHeight)), 0],
        on: "height",
      }),
      head: {
        shape: { type: "sphere", radius: column },
        volume: times((4 / 3) * Math.PI, times(column, times(column, column))),
        matter: "plastic",
        at: head,
        on: "pan",
      },
      ...clamp.pieces,
      powerKnob: rodPiece(times(0.5, size.switchDiameter), knob, {
        matter: "plastic",
        at: [0, knobY, plus(sleeve, times(0.5, knob))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "powerSwitch",
      }),
      ...(ringed
        ? {
            ring: {
              ...torusPiece(ringRadius, tube, {
                matter: "plastic",
                kgPerM3: LAMP,
                at: [0, ringY, 0],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
                on: "tilt",
              }),
              drawing: {
                type: "revolve" as const,
                profile: HOUSING.map(([out, along]) => ({
                  x: plus(ringRadius, times(out, tube)),
                  y: times(along, tube),
                })),
              },
            },
            clampPost: rodPiece(times(build.post / 2, columnDiameter), less(foot, headTop), {
              ...TUBES,
              at: [0, times(0.5, plus(headTop, foot)), 0],
              on: "tilt",
            }),
          }
        : {}),
    },
    moves: {
      ...legs.moves,
      height: { type: "slide", range: [0, size.columnTravel], at: [0, inner, 0] },
      pan: {
        type: "hinge",
        range: [times(-1, size.panTravel), size.panTravel],
        at: head,
        on: "height",
      },
      tilt: {
        type: "hinge",
        range: [times(-1, size.tiltUp), size.tiltDown],
        at: head,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        on: "pan",
      },
      ...clamp.moves,
      powerSwitch: {
        type: "slide",
        range: [0, size.switchTravel],
        at: knobTop.at,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
    },
    sites: {
      ...legs.sites,
      mount: clamp.mount,
      lensTarget: {
        at: [0, plus(foot, size.plateThickness, times(0.5, size.clampHeight)), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        on: "tilt",
      },
      heightCollar: bodyGrip([0, less(collar, times(0.5, overlap)), 0], "y+z", overlap, sleeve, {
        matter: "aluminium",
      }),
      powerSwitch: {
        ...knobTop,
        surface: { type: "round", radius: times(0.5, size.switchDiameter) },
        matter: "plastic",
        on: "powerSwitch",
      },
    },
  });
}
