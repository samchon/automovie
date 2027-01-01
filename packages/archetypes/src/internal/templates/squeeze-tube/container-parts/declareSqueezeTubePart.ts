import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSqueezeTube } from "../../../../templates/props/AutoMovieArchetypeSqueezeTube";
import { authoredLimit } from "../authored-measures/authoredLimit";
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
import { rodPiece } from "../object-parts/rodPiece";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";

type Measure = IObjectPart.Measure;

/** A filled tube along `+Z` whose cap turns on a nozzle that stands still. */
export function declareSqueezeTubePart(
  params: AutoMovieArchetypeSqueezeTube.IPartParams,
  published: Pick<
    typeof AutoMovieArchetypeSqueezeTube,
    "REFERENCE" | "MODELS" | "LENGTHS"
  >,
): IAutoMoviePartAssembly {
  const reference = published.REFERENCE;
  const size = {
    length: { dimension: "length" },
    width: { dimension: "width" },
    capDiameter: { dimension: "capDiameter" },
    capLength: { dimension: "capLength" },
  } as const;
  const original = params.model === undefined && params.matter === undefined &&
    params.width === undefined && params.length === undefined &&
    params.capLength === undefined && params.capDiameter === undefined;
  const kg = params.kg ?? (original ? reference.mass : undefined);
  const widthLimit = authoredLimit<string>("m", "The tube has a positive barrel diameter.");
  const lengthLimit = authoredLimit<string>("m", "The capped tube has a positive length.");
  const models = Object.fromEntries(Object.entries(published.MODELS).map(([name, row]) => {
    const band = published.LENGTHS[name as keyof typeof published.LENGTHS];
    return [name, {
      ...(params.width === undefined && { figures: { width: row.width } }),
      ...(params.length === undefined && band && { laws: { length: bandMiddle(band) } }),
      limits: {
        ...(params.width !== undefined && { width: widthLimit }),
        ...(params.length !== undefined && { length: lengthLimit }),
      },
    }] as const;
  }));
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const radius: Measure = scaled<string>(0.5, size.width);
  const shoulder: Measure = difference<string>(size.length, size.capLength);
  const cap: Measure = scaled<string>(0.5, size.capDiameter);
  const nozzle: Measure = scaled<string>(NOZZLE, cap);
  const roof: Measure = scaled<string>(ROOF, size.capLength);
  const reach: Measure = difference<string>(size.capLength, roof);
  const turn: IObjectPart.Turn = OBJECT_TURNS.Y_TO_POS_Z;
  const tube = declareObjectPart({
    kg,
    pieces: {
      barrel: rodPiece(radius, shoulder, {
        matter,
        yields: params.squeeze,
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
        range: [0, { dimension: "capTravel" }],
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
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(tube, {
        bindings: {
          ...(params.width !== undefined && { width: params.width }),
          ...(params.length !== undefined && { length: params.length }),
          capLength: params.capLength ?? reference.capLength,
          capDiameter: params.capDiameter ?? reference.capDiameter,
          capTravel: params.capTravel ?? reference.capTravel,
        },
        draw: {
          family: "squeezeTube",
          units: { width: "m", length: "m", capLength: "m", capDiameter: "m", capTravel: "degrees" },
          choices: {
            model: {
              value: params.model ?? "alltub25",
              options: {
                ...models,
                specimen: {
                  limits: {
                    width: authoredLimit<string>("m", "A specimen states its barrel diameter."),
                    length: authoredLimit<string>("m", "A specimen states its capped length."),
                  },
                },
              },
            },
          },
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", tube),
  });
}

/** The nozzle's radius as a share of the cap's, and the thickness of the cap's end of its length. Estimates. */
const NOZZLE = 0.75;
const ROOF = 0.1;
