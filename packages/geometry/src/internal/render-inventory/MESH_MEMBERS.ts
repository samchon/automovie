import type { IAutoMovieMesh } from "@automovie/interface";

import type { MeshStreamName } from "./MeshStreamName";

/**
 * Every member of the mesh contract: a flat array of numbers, or a structure.
 *
 * A member that the contract gains fails the type check until it is entered here,
 * so a copy or a count that reads this table cannot lose it silently.
 */
export const MESH_MEMBERS: {
  readonly [K in keyof Required<IAutoMovieMesh>]: K extends MeshStreamName ? "stream" : "structure";
} = {
  positions: "stream",
  physicalVertices: "structure",
  normals: "stream",
  uvs: "stream",
  moreUvs: "structure",
  colors: "stream",
  reliefWeights: "stream",
  indices: "stream",
  faceRanges: "structure",
  skin: "structure",
  targets: "structure",
  contact: "structure",
};
