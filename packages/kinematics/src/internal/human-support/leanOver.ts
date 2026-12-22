/**
 * Find how far a seated trunk leans to bring the centre of mass over the feet.
 *
 * The trunk goes round the seat bones, so its mass `up` above and `ahead` of them
 * lies `up sin(a) + ahead cos(a)` ahead after a lean of `a`.
 *
 * @param props.share The trunk's share of the body's mass.
 * @param props.rest How far ahead of the seat bones the other masses put the centre.
 * @param props.wanted How far ahead the centre is wanted.
 * @returns Degrees, at most the lean that brings the trunk furthest ahead.
 */
export function leanOver(props: { up: number; ahead: number; share: number; rest: number; wanted: number }): number {
  const { up, ahead, share, rest, wanted } = props;
  const reach: number = (wanted - rest) / share / Math.hypot(up, ahead);
  return (Math.atan2(up, ahead) - Math.acos(Math.max(-1, Math.min(1, reach)))) * 180 / Math.PI;
}
