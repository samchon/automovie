import { createDisjointSet as internalCreateDisjointSet } from "../internal/disjoint-set/createDisjointSet";
import { findDisjointSet as internalFindDisjointSet } from "../internal/disjoint-set/findDisjointSet";
import { joinDisjointSet as internalJoinDisjointSet } from "../internal/disjoint-set/joinDisjointSet";
import { labelDisjointSet as internalLabelDisjointSet } from "../internal/disjoint-set/labelDisjointSet";

/** Shared disjoint set operations. */
export namespace AutoMovieGeometryDisjointSetOperations {
  export const createDisjointSet = internalCreateDisjointSet;
  export const findDisjointSet = internalFindDisjointSet;
  export const joinDisjointSet = internalJoinDisjointSet;
  export const labelDisjointSet = internalLabelDisjointSet;
}
