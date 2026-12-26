import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { figureOptions } from "../authored-measures/figureOptions";
import { limitWithin } from "../authored-measures/limitWithin";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BOW_BRACES } from "../stage-prop-geometry/BOW_BRACES";
import { BOW_CROSSBOW } from "../stage-prop-geometry/BOW_CROSSBOW";
import { BOW_MODELS } from "../stage-prop-geometry/BOW_MODELS";
import { BOW_UNITS } from "../stage-prop-geometry/BOW_UNITS";
import { BOW_WEIGHTS } from "../stage-prop-geometry/BOW_WEIGHTS";
import { BOW_BANDS } from "./BOW_BANDS";
import { BOW_COLORS } from "./BOW_COLORS";
import { HAND_BOW_BUILD } from "./HAND_BOW_BUILD";
import { declareCrossbow } from "./declareCrossbow";
import { declareHandBow } from "./declareHandBow";

/**
 * Declare a hand bow or a crossbow. A longbow is one of three read
 * approximations whole, a recurve one of its maker's two lengths with that
 * length's brace range, and a horse bow one of two read bows at one of its
 * maker's draw weights. The author's own sizes stand for any other bow.
 */
export function createBowArchetype(
  { detail, ...params }: AutoMovieArchetypeBow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const measure = authoredLimit<AutoMovieArchetypeBow.Dimension>(
    "m",
    "Supply the measured stage prop dimension in metres.",
  );
  const riser = limitWithin<AutoMovieArchetypeBow.Dimension>(
    "m",
    "length",
    "The rigid riser is a part of the bow's length.",
  );
  const build: AutoMovieArchetypeBow.IHandBow | null =
    params.kind === "crossbow"
      ? null
      : { ...HAND_BOW_BUILD[params.kind], ...params.build };
  const rigid = (build?.riser ?? null) === null ? {} : { riserLength: riser };
  const braced: boolean = params.brace !== undefined || (build?.brace ?? null) === null;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension> = {
    family: "bow",
    units: BOW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          longbow: {
            limits: {
              nockHeight: measure,
              ...rigid,
              ...(braced ? { brace: measure } : {}),
            },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeBow.Dimension>(
                params.sizes,
                BOW_BANDS.longbow,
                BOW_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_MODELS.longbow,
                      ),
                    },
                  },
                  fixes: ["mass", "draw"],
                },
              ),
            },
          },
          recurve: {
            limits: {
              depth: measure,
              mass: authoredLimit(
                "kg",
                "Weigh the complete bow, including both limbs.",
              ),
              draw: authoredLimit(
                "N",
                "Force stated for the selected limbs at the rated length.",
              ),
            },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeBow.Dimension>(
                params.sizes,
                BOW_BANDS.recurve,
                BOW_UNITS,
                { riserLength: riser },
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_MODELS.recurve,
                        {
                          hoyt68: { bands: BOW_BRACES.hoyt68! },
                          hoyt70: { bands: BOW_BRACES.hoyt70! },
                        },
                      ),
                    },
                  },
                  fixes: ["length", "riserLength", "brace"],
                },
              ),
            },
          },
          horseBow: {
            limits: { depth: measure, nockHeight: measure, ...rigid },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeBow.Dimension>(
                params.sizes,
                BOW_BANDS.horseBow,
                BOW_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_MODELS.horseBow,
                      ),
                    },
                    weight: {
                      value: params.weight,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_WEIGHTS.horseBow,
                      ),
                    },
                  },
                  fixes: ["length", "mass", "draw"],
                },
              ),
            },
          },
          crossbow: {
            limits: { triggerTravel: measure },
            choices: {
              sizes: specimenChoice(params.sizes, BOW_BANDS.crossbow, BOW_UNITS),
            },
          },
        },
      },
    },
  };
  const colors = { ...BOW_COLORS, ...params.colors };
  const model = params.kind === "crossbow"
    ? declareCrossbow(
        draw,
        params.location,
        params.id,
        params.spanning,
        { ...BOW_CROSSBOW, ...params.build },
        colors,
      )
    : declareHandBow(draw, params.location, params.id, build!, braced, colors);
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  model.lines = model.lines?.map((line) => ({ roughness: 0.8, ...line }));
  if (detail !== "high") return model;
  const depth = quantity<AutoMovieArchetypeBow.Dimension>("depth");
  if (params.kind === "crossbow") {
    // The rail stays flat along the top of the stock and fore-end.
    const drawings = model.parts.flatMap(({ id, shape }) => {
      if (shape.type !== "box" || (id !== "stock" && id !== "foreStock")) return [];
      const section = (at: number) => {
        const top = scaled(0.5, shape.height);
        const left = scaled(0.5, depth);
        const right = scaled(-0.5, depth);
        const shoulder = scaled(-0.2, shape.height);
        return Sketch.section<AutoMovieArchetypeBow.Dimension>(scaled(at, shape.depth), [
          { point: [top, right], corner: true },
          { point: [top, left], corner: true },
          { point: [shoulder, left], corner: true },
          { point: [scaled(-0.5, shape.height), 0] },
          { point: [shoulder, right], corner: true },
        ]);
      };
      return [{ part: id, form: Sketch.loft([section(-0.5), section(0.5)], {
        type: "straight",
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 0, y: 1, z: 0 },
        v: { x: 1, y: 0, z: 0 },
      }) }];
    });
    return Detail.apply(model, { detail, drawings });
  }
  // A palm swell wraps the rigid centre between the two bending limbs.
  const section = (at: number, breadth: number) => {
    const side = scaled(breadth, depth);
    const front = scaled(0.5, depth);
    return Sketch.section<AutoMovieArchetypeBow.Dimension>(scaled(at, depth), [
      { point: [side, 0] }, { point: [0, front] },
      { point: [scaled(-1, side), 0] }, { point: [0, scaled(-1, front)] },
    ]);
  };
  const form = Sketch.loft([
    section(-1.5, 0.58), section(-0.65, 0.68), section(0.5, 0.62), section(1.5, 0.58),
  ]);
  return Detail.apply(model, { detail, drawings: [{ part: "grip", form }] });
}
