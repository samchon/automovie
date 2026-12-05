/**
 * True when one displacement or turn leaves the model's vertical axis alone.
 *
 * A quaternion with no `x` and no `z` part turns about the vertical and nothing
 * else, which is exactly the turn a column of circular section does not notice.
 * A displacement with neither is a move straight up or down the axis it already
 * stood on.
 */
export function isAxial(value: { x: number; z: number }): boolean {
  return value.x === 0 && value.z === 0;
}
