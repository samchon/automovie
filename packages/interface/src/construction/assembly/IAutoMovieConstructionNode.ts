import type { IAutoMovieConstructionContinuation } from "../join/IAutoMovieConstructionContinuation";
import type { IAutoMovieConstructionJoin } from "../join/IAutoMovieConstructionJoin";
import type { IAutoMovieConstructionNodeProfile } from "./IAutoMovieConstructionNodeProfile";
import type { IAutoMovieConstructionPort } from "../port/IAutoMovieConstructionPort";
import type { IAutoMovieConstructionSource } from "./IAutoMovieConstructionSource";
import type { IAutoMovieConstructionSplit } from "../split/IAutoMovieConstructionSplit";
import type { IAutoMovieConstructionTrim } from "./IAutoMovieConstructionTrim";
import type { IAutoMovieConstructionView } from "../chart/IAutoMovieConstructionView";

/**
 * One node of a construction tree, discriminated on `type`: a declared view
 * part (`view`), an invocation-supplied complete view source (`source`), an
 * invocation-owned original piecewise family (`profile`), a merge or diff
 * (`join`), an end continuation (`continue`), an open end split into two
 * children (`split`), a part attached at a known port (`port`), or a
 * through-cut (`trim`).
 *
 * A join's, a continuation's and a port's host and part, a split's host and
 * both children's parts, and a trim's host, are nodes themselves, so groups
 * nest to any depth: a join's host is everything built before it, which lets a
 * later part meet an earlier blend (the second breast against the first, a
 * malleolus on the shank-to-foot blend) and a part merge at both ends (a leg
 * onto the trunk, then a foot onto the leg).
 */
export type IAutoMovieConstructionNode =
  | IAutoMovieConstructionNodeProfile
  | IAutoMovieConstructionView
  | IAutoMovieConstructionSource
  | IAutoMovieConstructionJoin
  | IAutoMovieConstructionContinuation
  | IAutoMovieConstructionSplit
  | IAutoMovieConstructionPort
  | IAutoMovieConstructionTrim;
