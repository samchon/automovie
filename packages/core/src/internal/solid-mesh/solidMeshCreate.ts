import type { IAutoMovieSolidMesh } from "@automovie/interface";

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
