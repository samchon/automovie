import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanConicLoft,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";

/** Construction-local source parts, their shared section resolvers and lofts. */
export interface IHumanConstructionLeaves {
  readonly sources: Map<string, IAutoMovieViewPart>;
  readonly lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>;
  readonly resolvers: Map<IAutoMovieHumanConicLoft.IFamily, IHumanConicLoftResolver>;
  readonly trunkLeafKey: string | undefined;
  resolverFor(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IHumanConicLoftResolver;
  twin(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily;
  leaf(
    family: IAutoMovieHumanConicLoft.IFamily,
    fine?: number,
    close?: number,
    pitch?: number,
    until?: number,
    dome?: number,
  ): IAutoMovieConstructionNode;
}
