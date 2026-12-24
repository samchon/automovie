import type { IAutoMovieConstructionProfileSource } from "../../geometry/construction/IAutoMovieConstructionProfileSource";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import * as AutoMovieGeometryConstructionProfileOperations from "../../operations/AutoMovieGeometryConstructionProfileOperations";
import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import { appendConstructionProfileBody } from "./appendConstructionProfileBody";

const restoreConstructionState = AutoMovieGeometrySolidConstructionOperations.restoreConstructionState;
const snapConstructionState = AutoMovieGeometrySolidConstructionOperations.snapConstructionState;
const createConstructionProfile = AutoMovieGeometryConstructionProfileOperations.createConstructionProfile;

/**
 * Add a profile's surfaces to the body, or leave the body as it was and report
 * the findings under the given contract.
 */
export function realizeProfileSource(
  source: IAutoMovieConstructionProfileSource,
  contract: string,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  tolerance: number,
): void {
  const node: string = source.definition.name;
  const prepared = createConstructionProfile(source);
  if (!prepared.success) {
    for (const error of prepared.errors)
      state.diagnostics.push({ node, contract, detail: error.reason, findings: [error] });
    return;
  }
  const snapshot: IAutoMovieConstructionState.ISnapshot =
    snapConstructionState(body, state);
  try {
    const ends = appendConstructionProfileBody(body, prepared.value, tolerance);
    if (!ends.success) {
      restoreConstructionState(body, state, snapshot);
      for (const error of ends.errors)
        state.diagnostics.push({ node, contract, detail: error.reason, findings: [error] });
      return;
    }
    for (let index: number = snapshot.faces; index < body.faces.length; index++)
      state.faces.set(body.faces[index]!.surface.name, index);
    (state.profiles ??= []).push(prepared.value);
    (state.profileEnds ??= []).push(...ends.value);
  } catch (error: unknown) {
    restoreConstructionState(body, state, snapshot);
    throw error;
  }
}
