import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

export function scaled<D extends string>(share: IAutoMovieModelDeclaration.IBind<number, D>, value: IAutoMovieModelDeclaration.IBind<number, D>): IAutoMovieModelDeclaration.IArithmetic<D> { return AutoMovieArchetypeMeasure.product<D>([share, value]); }
