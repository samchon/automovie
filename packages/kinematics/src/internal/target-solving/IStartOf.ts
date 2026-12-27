/**
 * Tells what gives one freedom of a body its value in the pose from which a solve departs.
 *
 * - `"given"`: a base, a key, a hold or an earlier solve.
 * - `"movement"`: the movement stands there, and everything that is wished of the freedom holds with that.
 * - `"rest"`: nothing, so it begins at its rest or at a wished value, and the comfort of the rig draws it back.
 */
export type IStartOf = (
  body: number,
  freedom: "root" | number,
) => "given" | "movement" | "rest";
