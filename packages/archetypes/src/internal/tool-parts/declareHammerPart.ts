import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { weighedPieces } from "../object-parts/weighedPieces";
import { buttHandle } from "./buttHandle";

type Measure = IObjectPart.Measure;

/** Estimated sizes of the head, metres. */
const HEAD = { headHeight: 0.03, headWidth: 0.028, headSpan: 0.11 } as const;

/** What lies behind the head, as estimated shares of its span, its width and its height. */
const PEEN = { length: 0.35, gap: 0.44, thickness: 0.15, drop: 0.45, neck: 0.7 } as const;

/** A hammer on its butt with the striking face toward `+Z`. */
export function declareHammerPart(
  params: AutoMovieArchetypeHammer.IPartParams,
  reference: typeof AutoMovieArchetypeHammer.REFERENCE,
): IAutoMoviePartAssembly {
  const peen = params.peen ?? "claw";
  const { length, gripDiameter, mass, headMass } = reference;
  const other = [
    peen === "claw" ? undefined : peen,
    params.peenLength,
    params.neckDiameter,
    params.clawGap,
    params.clawThickness,
    params.clawDrop,
  ];
  const head = ownSizes(
    { ...HEAD, mass: headMass },
    {
      headHeight: params.headHeight,
      headWidth: params.headWidth,
      headSpan: params.headSpan,
      kg: params.headMass,
    },
    other,
  );
  const { size, kg } = ownSizes({ ...HEAD, length, gripDiameter, mass }, params, [
    ...other,
    params.headMass,
    params.handle,
  ]);
  const { headHeight, headWidth, headSpan } = size;
  const foot: Measure = difference<string>(size.length, headHeight);
  const middle: Measure = difference<string>(size.length, scaled<string>(0.5, headHeight));
  const back: Measure = params.peenLength ?? scaled<string>(PEEN.length, headSpan);
  const block: Measure = peen === "plain" ? headSpan : difference<string>(headSpan, back);
  const end: Measure = scaled<string>(-0.5, headSpan);
  const handle = buttHandle(params.handle, {
    end: foot,
    radius: scaled<string>(0.5, size.gripDiameter),
    matter: "wood",
    atButt: true,
    ...(params.gripLength !== undefined ? { gripLength: params.gripLength } : {}),
  });
  const striking = weighedPieces("striking", head.kg, {
    head: boxPiece([headWidth, headHeight, block], {
      matter: "steel",
      at: [0, middle, scaled<string>(0.5, difference<string>(headSpan, block))],
      bevel: scaled<string>(0.12, headHeight),
    }),
    ...(peen === "claw" ? clawOf(params, size, back, middle) : {}),
    ...(peen === "ball" ? ballOf(params.neckDiameter, headHeight, back, middle, end) : {}),
  });
  return declareObjectPart({
    kg,
    pieces: { ...striking.pieces, ...handle.pieces },
    components: { ...striking.components, ...handle.components },
    sites: {
      face: {
        at: [0, middle, scaled<string>(0.5, headSpan)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: headWidth, depth: headHeight },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}

/** Two arms, bent down and thinned to their ends, with a slot that opens between them. */
function clawOf(
  params: AutoMovieArchetypeHammer.IPartParams,
  size: Readonly<Record<"headHeight" | "headWidth" | "headSpan", Measure>>,
  back: Measure,
  middle: Measure,
): Record<string, IObjectPart.IPiece> {
  const { headHeight, headWidth, headSpan } = size;
  const gap: Measure = params.clawGap ?? scaled<string>(PEEN.gap, headWidth);
  const thin: Measure = params.clawThickness ?? scaled<string>(PEEN.thickness, headHeight);
  const drop: Measure = params.clawDrop ?? scaled<string>(PEEN.drop, headHeight);
  const depthAt = (along: number): Measure =>
    sum<string>(scaled<string>(difference<string>(1, along), headHeight), scaled<string>(along, thin));
  const arm = (sign: 1 | -1): IObjectPart.IPiece => ({
    // The box stands for the arm half way along it. The arm runs along its `+Y`, its top to `+Z`.
    ...boxPiece(
      [scaled<string>(0.5, difference<string>(headWidth, scaled<string>(0.5, gap))), back, depthAt(0.5)],
      {
        matter: "steel",
        at: [
          scaled<string>(scaled<string>(0.25, sign), sum<string>(headWidth, scaled<string>(0.5, gap))),
          difference<string>(middle, scaled<string>(0.25, drop)),
          scaled<string>(-0.5, difference<string>(headSpan, back)),
        ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
    ),
    drawing: taperedDrawing(
      [
        {
          y: scaled<string>(-0.5, back),
          width: scaled<string>(0.5, headWidth),
          depth: headHeight,
          x: scaled<string>(scaled<string>(-0.125, sign), gap),
          z: scaled<string>(0.25, drop),
          curve: { segments: 4, bow: [0, scaled<string>(0.25, drop)] },
        },
        {
          y: scaled<string>(0.5, back),
          width: scaled<string>(0.5, difference<string>(headWidth, gap)),
          depth: thin,
          x: scaled<string>(scaled<string>(0.125, sign), gap),
          z: scaled<string>(-0.75, drop),
        },
      ],
    ),
  });
  return { clawLeft: arm(1), clawRight: arm(-1) };
}

/** A ball as high as the head on the end of its neck. */
function ballOf(
  neckDiameter: Measure | undefined,
  headHeight: Measure,
  back: Measure,
  middle: Measure,
  end: Measure,
): Record<string, IObjectPart.IPiece> {
  const radius: Measure = scaled<string>(0.5, headHeight);
  const at: Measure = sum<string>(end, radius);
  const neck: Measure = difference<string>(back, radius);
  return {
    neck: rodPiece(
      scaled<string>(0.5, neckDiameter ?? scaled<string>(PEEN.neck, headHeight)),
      neck,
      {
        matter: "steel",
        at: [0, middle, sum<string>(at, scaled<string>(0.5, neck))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      },
    ),
    ball: ballPiece(radius, { matter: "steel", at: [0, middle, at] }),
  };
}
