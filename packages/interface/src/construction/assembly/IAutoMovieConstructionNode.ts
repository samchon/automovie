import type { IAutoMovieConstructionView } from "../chart/IAutoMovieConstructionView";
import type { IAutoMovieConstructionContinuation } from "../join/IAutoMovieConstructionContinuation";
import type { IAutoMovieConstructionJoin } from "../join/IAutoMovieConstructionJoin";
import type { IAutoMovieConstructionPatch } from "../patch/IAutoMovieConstructionPatch";
import type { IAutoMovieConstructionPort } from "../port/IAutoMovieConstructionPort";
import type { IAutoMovieConstructionSplit } from "../split/IAutoMovieConstructionSplit";
import type { IAutoMovieConstructionLoft } from "./IAutoMovieConstructionLoft";
import type { IAutoMovieConstructionNodeProfile } from "./IAutoMovieConstructionNodeProfile";
import type { IAutoMovieConstructionSource } from "./IAutoMovieConstructionSource";
import type { IAutoMovieConstructionTrim } from "./IAutoMovieConstructionTrim";

/**
 * One node of a construction tree, discriminated on `type`: a declared view
 * part (`view`), a surface through any closed outlines (`loft`), an
 * invocation-supplied complete view source (`source`), an
 * invocation-owned original piecewise family (`profile`), a merge or diff
 * (`join`), an end continuation (`continue`), an open end split into two
 * children (`split`), a part attached at a known port (`port`), a
 * through-cut (`trim`), or a smooth surface between any closed curves on any
 * parts (`patch`).
 *
 * A join's, a continuation's and a port's host and part, a split's host and
 * both children's parts, and a trim's host, are nodes themselves, so groups
 * nest to any depth: a join's host is everything built before it, which lets a
 * later part meet an earlier blend (a second part that touches the blend of
 * the first) and a part merge at both ends (a tube onto a body, then a plate
 * onto the tube).
 */
export type IAutoMovieConstructionNode =
  | IAutoMovieConstructionLoft
  | IAutoMovieConstructionNodeProfile
  | IAutoMovieConstructionView
  | IAutoMovieConstructionSource
  | IAutoMovieConstructionJoin
  | IAutoMovieConstructionContinuation
  | IAutoMovieConstructionSplit
  | IAutoMovieConstructionPort
  | IAutoMovieConstructionPatch
  | IAutoMovieConstructionTrim;
