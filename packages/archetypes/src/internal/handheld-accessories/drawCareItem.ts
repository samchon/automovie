import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { GROOMING_PROP_DRAW_BANDS } from "./GROOMING_PROP_DRAW_BANDS";
import { GROOMING_PROP_DRAW_MODELS } from "./GROOMING_PROP_DRAW_MODELS";
import { GROOMING_PROP_DRAW_TUBE_LENGTHS } from "./GROOMING_PROP_DRAW_TUBE_LENGTHS";
import { GROOMING_PROP_DRAW_UNITS } from "./GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";
import { LIPSTICK_CUTS } from "./LIPSTICK_CUTS";

/**
 * The dimensions of a personal-care item.
 *
 * A tube is one of Alltub's diameters with its length in that diameter's own
 * range, and a razor one of the two razors read, whole. Either may be its
 * author's own.
 */
export function drawCareItem(
  kind: GroomingPropDrawKind,
  params: Readonly<Partial<Record<GroomingPropDrawDimension, number>>> & {
    readonly model?: GroomingPropDrawModel | "specimen";
  },
  seed: number | undefined,
): IAutoMovieModelDraw<GroomingPropDrawDimension> {
  const span: Limit = authoredLimit("m", "Measured specimen span.");
  const mass: Limit = authoredLimit("kg", "Complete item on the scale.");
  /** A size of a part that stays inside another size. */
  const within = (
    source: string,
    maximum: GroomingPropDrawDimension,
    open: Limit["open"] = "both",
  ): Limit => ({ ...span, maximum, open, source });
  const degrees = (source: string): Limit => authoredLimit("degrees", source);
  const sheet = { length: span, width: span, thickness: span, mass } as const;
  const head = {
    headLength: within("The head leaves a positive handle length.", "length"),
    headHeight: span,
  } as const;
  return {
    family: "careItem",
    units: GROOMING_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          tissue: { limits: sheet },
          comb: {
            limits: {
              ...sheet,
              toothHeight: within("The spine stands over the teeth.", "width"),
              toothThickness: within(
                "The teeth are no thicker than the spine.",
                "thickness",
                "minimum",
              ),
              toothWidth: span,
              toothGap: span,
            },
            laws: {
              toothHeight: scaled(0.6, quantity("width")),
              toothThickness: scaled(0.6, quantity("thickness")),
              toothWidth: scaled(0.6, quantity("thickness")),
              toothGap: scaled(0.4, quantity("thickness")),
            },
          },
          toothbrush: {
            limits: {
              ...head,
              length: span,
              width: span,
              mass,
              bristleHeight: within(
                "The bristles stand on a head plate.",
                "headHeight",
              ),
              tuftGap: span,
            },
            laws: {
              bristleHeight: scaled(0.6, quantity("headHeight")),
              tuftGap: scaled(0.08, quantity("width")),
            },
          },
          tube: {
            limits: {
              mass,
              capLength: within(
                "The cap leaves a positive barrel length.",
                "length",
              ),
              capDiameter: within(
                "The cap fits within the tube envelope.",
                "width",
                "minimum",
              ),
              capTravel: degrees("Measured turn from closed to release."),
            },
            choices: {
              model: modelChoice<GroomingPropDrawDimension>(
                params.model,
                GROOMING_PROP_DRAW_MODELS.tube,
                GROOMING_PROP_DRAW_UNITS,
                { length: span, width: span },
                Object.fromEntries(
                  Object.entries<IAutoMovieModelBand | IAutoMovieModelValue>(
                    GROOMING_PROP_DRAW_TUBE_LENGTHS,
                  ).map(([model, length]) => [model, { bands: { length } }]),
                ),
              ),
            },
          },
          razor: {
            limits: {
              ...head,
              width: span,
              headWidth: span,
              bladeRise: span,
              pivot: {
                ...degrees("The cartridge tilts back on the handle."),
                maximum: 90,
              },
            },
            choices: {
              model: modelChoice<GroomingPropDrawDimension>(
                params.model,
                GROOMING_PROP_DRAW_MODELS.razor,
                GROOMING_PROP_DRAW_UNITS,
                { length: span, mass },
              ),
            },
          },
          lipstick: {
            bands: GROOMING_PROP_DRAW_BANDS.lipstick,
            limits: {
              mass,
              exposure: within("The bullet turns down into its case.", "bore"),
              tipDiameter: within("The bullet fits inside the case.", "width"),
              turn: degrees("Turn from the bullet in to the bullet out."),
              baseLength: within(
                "The case stands over the ring that turns it.",
                "caseLength",
              ),
              // Only a capped lipstick has a cap to measure.
              ...(params.capLength === undefined
                ? {}
                : {
                    capLength: {
                      ...span,
                      minimum: "exposure",
                      source: "The cap covers the bullet.",
                    } satisfies Limit,
                  }),
            },
            laws: {
              ...LIPSTICK_CUTS.laws,
              baseLength: scaled(0.35, quantity("caseLength")),
              bore: difference(quantity("caseLength"), quantity("baseLength")),
              length: sum(
                quantity("caseLength"),
                quantity(
                  params.capLength === undefined ? "exposure" : "capLength",
                ),
              ),
            },
          },
        },
      },
    },
  };
}

type Limit = IAutoMovieModelLimit<GroomingPropDrawDimension>;
