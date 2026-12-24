import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { openLaws } from "../authored-measures/openLaws";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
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
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Measured specimen span.",
  } as const;
  const mass = {
    ...span,
    unit: "kg",
    source: "Complete item on the scale.",
  } as const;
  const sheet = {
    limits: { length: span, width: span, thickness: span, mass },
  } as const;
  // An author's own tube or razor has no catalogue model.
  const own = params.model === undefined && params.length !== undefined &&
    (kind === "razor" || params.width !== undefined);
  const head = {
    headLength: {
      ...span,
      maximum: "length",
      open: "both",
      source: "The head leaves a positive handle length.",
    },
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
  const caseSizes = statedOrPublished<GroomingPropDrawDimension>(
    GROOMING_PROP_DRAW_BANDS.lipstick,
    GROOMING_PROP_DRAW_UNITS,
    params,
  );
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
          toothbrush: {
            limits: {
              ...head, length: span, width: span, mass,
              ...(params.bristleHeight === undefined ? {} : {
                bristleHeight: { ...span, maximum: "headHeight", open: "both", source: "The bristles stand on a head plate." },
              }),
              ...(params.tuftGap === undefined ? {} : { tuftGap: span }),
            },
            laws: openLaws<GroomingPropDrawDimension>(params, {
              bristleHeight: scaled<GroomingPropDrawDimension>(0.6, { dimension: "headHeight" }),
              tuftGap: scaled<GroomingPropDrawDimension>(0.08, { dimension: "width" }),
            }),
          },
          tube: {
            ...(own ? {} : option("tube")),
            limits: {
              ...(own ? { length: span, width: span } : {}),
              mass,
              capLength: { ...span, maximum: "length", open: "both", source: "The cap leaves a positive barrel length." },
              capDiameter: { ...span, maximum: "width", source: "The cap fits within the tube envelope." },
              capTravel: { ...span, unit: "degrees", source: "Measured turn from closed to release." },
            },
          },
          razor: {
            ...(own ? {} : option("razor")),
            limits: {
              ...(own ? { length: span, mass } : {}),
              ...head, width: span, headWidth: span, bladeRise: span,
              pivot: { ...span, unit: "degrees", maximum: 90, source: "The cartridge tilts back on the handle." },
            },
          },
          lipstick: {
            bands: caseSizes.bands,
            limits: {
              ...caseSizes.limits,
              mass,
              exposure: { ...span, maximum: "bore", open: "both", source: "The bullet turns down into its case." },
              tipDiameter: { ...span, maximum: "width", open: "both", source: "The bullet fits inside the case." },
              turn: { ...span, unit: "degrees", source: "Turn from the bullet in to the bullet out." },
              ...(params.baseLength === undefined ? {} : {
                baseLength: { ...span, maximum: "caseLength", open: "both", source: "The case stands over the ring that turns it." },
              }),
              ...(params.capLength === undefined ? {} : {
                capLength: { ...span, minimum: "exposure", source: "The cap covers the bullet." },
              }),
            },
            laws: {
              ...openLaws<GroomingPropDrawDimension>(params, {
                baseLength: scaled<GroomingPropDrawDimension>(0.35, { dimension: "caseLength" }),
              }),
              bore: { operator: "-", left: { dimension: "caseLength" }, right: { dimension: "baseLength" } },
              length: {
                operator: "+", left: { dimension: "caseLength" },
                right: { dimension: params.capLength === undefined ? "exposure" : "capLength" },
              },
            },
          },
        },
      },
    },
  };
}
