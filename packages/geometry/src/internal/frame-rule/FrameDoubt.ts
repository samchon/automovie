/**
 * Why a rule names no single place or attitude. Each rule then gives the one
 * that it assumes.
 *
 * - `attitudes-apart`: no single rotation is nearest to all members, so that of
 *   the member with the greatest weight is taken, the first one of several.
 * - `no-direction`: the target lies at the origin of the frame, so it keeps the
 *   attitude from which it is aimed.
 * - `upright-along-axis`: the axis that stays upright is the aimed one, so the
 *   least turn is taken.
 * - `upright-along-aim`: the frame is aimed along the upright direction, so the
 *   least turn is taken.
 * - `backwards`: the target lies straight behind the axis, so the frame makes
 *   half a turn about its own `+Y`, or about its `+X` where `+Y` is aimed.
 * - `meets-nothing`: the line meets no surface, so the frame stays where the line
 *   starts.
 * - `runs-along`: the line runs along the surface that it meets, so the frame
 *   stays where the line starts.
 * - `stands-upright`: `+Z` stands upright on the surface, so `+Y` gives the
 *   direction along it.
 */
export type FrameDoubt =
  | "attitudes-apart"
  | "no-direction"
  | "upright-along-axis"
  | "upright-along-aim"
  | "backwards"
  | "meets-nothing"
  | "runs-along"
  | "stands-upright";
