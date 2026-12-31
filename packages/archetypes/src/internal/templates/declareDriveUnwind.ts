import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeDrive } from "../../templates/AutoMovieArchetypeDrive";

/** Thinning of a roll by the share that has left it. */
export function declareDriveUnwind(
  { id, leader, follower }: AutoMovieArchetypeDrive.IPair,
  input: AutoMovieArchetypeDrive.IUnwindInput,
): AutoMovieArchetypeDrive.IUnwind {
  const loss = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(input.full, input.core),
    AutoMovieArchetypeMeasure.difference(1, input.retained),
  ]);
  const left = AutoMovieArchetypeMeasure.difference(input.full, loss);
  const most = input.unit === "m" ? loss : AutoMovieArchetypeMeasure.ratio(loss, input.full);
  const coupling: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingFormula, string> = {
    type: "formula",
    id,
    leader: { of: leader },
    follower: { of: follower },
    value: {
      type: "winding",
      fullRadius: input.full,
      coreRadius: input.core,
      retained: input.retained,
      unit: input.unit,
    },
  };
  return { coupling, most, left };
}
