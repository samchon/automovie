import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

/** A solid built from public material and finish declarations in its own frame. */
export interface IAutoMovieArchetypeSolid {
  /** Material, look and mass rule, without the shape. */
  readonly matter: Omit<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>, "shape">;
  /** High-detail look in the part's own frame. Absent, the physical shape is drawn. */
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}

export namespace IAutoMovieArchetypeSolid {
  /** Weight of one leaf among several leaves of a common matter. */
  export type ManyWeight =
    | IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IDensityWeight, string>
    | (Omit<
        IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IAllocatedWeight, string>,
        "share"
      > & {
        /** A share is not allowed on one leaf of a multi-leaf solid. */
        readonly share?: never;
      })
    | IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IDrawingWeight, string>;

  /** Matter of a solid of several leaves, without a measured mass or a fixed share. */
  export interface IManyMatter extends Omit<IAutoMovieArchetypeSolid["matter"], "weight"> {
    readonly weight: ManyWeight;
  }

  /** Several leaves of one matter, each named by `Leaf`. */
  export interface IMany<Leaf extends string> {
    /** As in one leaf. Its weight is a density, a relative density of a stated total, or drawn only. */
    readonly matter: IManyMatter;
    /** High-detail look of each leaf in that leaf's own frame. */
    readonly drawing?: Readonly<Partial<Record<Leaf, IAutoMoviePartLeaf["drawing"]>>>;
  }
}
