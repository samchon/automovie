import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * Where an oar is held and where its blade ends.
 *
 * @template Id The family's sites.
 * @template D The family's dimensions.
 */
export type IOarSites<Id extends string, D extends string> = readonly [
  handle: {
    id: Id;
    kind: "handle";
    symmetry: "round";
    at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;
    grip: "power";

    /** The handle's diameter and length, metres. */
    aperture: IAutoMovieModelDeclaration.IBind<number, D>;
    length: IAutoMovieModelDeclaration.IBind<number, D>;
  },
  tip: {
    id: Id;
    kind: "surface";
    at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;

    /** The blade's thickness and its width, metres. */
    width: IAutoMovieModelDeclaration.IBind<number, D>;
    depth: IAutoMovieModelDeclaration.IBind<number, D>;
  },
];
