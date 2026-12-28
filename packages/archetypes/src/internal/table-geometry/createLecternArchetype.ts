import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { withReference } from "../authored-measures/withReference";
import { dressModel } from "../detail-forms/dressModel";
import { LECTERN_DRAW } from "./LECTERN_DRAW";
import { LECTERN_DRESS } from "./LECTERN_DRESS";
import { LECTERN_REFERENCE } from "./LECTERN_REFERENCE";
import { declareLectern } from "./declareLectern";
import { lecternCabinet } from "./lecternCabinet";

/** A wooden lectern whose reading surface slopes down toward `+Z`. */
export function createLecternArchetype(
  { detail, ...params }: AutoMovieArchetypeLectern.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLectern.Affordance,
  Dimension
> {
  return dressModel(declareLectern(
    params,
    withReference<Dimension>(
      {
        ...LECTERN_DRAW,
        seed,
        fixed: params,
      },
      LECTERN_REFERENCE,
    ),
  ), detail, LECTERN_DRESS, () => [lecternCabinet()]);
}

type Dimension = AutoMovieArchetypeLectern.Dimension;
