import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { MOBILITY_AID_MODELS } from "../mobility-aid-geometry/MOBILITY_AID_MODELS";
import { WALKER_BANDS } from "../mobility-aid-geometry/WALKER_BANDS";
import { WALKER_FRAME_BUILD } from "../mobility-aid-geometry/WALKER_FRAME_BUILD";
import { WALKER_HANDLE_HEIGHTS } from "../mobility-aid-geometry/WALKER_HANDLE_HEIGHTS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AID_DRESSES } from "./AID_DRESSES";
import { rubberFoot } from "./rubberFoot";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Wall of the tubes, metres. With it the reference frame has its published mass. It stands for
 * the tubes that slide in each other and for the braces that are not shown.
 */
const WALL: number = 0.0031;

/** Density of a small wheel whose web is sunk on both sides, kg/m³. */
const WHEEL: number = 460;

/** Density of a side tube with the moulded grip on it, drawn as a full rod, kg/m³. */
const GRIP: number = 1130;

/** Diameter of a wheel's axle, of the tubes'. */
const AXLE: number = 0.35;

/**
 * A walking frame on two front wheels and two rear feet, open to the user at `-Z`. Each side
 * folds in about its front leg while its button is pressed, and is held again where it opens.
 */
export function declareWalkingFramePart(
  params: AutoMovieArchetypeWalker.IFramePartParams,
  reference: (typeof AutoMovieArchetypeWalker.REFERENCE)["standard"],
): IAutoMoviePartAssembly {
  const model: AutoMovieArchetypeWalker.Model = params.model ?? "adult";
  const { size, kg } = ownSizes(
    {
      diameter: reference.diameter,
      depth: reference.depth,
      wheelWidth: reference.wheelWidth,
      height: publishedSize(WALKER_HANDLE_HEIGHTS[model]),
      width: publishedSize(WALKER_BANDS.width),
      wheelDiameter: publishedSize(WALKER_BANDS.wheelDiameter),
      ...MOBILITY_AID_MODELS.walker[model],
    },
    params,
    [params.tubeWall, params.build],
  );
  const { fold, grip: thick } = { ...WALKER_FRAME_BUILD, ...params.build };
  const { diameter, depth, wheelWidth } = size;
  const tube: Measure = times(0.5, diameter);
  const palm: Measure = times(thick / 2, diameter);
  const wheel: Measure = times(0.5, size.wheelDiameter);
  const tubes = { matter: "aluminium", bore: less(tube, params.tubeWall ?? WALL) } as const;
  const x: Measure = times(0.5, less(size.width, diameter));
  const frontZ: Measure = less(times(0.5, depth), wheel);
  const backZ: Measure = times(-0.5, less(depth, diameter));
  // A grip's top stands at the handle height.
  const top: Measure = less(size.height, palm);
  const side: Measure = less(frontZ, backZ);

  const pieces: Record<string, IObjectPart.IPiece> = {
    front: rodPiece(tube, times(2, x), {
      ...tubes,
      at: [0, top, frontZ],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    tip: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: { type: "point" } },
  };
  const bands: Record<string, NonNullable<IObjectPart["bands"]>[string]> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  for (const [name, own, sign] of [["left", "Left", 1], ["right", "Right", -1]] as const) {
    const [out, on, spin] = [times(sign, x), `${name}Fold`, `${name}WheelSpin`];
    const foot = rubberFoot(tube, [out, 0, backZ], { on });
    pieces[`legFront${own}`] = rodPiece(tube, less(top, wheel), {
      ...tubes,
      at: [out, times(0.5, plus(wheel, top)), frontZ],
    });
    pieces[`legBack${own}`] = rodPiece(tube, less(top, foot.seat), {
      ...tubes,
      at: [out, times(0.5, plus(foot.seat, top)), backZ],
      on,
    });
    pieces[`foot${own}`] = foot.piece;
    const grip: IObjectPart.Point = [out, top, times(0.5, plus(frontZ, backZ))];
    pieces[`${name}Grip`] = rodPiece(palm, side, {
      matter: "plastic",
      kgPerM3: GRIP,
      at: grip,
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      on,
    });
    // The wheel rolls along the inner side of its leg.
    const hub: IObjectPart.Point = [
      times(sign, less(x, plus(tube, times(0.5, wheelWidth)))),
      wheel,
      frontZ,
    ];
    pieces[`${name}Wheel`] = rodPiece(wheel, wheelWidth, {
      matter: "plastic",
      kgPerM3: WHEEL,
      at: hub,
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      on: spin,
    });
    pieces[`${name}Axle`] = rodPiece(times(AXLE / 2, diameter), plus(tube, times(0.5, wheelWidth)), {
      matter: "steel",
      at: [times(sign, less(x, times(0.5, plus(tube, times(0.5, wheelWidth))))), wheel, frontZ],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
    moves[on] = {
      type: "hinge",
      range: [0, fold[name]],
      at: [out, 0, frontZ],
      turn: sign === 1 ? OBJECT_TURNS.IDENTITY : OBJECT_TURNS.Y_TO_NEG_Y,
    };
    moves[spin] = {
      type: "hinge",
      range: "endless",
      at: hub,
      turn: OBJECT_TURNS.Y_TO_POS_X,
    };
    bands[`${name}Road`] = {
      on: spin,
      radius: wheel,
      interval: [times(-0.5, wheelWidth), times(0.5, wheelWidth)],
      matter: "plastic",
    };
    sites[`${name}Grip`] = bodyGrip(grip, "z+y", side, palm, { matter: "plastic", on });
    sites[`${name}Foot`] = foot.contact;
    couplings.push({
      type: "latch",
      id: `${on}Lock`,
      locked: { of: on },
      by: { of: `${name}Release` },
      free: { least: 1, most: 1 },
    });
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, AID_DRESSES),
    moves,
    sites,
    bands,
    rig: {
      channels: ["leftRelease", "rightRelease"].map(releaseChannel),
      couplings,
      symmetries: sidesAlike(
        ["Grip", "Foot", "Fold", "WheelSpin"].map((name) => [`left${name}`, `right${name}`]),
      ),
    },
  });
}
