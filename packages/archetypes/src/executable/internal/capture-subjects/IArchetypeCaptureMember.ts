import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { IArchetypeCaptureMemberRead } from "./IArchetypeCaptureMemberRead";

/** One named member as drawn and sampled on its subject's clock. */
export interface IArchetypeCaptureMember {
  /**
   * The object's name in the scene, the first segment of its parts' and
   * marks' paths.
   */
  name: string;

  /**
   * Immutable neutral model; quadruped sources enable independent rig
   * observations.
   */
  reference?: AutoMovieArchetype;

  /**
   * The archetype at a second of the subject's clock, and its root's
   * placement in the world when it moves.
   */
  at(seconds: number): IArchetypeCaptureMemberRead;
}
