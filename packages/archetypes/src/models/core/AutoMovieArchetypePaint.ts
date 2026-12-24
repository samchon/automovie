import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

/** Gives the parts of any declared model the look its author chooses. */
export namespace AutoMovieArchetypePaint {
  /**
   * Repaint parts of a declared model.
   *
   * Every producer draws its parts in colors of its own, and any part can take
   * another one here, whether or not the producer has a parameter for it. A part
   * that `coats` does not name keeps its look. A repeated part is named once, as
   * it is declared, and all its copies take the coat. Shape, weight, friction and
   * joints stay as they are.
   *
   * @param declaration The model as a producer returned it; it is not changed.
   * @param coats The coats by part id.
   * @returns The repainted declaration. When `coats` names parts the model does not
   *   have, the result is a failure that reports each of them, and its value is the
   *   declaration with every other coat on it.
   */
  export function apply<Id extends string, Dimension extends string>(
    declaration: IAutoMovieModelDeclaration<Id, Dimension>,
    coats: AutoMovieArchetypePaint.ICoats,
  ): IAutoMovieResult<
    IAutoMovieModelDeclaration<Id, Dimension>,
    IAutoMovieArchetypeError
  > {
    const ids: readonly string[] = [
      ...new Set(declaration.parts.map(({ id }) => id)),
    ];
    const value: IAutoMovieModelDeclaration<Id, Dimension> = {
      ...declaration,
      parts: declaration.parts.map((part) =>
        Object.hasOwn(coats, part.id)
          ? { ...part, ...coatOf(coats[part.id]!) }
          : part,
      ),
    };
    const errors = Object.keys(coats)
      .filter((id) => !ids.includes(id))
      .map(
        (id): IAutoMovieArchetypeError => ({
          domain: "archetype",
          kind: "parameter",
          severity: "error",
          archetype: declaration.draw.family,
          axis: "coats",
          path: `coats.${id}`,
          value: id,
          expected: "a part of the model",
          reason: `the ${declaration.name} has no part named ${id}`,
          fix: "Name a declared part.",
          feasible: { kind: "alternatives", values: ids },
          location: { subject: declaration.id },
        }),
      );
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  }

  /** A coat for each part named: its color alone, or its whole look. */
  export type ICoats = Readonly<Record<string, string | ICoat>>;

  /** How a part looks. What is left out stays as the producer declared it. */
  export interface ICoat {
    /**
     * Flat sRGB swatch.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    color?: string;

    /**
     * From clear to opaque.
     *
     * @minimum 0
     * @maximum 1
     */
    opacity?: number;

    /**
     * From a mirror to matt.
     *
     * @minimum 0
     * @maximum 1
     */
    roughness?: number;
  }

  function coatOf(coat: string | ICoat): ICoat {
    return typeof coat === "string" ? { color: coat } : coat;
  }
}
