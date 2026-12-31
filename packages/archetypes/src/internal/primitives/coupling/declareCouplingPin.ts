import type { IAutoMovieRigCouplingLoop } from "@automovie/interface";

/** Close two branches on named links or sites, stating the directions held. */
export function declareCouplingPin(id: string, a: string, b: string, hold: IAutoMovieRigCouplingLoop["hold"]): IAutoMovieRigCouplingLoop {
  return { type: "loop", id, a, b, hold };
}
