import type { ISolidFootJet as internalISolidFootJet } from "../internal/solid-join/ISolidFootJet";
import { solidBlendBasis as internalSolidBlendBasis } from "../internal/solid-join/solidBlendBasis";
import { solidFootOf as internalSolidFootOf } from "../internal/solid-join/solidFootOf";

/** Shared solid join operations. */
export namespace AutoMovieGeometrySolidJoinOperations {
  export type ISolidFootJet = internalISolidFootJet;
  export const solidBlendBasis = internalSolidBlendBasis;
  export const solidFootOf = internalSolidFootOf;
}
