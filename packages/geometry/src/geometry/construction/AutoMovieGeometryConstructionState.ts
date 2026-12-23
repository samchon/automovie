
import { restoreConstructionState } from "../../internal/solid-construction/restoreConstructionState";
import { snapConstructionState } from "../../internal/solid-construction/snapConstructionState";
import type { IAutoMovieConstructionState } from "./IAutoMovieConstructionState";
import type { IAutoMovieSolidBody } from "../solid/IAutoMovieSolidBody";

/**
 * What a construction's walk builds besides the body
 * (`realizeConstruction`), and its rollback: a snapshot of the body's
 * faces, cycles, mesh and the walk's lists taken before a part is built,
 * restored when the node attaching that part breaks a premise, so the part's
 * whole subtree is left out and its host stands as it was.
 */
export namespace AutoMovieGeometryConstructionState {
  /**
   * Capture the geometry/list checkpoint consumed by a failed subtree's
   * rollback.
   */
  export function snap(
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
  ): IAutoMovieConstructionState.ISnapshot {
    return snapConstructionState(body, state);
  }

  /**
   * Restore checkpointed geometry and lists; keep diagnostics and scoped
   * override state. Saved cycle arrays are transferred back to faces rather
   * than copied again.
   */
  export function restore(
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
    s: IAutoMovieConstructionState.ISnapshot,
  ): void {
    return restoreConstructionState(body, state, s);
  }
}
