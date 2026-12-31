import type { IAutoMovieModelDeclaration } from "@automovie/interface";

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
   * @param declaration The original model, including any earlier coats.
   * @param coats Colors or partial appearances by declared part id. A later
   *   coat replaces only the fields it names.
   * @returns A new declaration. The compiler reports every unknown id and
   *   applies the remaining coats to the model.
   */
  export function apply<Id extends string, Dimension extends string>(
    declaration: IAutoMovieModelDeclaration<Id, Dimension>,
    coats: AutoMovieArchetypePaint.ICoats,
  ): IAutoMovieModelDeclaration<Id, Dimension> {
    const previous = declaration.coats;
    if (previous === undefined) return { ...declaration, coats };
    const changes = Object.entries(coats).map(([id, coat]) => {
      const prior = Object.hasOwn(previous, id) ? previous[id] : undefined;
      return [id, prior === undefined ? coat : { ...coatOf(prior), ...coatOf(coat) }] as const;
    });
    return { ...declaration, coats: { ...previous, ...Object.fromEntries(changes) } };
  }

  /** A coat for each part named: its color alone, or its whole look. */
  export type ICoats = NonNullable<IAutoMovieModelDeclaration["coats"]>;

  /** How a part looks. What is left out stays as the producer declared it. */
  export type ICoat = IAutoMovieModelDeclaration.ICoat;

  function coatOf(coat: string | ICoat): ICoat {
    return typeof coat === "string" ? { color: coat } : coat;
  }
}
