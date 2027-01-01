import type { IAutoMovieModelLimit, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeCamera } from "../../../../templates/props/AutoMovieArchetypeCamera";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import { CAMERA_BUILD } from "../handheld-electronics/CAMERA_BUILD";
import { CAMERA_MODELS } from "../handheld-electronics/CAMERA_MODELS";
import { CAMERA_MODEL_BUILDS } from "../handheld-electronics/CAMERA_MODEL_BUILDS";
import { CAMERA_UNITS } from "../handheld-electronics/CAMERA_UNITS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the case with the battery and the boards in it, kg/m³. With it both catalogue
 * cameras weigh what their makers state beside the lens, to a hundredth.
 */
const HOUSING: number = 1308;

/** How far a drawn window stands off the case, so that it shows, metres. */
const RELIEF: number = 0.00005;

/** An upright compact camera, its lens toward `+Z` and its round grip bar at `-X`. */
export function declareCameraPart(
  params: AutoMovieArchetypeCamera.IPartParams = {},
): IAutoMoviePartAssembly {
  const model: AutoMovieArchetypeCamera.Model = params.model ?? "grIII";
  const isSpecimen: boolean = params.sizes === "specimen";
  const statedMass: Measure | undefined = params.kg ?? params.mass;
  const { size, kg } = ownSizes(CAMERA_MODELS[model], params);
  const effectiveKg: Measure | undefined = statedMass ?? (isSpecimen ? undefined : kg);
  const { width, height, thickness } = size;
  const made: AutoMovieArchetypeCamera.IBuild = {
    ...CAMERA_BUILD,
    ...CAMERA_MODEL_BUILDS[model],
    ...params.build,
  };
  const { display, lens, shutter, viewfinder } = made;
  const half: Measure = times(0.5, thickness);
  const middle: Measure = times(0.5, height);
  const edge: Measure = times(-0.5, width);
  const barX: Measure = plus(edge, half);
  // The shutter key's well narrows to its floor under the key's stroke.
  const keyDepth: Measure = times(shutter.depth, thickness);
  const travel: Measure = times(shutter.travel, thickness);
  const well: Measure = times(scaled<never>(0.5, shutter.diameter), thickness);
  const mouth: Measure = less(height, plus(keyDepth, times(shutter.room, travel)));
  const keyRadius: Measure = times(shutter.key, well);
  const keyTop: IObjectPart.Point = [barX, height, 0];
  const shoulder: Measure = times(made.shoulderWidth, thickness);

  const barrel: Measure = less(size.depth, thickness);
  const barrelRadius: Measure = times(scaled<never>(0.5, lens.diameter), height);
  const bore: Measure = times(lens.glass, barrelRadius);
  const deep: Measure = times(difference<never>(1, lens.set), barrel);
  const lensAt = (along: Measure): IObjectPart.IPlaced => ({
    at: [plus(half, times(lens.x ?? 0, width)), times(sum<never>(0.5, lens.y ?? 0), height), plus(half, along)],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  });

  /** A dark window drawn on the front or on the back. */
  const window = (
    side: 1 | -1,
    x: Measure,
    y: Measure,
    across: number,
    up: number,
  ): IObjectPart.IPiece =>
    boxPiece([times(across, width), times(up, height), RELIEF], {
      matter: "glass",
      drawn: true,
      at: [x, y, times(side, plus(half, scaled<never>(0.5, RELIEF)))],
    });
  const screen: IObjectPart.Point = [
    plus(half, times(display.x ?? 0, width)),
    times(sum<never>(0.5, display.y ?? 0), height),
    times(-1, half),
  ];
  const finder: IObjectPart.Point | null =
    viewfinder === null
      ? null
      : [plus(half, times(viewfinder.x, width)), times(viewfinder.y, height), times(-1, half)];
  const rear = (at: IObjectPart.Point, across: number, up: number): IObjectPart.ISite => ({
    at,
    turn: OBJECT_TURNS.NEG_X_FACING_NEG_Z,
    surface: { type: "rectangle", width: times(across, width), depth: times(up, height) },
    matter: "glass",
  });
  const assembly = declareObjectPart({
    kg: effectiveKg,
    pieces: dressPieces(
      {
        body: boxPiece([less(width, thickness), height, thickness], {
          matter: "plastic",
          kgPerM3: HOUSING,
          at: [half, middle, 0],
        }),
        grip: turnedPiece(
          [
            { y: 0, radius: half },
            { y: less(mouth, travel), radius: half },
            { y: mouth, radius: half, bore: well },
            { y: height, radius: half, bore: well },
          ],
          { matter: "plastic", kgPerM3: HOUSING, at: [barX, 0, 0] },
        ),
        // It fills the wedges between the round bar and the flat body.
        shoulder: boxPiece([shoulder, height, times(made.shoulder, thickness)], {
          matter: "plastic",
          kgPerM3: HOUSING,
          at: [less(plus(edge, thickness), times(0.5, shoulder)), middle, 0],
        }),
        shutterKey: rodPiece(keyRadius, keyDepth, {
          matter: "aluminium",
          on: "button",
          at: [barX, less(height, times(0.5, keyDepth)), 0],
        }),
        lens: rodPiece(barrelRadius, barrel, {
          matter: "aluminium",
          bore,
          ...lensAt(times(0.5, barrel)),
        }),
        lensGlass: rodPiece(bore, deep, { matter: "glass", ...lensAt(times(0.5, deep)) }),
        display: window(-1, screen[0], screen[1], display.width, display.height),
        ...(viewfinder === null || finder === null
          ? {}
          : {
              viewfinderFront: window(1, finder[0], finder[1], viewfinder.width, viewfinder.height),
              viewfinderRear: window(-1, finder[0], finder[1], viewfinder.width, viewfinder.height),
            }),
      },
      FITTING_DETAILS.camera,
    ),
    moves: {
      button: {
        type: "slide",
        range: [0, travel],
        at: keyTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    sites: {
      buttonPush: {
        at: keyTop,
        surface: { type: "round", radius: keyRadius },
        matter: "aluminium",
        on: "button",
      },
      grip: bodyGrip([barX, middle, 0], "y-x", height, half, { matter: "plastic" }),
      // The front half of the edge leaves room for the hand before the photographer's face.
      support: bodyGrip(
        [times(0.5, width), middle, times(0.25, thickness)],
        "z-y",
        half,
        middle,
        { matter: "plastic" },
      ),
      lens: {
        ...lensAt(barrel),
        surface: { type: "round", radius: barrelRadius },
        matter: "aluminium",
      },
      face: rear(screen, display.width, display.height),
      ...(viewfinder === null || finder === null
        ? {}
        : { viewfinder: rear(finder, viewfinder.width, viewfinder.height) }),
    },
  });
  const fixed: Partial<Record<AutoMovieArchetypeCamera.Dimension, number>> = {};
  const putFixed = (key: AutoMovieArchetypeCamera.Dimension, value: Measure | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  putFixed("width", isSpecimen ? params.width : width);
  putFixed("height", isSpecimen ? params.height : height);
  putFixed("thickness", isSpecimen ? params.thickness : thickness);
  putFixed("depth", isSpecimen ? params.depth : size.depth);
  putFixed("mass", effectiveKg);
  const limits: Partial<Record<AutoMovieArchetypeCamera.Dimension, IAutoMovieModelLimit<AutoMovieArchetypeCamera.Dimension>>> = {
    depth: AutoMovieArchetypeDraw.limitRange("m", "thickness", null, "The lens stands before the body.", {
      open: "minimum",
      required: true,
    }),
  };
  if (isSpecimen) {
    for (const key of Object.keys(CAMERA_UNITS) as AutoMovieArchetypeCamera.Dimension[]) {
      if (key === "depth") continue;
      limits[key] = AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeCamera.Dimension>(
        CAMERA_UNITS[key],
        0,
        null,
        `The specimen has a ${key}.`,
        { open: "minimum", required: true },
      );
    }
  }
  return {
    ...assembly,
    draw: AutoMovieArchetypeDraw.draw({
      family: "camera",
      units: CAMERA_UNITS,
      fixed,
      limits,
    }),
  };
}
