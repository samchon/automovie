import type { IAutoMovieMesh } from "@automovie/interface";

import { MESH_MEMBERS } from "./MESH_MEMBERS";
import type { MeshStreamName } from "./MeshStreamName";

/** The flat arrays of a mesh, in the order of its contract. */
export const MESH_STREAM_NAMES: readonly MeshStreamName[] = (
  Object.keys(MESH_MEMBERS) as (keyof IAutoMovieMesh)[]
).filter(
  (name: keyof IAutoMovieMesh): name is MeshStreamName =>
    MESH_MEMBERS[name] === "stream",
);
