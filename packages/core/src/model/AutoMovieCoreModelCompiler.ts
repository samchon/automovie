import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieModelFigures,
  IAutoMovieModelLaw,
  IAutoMovieModelShapeLoft,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelCompilation } from "../internal/model-compiler/IModelCompilation";
import { compileModelDeclaration } from "../internal/model-compiler/compileModelDeclaration";
import { declareRectangularTube } from "../internal/model-compiler/declareRectangularTube";
import { deriveModelDimension } from "../internal/model-compiler/deriveModelDimension";
import { drawModel } from "../internal/model-compiler/drawModel";
import { fitsModelValue } from "../internal/model-compiler/fitsModelValue";
import { spreadModelFigures } from "../internal/model-compiler/spreadModelFigures";

/** Computes models from what their families declare. */
export namespace AutoMovieCoreModelCompiler {
  /**
   * Declare an open rectangular tube from Y = 0 to its height, in metres.
   *
   * Width and depth measure the outside along X and Z. The four walls have
   * equal thickness. Compilation checks the resulting loft.
   */
  export function rectangularTube(
    width: number,
    height: number,
    depth: number,
    wall: number,
  ): IAutoMovieModelShapeLoft {
    return declareRectangularTube(width, height, depth, wall);
  }

  /**
   * Check a dimension against the limits imposed by other parts.
   *
   * @param value Dimension in the same unit as the limits.
   * @param range Optional bounds, inclusive unless marked open.
   * @returns Whether the value is finite and meets every stated restriction.
   */
  export function fits(
    value: number,
    range: {
      minimum?: number;
      maximum?: number;
      open?: "minimum" | "maximum" | "both";
      whole?: boolean;
    },
  ): boolean {
    return fitsModelValue(value, range);
  }

  /**
   * Form a single-value band from a measurement subject to a lower limit.
   * A draw compares the original input with this band and refuses a shortfall.
   *
   * @param measurement Measured dimension in the band's unit.
   * @param band Lower limit, unit and source of the measurement.
   * @returns A band fixed at the greater of the measurement and the limit.
   */
  export function fixedBand(
    measurement: number,
    band: Omit<IAutoMovieModelBand, "maximum">,
  ): IAutoMovieModelBand {
    const value: number = Math.max(measurement, band.minimum);
    return { ...band, minimum: value, maximum: value };
  }

  /**
   * Decide a variant's dimensions and choices.
   *
   * Every choice and dimension has its own random stream under the seed, so a
   * fixed value changes no other, except those a constraint couples to it. All
   * findings are collected.
   *
   * @template Dimension The family's dimensions.
   * @template Choices The option names of each axis, by axis.
   * @param draw What the family lets vary, the author's values and the seed.
   * @returns The decided dimensions, or every refused input.
   * @throws {Error} If a band's unit differs from the dimension's declared one.
   */
  export function draw<
    Dimension extends string,
    Choices extends object = Record<string, string>,
  >(
    draw: IAutoMovieModelDraw<Dimension, Choices>,
  ): IAutoMovieResult<
    IAutoMovieModelDimensions<Dimension, Choices>,
    IAutoMovieArchetypeError,
    null
  > {
    // Names are data here: the draw returns the names it was given.
    return drawModel(
      draw as unknown as IAutoMovieModelDraw,
    ) as unknown as IAutoMovieResult<
      IAutoMovieModelDimensions<Dimension, Choices>,
      IAutoMovieArchetypeError,
      null
    >;
  }

  /**
   * Take the band a model borrows from the read models of its kind.
   *
   * @template Dimension The family's dimensions.
   * @param figures The read models and which of their figures count.
   * @returns The band from the least figure to the greatest.
   * @throws {Error} If no model gives the dimension, a figure or a stated end is
   *   not finite, or a stated end leaves a figure out.
   */
  export function band<Dimension extends string>(
    figures: IAutoMovieModelFigures<Dimension>,
  ): IAutoMovieModelBand {
    return spreadModelFigures(figures);
  }

  /**
   * Compute a dimension that follows from others, where no draw decides them: a
   * tyre's diameter from the size on its side wall.
   *
   * @template Dimension The dimensions the law reads.
   * @param law How it follows from them.
   * @param values Their values, in the units the law takes.
   * @returns The dimension, in the law's unit.
   * @throws {Error} If a dimension the law reads is not given, or the law has no
   *   finite value there.
   */
  export function derive<Dimension extends string>(
    law: IAutoMovieModelLaw<Dimension>,
    values: Readonly<Record<Dimension, number>>,
  ): number {
    return deriveModelDimension(law, values);
  }

  /**
   * Loft one polygon through a series of axis scales and translations.
   *
   * @param outline Corresponding corners in local units, in winding order.
   * @param sections Signed metres per unit on each axis and the origin of each
   *   section in metres. An omitted offset starts at the part origin.
   * @returns A solid loft declaration with the corners in part space.
   */
  export function scaledLoft(
    outline: readonly (readonly [x: number, y: number, z: number])[],
    sections: readonly {
      scale: IAutoMovieVector3;
      offset?: Partial<IAutoMovieVector3>;
    }[],
  ): IAutoMovieModelShapeLoft {
    return {
      type: "loft",
      outer: sections.map(({ scale, offset }) =>
        outline.map(([x, y, z]) => ({
          x: x * scale.x + (offset?.x ?? 0),
          y: y * scale.y + (offset?.y ?? 0),
          z: z * scale.z + (offset?.z ?? 0),
        })),
      ),
    };
  }

  /**
   * Expand a normalized XY outline into rectangular sections centred on Z = 0.
   *
   * @param sections Each station's Y coordinate and its two X limits, in order.
   * @param halfDepth Distance from the centre plane to either face in outline units.
   * @param scale Metres per outline unit.
   * @returns A solid loft declaration for the model compiler.
   */
  export function rectangularLoft(
    sections: readonly (readonly [y: number, left: number, right: number])[],
    halfDepth: number,
    scale: number,
  ): IAutoMovieModelShapeLoft {
    const z: number = halfDepth * scale;
    return {
      type: "loft",
      outer: sections.map(([station, left, right]) => {
        const y: number = station * scale;
        const x0: number = left * scale;
        const x1: number = right * scale;
        return [
          { x: x0, y, z: -z },
          { x: x1, y, z: -z },
          { x: x1, y, z },
          { x: x0, y, z },
        ];
      }),
    };
  }

  /**
   * Build a declared model at rest.
   *
   * Every part, connection, joint, site, line and mass is computed here from the
   * declared data, each once and equal shapes together.
   *
   * @template Id The model's joint and site ids.
   * @template Dimension The family's dimensions.
   * @param declaration What the family states about the model.
   * @returns The model, or every finding of the stage that refused it: the ids
   *   and names, the placed parts, or what is computed from them.
   */
  export function compile<
    Id extends string = string,
    Dimension extends string = string,
  >(
    declaration: IAutoMovieModelDeclaration<Id, Dimension>,
  ): IAutoMovieResult<
    IAutoMovieCompiledModel<Id, Dimension>,
    IAutoMovieArchetypeError,
    null
  > {
    const compiled: IAutoMovieResult<
      IModelCompilation,
      IAutoMovieArchetypeError,
      null
    > = compileModelDeclaration(
      declaration as unknown as IAutoMovieModelDeclaration,
    );
    // Names are data here: the model carries the names it was given.
    return compiled.success
      ? {
          success: true,
          value: compiled.value.model as unknown as IAutoMovieCompiledModel<
            Id,
            Dimension
          >,
        }
      : compiled;
  }
}
