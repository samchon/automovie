import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";

export function restoreConstructionState(
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  s: IAutoMovieConstructionState.ISnapshot,
): void {
  body.faces.length = s.faces;
  body.faces.forEach((f: IAutoMovieSolidBody.IFace, i: number): void => {
    f.cycles = s.cycles[i]!;
    if (s.inverted[i] === undefined) delete f.inverted;
    else f.inverted = s.inverted[i];
  });
  body.mesh.positions.length = s.positions;
  body.mesh.coordinates.length = s.coordinates;
  body.mesh.indices.length = s.indices;
  body.mesh.owners.length = s.owners;
  body.blends.length = s.blends;
  for (const name of [...state.faces.keys()])
    if (!s.names.has(name)) {
      state.faces.delete(name);
      state.chains.delete(name);
    }
  state.chainList.length = s.chainList;
  state.chainSurfaces.length = s.chainSurfaces;
  state.blendSurfaces.length = s.blendSurfaces;
  if (state.profiles !== undefined) state.profiles.length = s.profiles;
  if (state.profileEnds !== undefined) state.profileEnds.length = s.profileEnds;
  if (state.fairs !== undefined) state.fairs.length = s.fairs;
  state.joins.length = s.joins;
  state.trims.length = s.trims;
}
