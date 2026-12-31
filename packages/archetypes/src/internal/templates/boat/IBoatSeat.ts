import type { IAutoMovieModelDeclaration } from "@automovie/interface";

export interface IBoatSeat {
  readonly name: string;
  readonly edge: IAutoMovieModelDeclaration.IExpression<string>;
  readonly faces: "bow" | "stern";
  readonly works?: string;
}
