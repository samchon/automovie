import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

export function difference<D extends string>(left: IAutoMovieModelDeclaration.IBind<number, D>, right: IAutoMovieModelDeclaration.IBind<number, D>): IAutoMovieModelDeclaration.IArithmetic<D> { return AutoMovieArchetypeMeasure.difference<D>(left, right); }
