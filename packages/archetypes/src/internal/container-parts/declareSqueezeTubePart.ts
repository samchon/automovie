import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { capPiece } from "../object-parts/capPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

/** A filled tube along `+Z` whose cap turns on a nozzle that stands still. */
export function declareSqueezeTubePart(
  params: AutoMovieArchetypeSqueezeTube.IPartParams,
  published: Pick<
    typeof AutoMovieArchetypeSqueezeTube,
    "REFERENCE" | "MODELS" | "LENGTHS"
  >,
): IAutoMoviePartAssembly {
  const { capTravel, ...reference } = published.REFERENCE;
  const model =
    params.model === undefined || params.model === "specimen"
      ? "alltub25"
      : params.model;
  const { size, kg } = ownSizes(
    {
      ...reference,
      width: published.MODELS[model].width!,
      length: bandMiddle(published.LENGTHS[model]!),
    },
    params,
    [params.model, params.matter],
  );
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const radius: Measure = scaled<string>(0.5, size.width);
  const shoulder: Measure = difference<string>(size.length, size.capLength);
  const cap: Measure = scaled<string>(0.5, size.capDiameter);
  const nozzle: Measure = scaled<string>(NOZZLE, cap);
  const roof: Measure = scaled<string>(ROOF, size.capLength);
  const reach: Measure = difference<string>(size.capLength, roof);
  const turn: IObjectPart.Turn = OBJECT_TURNS.Y_TO_POS_Z;
  return declareObjectPart({
    kg,
    pieces: {
      barrel: rodPiece(radius, shoulder, {
        matter,
        turn,
        at: [0, 0, scaled<string>(0.5, shoulder)],
        drawing: turnedForm([
          [0.72, 0],
          [0.94, 0.09],
          [1, 0.25],
          [1, 0.91],
          [0.62, 1],
        ]),
      }),
      nozzle: rodPiece(nozzle, reach, {
        matter: "plastic",
        turn,
        at: [0, 0, sum<string>(shoulder, scaled<string>(0.5, reach))],
        drawing: ROUND_DRESSES.bar,
      }),
      cover: capPiece(
        {
          radius: cap,
          top: cap,
          height: size.capLength,
          wall: difference<string>(cap, nozzle),
          roof,
        },
        {
          matter: "plastic",
          turn,
          on: "cap",
          at: [0, 0, shoulder],
          drawing: ROUND_DRESSES.knurled,
        },
      ),
    },
    moves: {
      cap: {
        type: "hinge",
        at: [0, 0, shoulder],
        turn,
        range: [0, params.capTravel ?? capTravel],
      },
    },
    sites: {
      grip: bodyGrip(
        [0, 0, scaled<string>(0.5, shoulder)],
        "z+y",
        scaled<string>(0.7, shoulder),
        radius,
        { matter },
      ),
      face: {
        at: [0, 0, sum<string>(shoulder, reach)],
        turn,
        surface: { type: "round", radius: nozzle },
      },
      capGrip: {
        ...bodyGrip(
          [0, 0, sum<string>(shoulder, scaled<string>(0.5, size.capLength))],
          "z+y",
          size.capLength,
          cap,
          { matter: "plastic" },
        ),
        on: "cap",
      },
    },
  });
}

/** The nozzle's radius as a share of the cap's, and the thickness of the cap's end of its length. Estimates. */
const NOZZLE = 0.75;
const ROOF = 0.1;
