import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";


export function solidMeshCreate(): IAutoMovieSolidMesh.IMesh {
  return {
    positions: [],
    indices: [],
    coordinates: [],
    owners: [],
    ledger: {
      seen: [],
      occupied: new Set(),
      pairs: new Map(),
      directed: new Map(),
    },
  };
}
