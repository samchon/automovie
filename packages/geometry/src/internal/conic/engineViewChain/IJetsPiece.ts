import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Station-only jets of one arc: its ends, its control point and its weight. */
export interface IJetsPiece {
  P0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
  A: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
  P2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
  w: IAutoMovieConicFieldJet.IJet;
}
