import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieErrorLocation,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementError } from "../MovementError";
import type { SingleJoint } from "./SingleJoint";

/** A moved entity's joints as its travels read them. */
export interface IMovementRig {
  /** The rig, or undefined for a body frame without one. */
  readonly reader: IAutoMovieArticulatedRigReader<string> | undefined;

  /** The rig's bones by name. */
  readonly bones: ReadonlyMap<string, IAutoMovieArticulatedRig.IBone<string>>;

  /** Where a finding lies. */
  readonly location: IAutoMovieErrorLocation;

  /**
   * Admit a link with one degree of freedom.
   *
   * @param link The link.
   * @param types The joint types that can take the travel.
   * @param path Where the movement names it.
   * @param free Whether couplings and interlocks are refused.
   * @returns The joint, or a finding.
   */
  readonly joint: <Type extends SingleJoint["type"]>(
    link: string,
    types: readonly Type[],
    path: string,
    free?: boolean,
  ) => IAutoMovieResult<
    Extract<SingleJoint, { readonly type: Type }>,
    MovementError,
    null
  >;

  /** A link's frame with every joint at rest, in the entity's frame. */
  readonly rest: (link: string) => IAutoMovieTransform;

  /**
   * Read which way a free continuous joint turns about a body direction.
   *
   * @param link The link.
   * @param direction The body direction its axis lies along at rest.
   * @param path Where the movement names it.
   * @returns 1 along the direction, -1 against it, or a finding past the film's
   *   angular refinement.
   */
  readonly sign: (
    link: string,
    direction: IAutoMovieVector3,
    path: string,
  ) => IAutoMovieResult<1 | -1, MovementError, null>;
}
