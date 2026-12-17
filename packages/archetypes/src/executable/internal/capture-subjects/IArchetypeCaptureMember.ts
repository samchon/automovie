import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { ArchetypeFocusReader } from "./ArchetypeFocusReader";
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
   * Reads the close views this member offers; absent when it offers none.
   */
  focus?: ArchetypeFocusReader;

  /**
   * The archetype at a second of the subject's clock, and its root's
   * placement in the world when it moves.
   */
  at(seconds: number): IArchetypeCaptureMemberRead;
}
