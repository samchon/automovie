import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

export function sum<D extends string>(left: IAutoMovieModelDeclaration.IBind<number, D>, right: IAutoMovieModelDeclaration.IBind<number, D>): IAutoMovieModelDeclaration.IArithmetic<D> { return AutoMovieArchetypeMeasure.sum<D>([left, right]); }
