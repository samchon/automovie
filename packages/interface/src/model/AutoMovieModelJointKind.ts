/**
 * What a joint of a model is called, which says how it moves in its own frame.
 *
 * - `hinge`: turns about `+Y` by `travel` degrees, by the right-hand rule, with
 *   `+X` toward the far edge of what it carries.
 * - `slider`: travels `travel` metres along `+X`.
 * - `knob`: turns about `+Y` by `travel` degrees, by the right-hand rule.
 * - `button` and `pedal`: go `travel` metres along `-Y`; the frame lies on the
 *   pressed face, `+Y` out of it.
 * - `trigger`: goes `travel` metres along `-Y`, its frame on the pulled face.
 * - `crank`: an arm of `radius` metres along `+X` that turns about `+Y`, without a
 *   limit where it states no `travel`.
 * - `wheel`: a rim of `radius` in the XZ plane that turns about `+Y`, as far back as
 *   forward where it states no `reverse`.
 */
export type AutoMovieModelJointKind =
  | "hinge"
  | "slider"
  | "knob"
  | "button"
  | "trigger"
  | "crank"
  | "wheel"
  | "pedal";
