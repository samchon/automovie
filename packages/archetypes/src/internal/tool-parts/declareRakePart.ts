import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { shaftPiece } from "./shaftPiece";

type Measure = IObjectPart.Measure;

/** Estimated sizes of both heads, metres. A rake reads no height of a blade. */
const DETAIL = {
  rake: { headSize: 0.03, reach: 0.08, thickness: 0.01, handleDiameter: 0.028 },
  hoe: { headSize: 0.03, reach: 0.08, thickness: 0.003, handleDiameter: 0.028, bladeHeight: 0.1 },
} as const;

/** The comb: its tines, the gap between two of them in tines, and their root in the head bar. */
const COMB = { tines: 14, gap: 3, root: 0.25 } as const;

/** A garden rake on its level tines, or a hoe on the edge of its blade, both toward `+Z`. */
export function declareRakePart(
  params: AutoMovieArchetypeRake.IPartParams,
  reference: typeof AutoMovieArchetypeRake.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeRake.Kind = params.kind ?? "rake";
  const { size, kg } = ownSizes(
    { ...reference[kind], ...DETAIL[kind] } as Readonly<
      Record<keyof (typeof reference)["hoe"] | keyof (typeof DETAIL)["hoe"], number>
    >,
    params,
    kind === "hoe" ? [params.handle] : [params.handle, params.tines, params.tineGap],
  );
  const { width, headSize, reach, thickness } = size;
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const front: Measure = scaled<string>(0.5, headSize);
  const bladed: boolean = kind === "hoe";
  const stated = params.tines ?? COMB.tines;
  const top: Measure = bladed ? size.bladeHeight : headSize;
  const shaft = shaftPiece(top, size.length, radius, "wood");
  const handle = fitHandle(
    params.handle,
    { at: [0, top, 0] },
    { pieces: { handle: shaft.piece }, sites: { grip: shaft.grip } },
  );
  const face: IObjectPart.ISite = {
    at: [0, bladed ? 0 : scaled<string>(0.5, thickness), sum<string>(front, reach)],
    turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
    surface: { type: "rectangle", width: thickness, depth: width },
    matter: "steel",
  };
  const tool = declareObjectPart({
    groups: bladed ? [] : [{
      index: "tine",
      count: { name: "tines", value: stated, least: 2, reason: "A rake has two outer tines." },
      atFirst: { sites: { face } },
      each: {
        pieces: {
          "tine{tine}": tineOf(size, params.tineGap ?? COMB.gap),
        },
      },
    }],
    kg,
    pieces: dressPieces(
      {
        head: boxPiece([width, headSize, headSize], {
          matter: "steel",
          at: [0, difference<string>(top, front), 0],
        }),
        ...(bladed ? { blade: bladeOf(size) } : {}),
        ...handle.pieces,
      },
      [
        [/^handle$/, ROUND_DRESSES.bar],
        [/./, JOINERY_DRESSES.board],
      ],
    ),
    components: handle.components,
    sites: {
      ...(bladed ? { face } : {}),
      ...handle.sites,
    },
  });
  if (!bladed) return tool;
  // The short edge takes some of the height. The long edge has the remaining drop.
  return passedOn(tool, {
    bindings: { hoeReach: reach, hoeHeight: top, plate: thickness },
    draw: {
      family: "hoe",
      units: {
        hoeReach: "m", hoeHeight: "m", plate: "m", lean: "degrees", lipDrop: "m",
        lipDepth: "m", fall: "m", edgeLength: "m", edgeDepth: "m",
      },
      laws: {
        lean: { type: "inclination", run: "hoeHeight", rise: "hoeReach" },
        lipDrop: { type: "projection", length: "plate", angle: "lean", axis: "across" },
        lipDepth: { type: "projection", length: "plate", angle: "lean", axis: "along" },
        fall: { operator: "-", left: { dimension: "hoeHeight" }, right: { dimension: "lipDrop" } },
        edgeLength: { type: "incline", projection: "fall", angle: "lean", axis: "along" },
        edgeDepth: { type: "projection", length: "edgeLength", angle: "lean", axis: "across" },
      },
    },
  });
}

/** Level tines, whose tips lie `reach` before the head. */
function tineOf(
  size: Readonly<Record<"width" | "headSize" | "reach" | "thickness", Measure>>,
  gap: number,
): IObjectPart.IPiece {
  const count = { dimension: "{tine.count}" };
  const index = { dimension: "{tine}" };
  const root: Measure = scaled<string>(COMB.root, size.headSize);
  const gaps: Measure = difference<string>(count, 1);
  const width = quotient<string>(1, sum<string>(count, scaled<string>(gaps, gap)));
  const middle: Measure = scaled<string>(0.5, gaps);
  const pitch = scaled<string>(sum<string>(1, gap), width);
  return {
    ...boxPiece(
      [
        scaled<string>(width, size.width),
        size.thickness,
        sum<string>(size.reach, root),
      ],
      {
        matter: "steel",
        at: [
          scaled<string>(scaled<string>(difference<string>(middle, index), pitch), size.width),
          scaled<string>(0.5, size.thickness),
          sum<string>(
            scaled<string>(0.5, size.headSize),
            scaled<string>(0.5, difference<string>(size.reach, root)),
          ),
        ],
      },
    ),
    drawing: JOINERY_DRESSES.board,
  };
}

/** A plate that falls from the front of the head to its edge on the ground. */
function bladeOf(
  size: Readonly<
    Record<"width" | "headSize" | "reach" | "thickness" | "bladeHeight", Measure>
  >,
): IObjectPart.IPiece {
  const { width, headSize, reach, thickness, bladeHeight } = size;
  const depth: Measure = sum<string>({ dimension: "edgeDepth" }, { dimension: "lipDepth" });
  return boxPiece([width, { dimension: "edgeLength" }, thickness], {
    matter: "steel",
    at: [
      0,
      scaled<string>(0.5, bladeHeight),
      difference<string>(
        sum<string>(scaled<string>(0.5, headSize), reach),
        scaled<string>(0.5, depth),
      ),
    ],
    ...turnedFrame("x", scaled<string>(-1, { dimension: "lean" })),
  });
}
