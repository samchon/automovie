import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { openLaws } from "../authored-measures/openLaws";
import { scaled } from "../authored-measures/scaled";
import { GROOMING_PROP_DRAW_BANDS } from "./GROOMING_PROP_DRAW_BANDS";
import { GROOMING_PROP_DRAW_MODELS } from "./GROOMING_PROP_DRAW_MODELS";
import { GROOMING_PROP_DRAW_TUBE_LENGTHS } from "./GROOMING_PROP_DRAW_TUBE_LENGTHS";
import { GROOMING_PROP_DRAW_UNITS } from "./GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { GroomingPropDrawFigures } from "./GroomingPropDrawFigures";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";

/**
 * The dimensions of a personal-care item.
 *
 * A tube is one of Alltub's diameters with its length in that diameter's own
 * range. A razor is one of the two razors read, whole.
 */
export function drawCareItem(
  kind: GroomingPropDrawKind,
  params: Readonly<Partial<Record<GroomingPropDrawDimension, number>>> & {
    readonly model?: GroomingPropDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<GroomingPropDrawDimension> {
  const span = {
    required: true, unit: "m", minimum: 0, maximum: null, open: "minimum",
    source: "Measured specimen span.",
  } as const;
  const mass = { ...span, unit: "kg", source: "Complete item on the scale." } as const;
  const sheet = { limits: { length: span, width: span, thickness: span, mass } } as const;
  const head = {
    headLength: { ...span, maximum: "length", open: "both", source: "The head leaves a positive handle length." },
    headHeight: span,
  } as const;
  const option = (
    name: GroomingPropDrawKind,
  ): IAutoMovieModelOption<GroomingPropDrawDimension> => ({

    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<GroomingPropDrawFigures>(
            GROOMING_PROP_DRAW_MODELS[name] ?? {},
          ).map(([model, figures]) => {
            const length =
              GROOMING_PROP_DRAW_TUBE_LENGTHS[model as GroomingPropDrawModel];
            return [
              model,
              length === undefined
                ? { figures }
                : { figures, bands: { length } },
            ];
          }),
        ),
      },
    },
  });
  return {
    family: "careItem",
    units: GROOMING_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          tissue: sheet,
          comb: {
            limits: {
              ...sheet.limits,
              ...(params.toothHeight === undefined ? {} : {
                toothHeight: { ...span, maximum: "width", open: "both", source: "The spine stands over the teeth." },
              }),
              ...(params.toothThickness === undefined ? {} : {
                toothThickness: { ...span, maximum: "thickness", source: "The teeth are no thicker than the spine." },
              }),
              ...(params.toothWidth === undefined ? {} : { toothWidth: span }),
              ...(params.toothGap === undefined ? {} : { toothGap: span }),
            },
            laws: openLaws<GroomingPropDrawDimension>(params, {
              toothHeight: scaled<GroomingPropDrawDimension>(0.6, { dimension: "width" }),
              toothThickness: scaled<GroomingPropDrawDimension>(0.6, { dimension: "thickness" }),
              toothWidth: scaled<GroomingPropDrawDimension>(0.6, { dimension: "thickness" }),
              toothGap: scaled<GroomingPropDrawDimension>(0.4, { dimension: "thickness" }),
            }),
          },
          toothbrush: { limits: { ...head, length: span, width: span, mass } },
          tube: {
            ...option("tube"),
            limits: {
              mass,
              capLength: { ...span, maximum: "length", open: "both", source: "The cap leaves a positive barrel length." },
              capDiameter: { ...span, maximum: "width", source: "The cap fits within the tube envelope." },
              capTravel: { ...span, unit: "degrees", source: "Measured turn from closed to release." },
            },
          },
          razor: { ...option("razor"), limits: { ...head, width: span, headWidth: span } },
          lipstick: {
            bands: GROOMING_PROP_DRAW_BANDS.lipstick,
            limits: {
              mass, exposure: span,
              tipDiameter: { ...span, maximum: "width", open: "both", source: "The bullet fits inside the case." },
            },
            laws: { length: { operator: "+", left: { dimension: "caseLength" }, right: { dimension: "exposure" } } },
          },
        },
      },
    },
  };
}
