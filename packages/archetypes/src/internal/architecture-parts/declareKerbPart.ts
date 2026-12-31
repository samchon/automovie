import type {
  IAutoMovieModelBand,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { dressOf } from "../sport-parts/dressOf";
import { KERB_BANDS } from "../street-fixtures/KERB_BANDS";
import { KERB_COLOR } from "../street-fixtures/KERB_COLOR";
import { KERB_FORMS } from "../street-fixtures/KERB_FORMS";
import { KERB_UNITS } from "../street-fixtures/KERB_UNITS";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeKerb.Dimension;
type Measure = IStandingBodies.Measure;

const STEP_REFERENCE = { length: 1, mass: 60 } as const;

/** Declare a road kerb or free-standing concrete step as a reusable part. */
export function declareKerbPart(
  params: AutoMovieArchetypeKerb.IPartParams = { kind: "kerb" },
): IAutoMoviePartAssembly {
  const form: AutoMovieArchetypeKerb.IForm = params.form ?? KERB_FORMS[params.kind ?? "kerb"];
  const kind: AutoMovieArchetypeKerb.Kind | undefined = params.form === undefined ? (params.kind ?? "kerb") : undefined;
  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    kind === undefined ? {} : KERB_BANDS[kind];
  const color: string = params.color ?? form.color ?? KERB_COLOR;
  const battered: boolean =
    params.batterWidth !== undefined || params.batterHeight !== undefined;
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: authoredLimit("m", "The block has a height."),
    depth: authoredLimit("m", "The block has a depth."),
    length: authoredLimit("m", "The block has a length."),
    mass: authoredLimit("kg", "The block has a mass."),
    ...(form.bedded
      ? { unitHeight: authoredLimit("m", "The bedded kerb has a whole height.") }
      : {}),
    ...(battered
      ? {
          batterWidth: {
            ...authoredLimit("m", "The batter leaves a top to step on."),
            maximum: "depth",
            open: "both",
          },
          batterHeight: {
            ...authoredLimit("m", "The batter ends above the block's foot."),
            maximum: form.bedded ? "unitHeight" : "height",
            open: "both",
          },
        }
      : {}),
  };
  const constraints: IAutoMovieModelConstraint<Dimension>[] = form.bedded
    ? [
        {
          terms: { unitHeight: 1, height: -1 },
          minimum: 0,
          reason: "The kerb reaches down to the road.",
        },
      ]
    : [];
  const defaults = kind === "step" ? STEP_REFERENCE : {};
  const stated: Partial<Record<Dimension, Measure>> = {
    height: params.height,
    unitHeight: params.unitHeight,
    depth: params.depth,
    length: params.length,
    batterWidth: params.batterWidth,
    batterHeight: params.batterHeight,
    mass: params.mass,
  };
  return declareDrawnPart<Dimension>(
    {
      family: "kerb",
      units: KERB_UNITS,
      bands,
      limits,
      constraints,
    },
    sized<Dimension>(defaults, stated),
    ({ height, unitHeight, depth, length, batterWidth, batterHeight, mass }) => {
      const whole: Measure = form.bedded ? unitHeight : height;
      const tread: Measure = battered ? MEASURE.less(depth, batterWidth) : depth;
      const solid: IStandingBodies.Solid = battered
        ? {
            shape: {
              type: "loft",
              outer: [
                section(0, length, depth),
                section(MEASURE.less(whole, batterHeight), length, depth),
                section(whole, length, tread),
              ],
            },
            at: [0, MEASURE.less(height, whole), 0],
            material: "concrete",
            color,
            weight: { type: "allocated" },
          }
        : {
            shape: { type: "box", width: length, height: whole, depth },
            at: [0, MEASURE.less(height, MEASURE.times(0.5, whole)), MEASURE.times(0.5, depth)],
            material: "concrete",
            color,
            weight: { type: "allocated" },
            drawing: dressOf(FIXTURE_DETAILS.kerb, form.name),
          };
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: { [form.name]: solid },
            sites: {
              top: padSite([length, tread], [0, height, MEASURE.times(0.5, tread)], facing("+y")),
              edge: edgeSite(length, [0, height, tread], facing("+y", "+x")),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}

/** A level rectangle of the block, its back edge at `z = 0`. */
function section(
  y: Measure,
  length: Measure,
  depth: Measure,
): readonly IAutoMovieModelDeclaration.IBind<{ readonly x: number; readonly y: number; readonly z: number }, string>[] {
  const half: Measure = MEASURE.times(0.5, length);
  const other: Measure = MEASURE.times(-0.5, length);
  return [
    { x: other, y, z: 0 },
    { x: half, y, z: 0 },
    { x: half, y, z: depth },
    { x: other, y, z: depth },
  ];
}
