/**
 * The places no source read gives, each an estimate:
 *
 * - `bore`: the barrel's line below the handgun's top, metres.
 * - `spur`: the hammer spur's distance from its pivot, metres, which turns
 *   Colt's read travel at the spur into the hammer's angle.
 * - `chamber`: the chambers' centres off the cylinder's axis, metres;
 *   `cylinder`: the cylinder's length, metres.
 * - `gate`: the loading gate's swing, degrees; Colt's manual says only that it
 *   swings out to the right.
 * - `stock`: a flintlock pistol's fore-stock's depth below the barrel's line,
 *   metres, and `fore`: the share of the barrel it runs under from the
 *   breech.
 * - `grip`: the grip's width, metres, and `density`: the grip's and the stock's
 *   density against the steel's, a ratio.
 * - `frame`: a revolver frame's height, `barrel`: the barrel's radius,
 *   `hammer`: the hammer's radius and `tip`: its spur behind the backstrap,
 *   metres.
 * - `door`: the loading gate's thickness, height and length, metres.
 * - `trigger`: the trigger's width, height and depth and its face below the
 *   grip's top, metres.
 * - `slide`: a self-loading pistol's slide's height and its reach behind the
 *   backstrap, and where the hand pinches it and the rear sight stands, ahead
 *   of its rear end, metres.
 * - `sight`: the sights above the barrel's line, metres.
 *
 * Searched: Colt's and Ruger's manuals and spec sheets, Gun Tests, Smith &
 * Wesson's pages, Museums Victoria and Royal Museums Greenwich
 * (records-firearms-revolver.md, records-firearms-flintlock.md); none gives
 * these.
 */
export const HANDGUN_ACTIONS_ESTIMATES = {
  bore: 0.015,
  spur: 0.045,
  chamber: 0.012,
  cylinder: 0.04,
  gate: 90,
  stock: 0.03,
  fore: 0.5,
  grip: 0.03,
  density: 0.5,
  frame: 0.03,
  barrel: 0.0075,
  hammer: 0.004,
  tip: 0.015,
  door: { thickness: 0.004, height: 0.012, length: 0.015 },
  trigger: { width: 0.008, height: 0.02, depth: 0.006, drop: 0.02 },
  slide: { height: 0.028, behind: 0.02, pinch: 0.03, sight: 0.01 },
  sight: 0.0075,
} as const;
