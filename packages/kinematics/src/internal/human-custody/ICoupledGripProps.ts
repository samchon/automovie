import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { CoupledGripManifold } from "./CoupledGripManifold";
import type { ICoupledGripKey } from "./ICoupledGripKey";
import type { ICoupledGripPresentation } from "./ICoupledGripPresentation";

export interface ICoupledGripProps {
  readonly rig: IRig;
  readonly side: AutoMovieHumanSide;
  readonly action: string;
  /** Grip socket frame on the hand bone (gripLeft / gripRight). */
  readonly grip: Frame;
  /** Base handle site frame on the prop. */
  readonly handle: Frame;
  /** Declared handle symmetry manifold. */
  readonly manifold: CoupledGripManifold;
  /** Ordered decisive keys across closure, lift, carry, and real downstream obligations. */
  readonly keys: readonly ICoupledGripKey[];
  /** Number of leading keys belonging to the lift/carry phase (returned in poses). */
  readonly liftKeyCount: number;
  /** Optional presentation constraint (prepareUseHandle) coupled via roll gammaDeg. */
  readonly presentation?: ICoupledGripPresentation;
  /** Optional Stage-0 closed-form seed attachments tested before LM. */
  readonly stage0Seeds?: readonly Frame[];
  /** Whether to check arm-against-body self-collision clearance (defaults to true). */
  readonly checkSelfCollision?: boolean;
}
