/**
 * What bears a body at the moment of a goal or at the begin of a relation, where nobody
 * stated it.
 *
 * It is read from the statements alone. The rig says which of its ends can bear it. An
 * end is named when no relation holds it there, or when its place is only what it was
 * before. That none bears the body can be meant, so it is a warning.
 */
export interface IAutoMovieStagingAssumedBearing {
  /** The variant. */
  readonly type: "bearing";

  /** Id of the body. */
  readonly body: string;

  /** The ends whose place nobody stated for that moment, as its rig names them. */
  readonly ends: readonly string[];

  /** Whether nobody stated the place of its root there. */
  readonly root: boolean;
}
