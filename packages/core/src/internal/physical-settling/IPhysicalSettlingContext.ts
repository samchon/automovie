import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import type { PreparePhysicalReleaseSampler } from "../physical-contact-release/PreparePhysicalReleaseSampler";
import type { IPhysicalSettledMembership } from "./IPhysicalSettledMembership";

/**
 * What the settling rules read: a run's world, input, binding, contacts and recovery.
 *
 * Settling: a passive body that stays still holds its pose bit for bit and
 * leaves the solver until something can move it again
 * (`IAutoMoviePhysicalSimulationInput.IInput.settleSeconds`).
 *
 * This is Godot's body sleep (`GodotBody3D::sleep_test`,
 * `modules/godot_physics_3d/godot_body_3d.cpp:783-800`, and
 * `GodotStep3D::_check_suspend`, `godot_step_3d.cpp:161-182`, Godot
 * 7c97c2977, MIT): every body of an island whose speeds stay under thresholds
 * for `time_before_sleep` (0.5 s by default) stops, the island sleeps whole,
 * and a contact or an impulse wakes it whole. Two choices differ. The
 * threshold is the solver's own contact tolerance per cached interval, applied
 * to the fastest point of each segment, where Godot's 0.1 m/s and 8 deg/s are
 * game defaults for the centre's speed and the spin. And islands join bodies
 * whose collider bounds overlap rather than solved contacts, because a
 * settled body's contacts are no longer solved: anything whose bounds reach a
 * settled body wakes it before the solver could treat it as immovable.
 *
 * Every rule reads the run's own state at cached frames and substep starts,
 * never a later input, and a checkpoint carries the held poses and the
 * stillness counts, so a resumed run repeats a continuous one bit for bit. A
 * substep after whose wake check every simulated body is settled integrates
 * no dynamic body: with no kinematic body the simulation skips it whole, and
 * a kinematic body is still tracked and moved there, waking any settled body
 * its bounds reach, without counting the substep as solved. Either ends a
 * settled film's budget early.
 */
export interface IPhysicalSettlingContext {
  /** The native world's colliders, in creation order. */
  world: Pick<AutoMovieCoreXpbdWorld, "colliders">;

  /** The admitted input, defaults filled. */
  input: IAutoMoviePhysicalSimulationInput.IInput;

  /** The world's binding, whose `settled` and `still` the rules write. */
  bound: IAutoMovieCorePhysicalBinding;

  /** The run's settled owners, updated with its held poses. */
  membership: IPhysicalSettledMembership;

  /** The run's contact receipts. */
  contacts: readonly IAutoMovieContactReceipt[];

  /** Indexed release for a native run, when its bodies declare a policy. */
  prepareReleaseSampler?: PreparePhysicalReleaseSampler;

  /** The run's recovery state by body. */
  recovery: Record<string, IAutoMoviePhysicalRecoveryState>;
}
