/**
 * Where a published size comes from.
 *
 * Cite the page or document that the size was read in. A size that nothing
 * published gives is an estimate and says so, and its author can state another.
 *
 * @example
 *   { type: "document", title: "Wood Handbook, FPL-GTR-190 (2010)", place: "Table 4-1" };
 */
export type IAutoMovieModelSource =
  | IAutoMovieModelSource.IWeb
  | IAutoMovieModelSource.IDocument
  | IAutoMovieModelSource.IEstimate
  | IAutoMovieModelSource.ISeveral;
export namespace IAutoMovieModelSource {
  /** A page or file with an address. */
  export interface IWeb {
    readonly type: "web";

    /** Name of the page, product sheet, rule book or article. */
    readonly title: string;

    /** Address that opens it. */
    readonly address: `http://${string}` | `https://${string}`;

    /** What is read there, with its page, table or clause. */
    readonly reads?: string;
  }

  /** A book, standard, report or database entry without an address. */
  export interface IDocument {
    readonly type: "document";

    /** Its title, with the edition or year. */
    readonly title: string;

    /** The page, table, clause or number that finds the size in it. */
    readonly place: string;

    /** What is read there. */
    readonly reads?: string;
  }

  /** A size that no source gives. */
  export interface IEstimate {
    readonly type: "estimate";

    /** Why the size is a fair one. */
    readonly reason: string;
  }

  /** Several sources that one range rests on, as two makers' products. */
  export interface ISeveral {
    readonly type: "several";

    /** The sources, two or more. */
    readonly sources: readonly [
      IWeb | IDocument | IEstimate,
      IWeb | IDocument | IEstimate,
      ...(IWeb | IDocument | IEstimate)[],
    ];

    /** What the range takes from them together. */
    readonly reads?: string;
  }
}
