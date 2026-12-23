import type { IAutoMovieMesh } from "@automovie/interface";

import type { MeshStreamName } from "./MeshStreamName";

/**
 * Every member of the mesh contract: a flat array of numbers, or a structure that is
 * shared as it is. A member that the contract gains fails the type check until it is
 * entered here, so a copy cannot lose it silently.
 *
 * @todo Waits for the geometry package to publish a list of the arrays of a mesh;
 *   then that list replaces this table, since other packages copy and count the same
 *   arrays.
 */
export const MESH_MEMBERS: {
  readonly [K in keyof Required<IAutoMovieMesh>]: K extends MeshStreamName
    ? "stream"
    : "structure";
} = {
  positions: "stream",
  physicalVertices: "structure",
  normals: "stream",
  uvs: "stream",
  colors: "stream",
  reliefWeights: "stream",
  indices: "stream",
  skin: "structure",
  partSkin: "structure",
  targets: "structure",
  contact: "structure",
};
