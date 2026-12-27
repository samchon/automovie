import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Thickness of the ground edge, of the blade's; an estimate. */
const EDGE: number = 0.04;

/** A chisel on its butt, its edge at the top on the flat side of the blade toward `-Z`. */
export function declareChiselPart(
  params: AutoMovieArchetypeWoodworkingTool.IChiselPartParams,
  reference: (typeof AutoMovieArchetypeWoodworkingTool.REFERENCE)["chisel"],
  build: AutoMovieArchetypeWoodworkingTool.IChiselBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.handle]);
  const { handleLength, neckLength, shoulderLength } = size;
  const { bladeLength, bladeWidth, bladeThickness } = size;
  const neckEnd: Measure = sum<string>(handleLength, neckLength);
  const end: Measure = sum<string>(neckEnd, bladeLength);
  const half: Measure = scaled<string>(0.5, bladeLength);
  const thin: Measure = scaled<string>(EDGE, bladeThickness);
  const flat = { width: bladeWidth, depth: bladeThickness } as const;
  const handle = fitHandle(
    params.handle,
    { at: [0, handleLength, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    handleOf(size, build),
  );
  return declareObjectPart({
    kg,
    pieces: {
      neck: turnedPiece(
        [
          { y: 0, radius: scaled<string>(0.5, size.neckDiameter) },
          {
            y: difference<string>(neckLength, shoulderLength),
            radius: scaled<string>(0.5, bladeThickness),
          },
        ],
        { matter: "steel", at: [0, handleLength, 0] },
      ),
      shoulder: {
        // The box stands for the shoulder half way along it.
        ...boxPiece(
          [scaled<string>(0.5, sum<string>(bladeThickness, bladeWidth)), shoulderLength, bladeThickness],
          {
            matter: "steel",
            at: [0, difference<string>(neckEnd, scaled<string>(0.5, shoulderLength)), 0],
          },
        ),
        drawing: taperedDrawing([
          {
            y: scaled<string>(-0.5, shoulderLength),
            width: bladeThickness,
            depth: bladeThickness,
          },
          { y: scaled<string>(0.5, shoulderLength), ...flat },
        ]),
      },
      blade: {
        // The box stands for the blade before its one-sided bevel is ground.
        ...boxPiece([bladeWidth, bladeLength, bladeThickness], {
          matter: "steel",
          at: [0, sum<string>(neckEnd, half), 0],
        }),
        drawing: taperedDrawing([
          { y: scaled<string>(-1, half), ...flat },
          { y: difference<string>(half, size.bevelLength), ...flat },
          {
            y: half,
            width: bladeWidth,
            depth: thin,
            z: scaled<string>(-0.5, difference<string>(bladeThickness, thin)),
          },
        ]),
      },
      ...handle.pieces,
    },
    components: handle.components,
    sites: {
      bladeEdge: {
        at: [0, end, scaled<string>(-0.5, difference<string>(bladeThickness, thin))],
        surface: { type: "rectangle", width: bladeWidth, depth: thin },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}

/** The turned handle with its ferrule, held behind the ferrule and struck on its butt. */
function handleOf(
  size: Readonly<
    Record<
      | "handleLength"
      | "handleDiameter"
      | "buttDiameter"
      | "waistDiameter"
      | "ferruleLength"
      | "ferruleDiameter",
      Measure
    >
  >,
  { butt, waist }: AutoMovieArchetypeWoodworkingTool.IChiselBuild,
): Parameters<typeof fitHandle>[2] {
  const { handleLength, ferruleLength } = size;
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const foot: Measure = scaled<string>(0.5, size.buttDiameter);
  const free: Measure = difference<string>(handleLength, ferruleLength);
  return {
    pieces: {
      handle: turnedPiece(
        [
          { y: 0, radius: foot },
          { y: scaled<string>(butt, handleLength), radius },
          { y: scaled<string>(waist, handleLength), radius: scaled<string>(0.5, size.waistDiameter) },
          { y: handleLength, radius },
        ],
        { matter: "wood" },
      ),
      ferrule: rodPiece(scaled<string>(0.5, size.ferruleDiameter), ferruleLength, {
        matter: "steel",
        bore: radius,
        at: [0, difference<string>(handleLength, scaled<string>(0.5, ferruleLength)), 0],
      }),
    },
    sites: {
      grip: bodyGrip([0, scaled<string>(0.5, free), 0], "y-z", free, radius, { matter: "wood" }),
      strikeButt: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: foot },
        matter: "wood",
      },
    },
  };
}
