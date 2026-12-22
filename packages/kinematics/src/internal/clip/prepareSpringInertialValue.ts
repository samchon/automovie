/**
 * Prepare a stateless closed-form critically damped scalar offset decay.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:394-404 and
 * inertialization.c:5-23 (MIT).
 */
export function prepareSpringInertialValue(
  offset: number,
  velocity: number,
  halfLife: number,
): (t: number) => number {
  if (halfLife <= 0)
    throw new RangeError("Spring inertialization needs a positive halfLife");
  if (offset === 0 && velocity === 0) return (): number => 0;
  const y: number = (2 * Math.LN2) / halfLife;
  const j1: number = velocity + offset * y;
  return (t: number): number => {
    const elapsed: number = t > 0 ? t : 0;
    return Math.exp(-y * elapsed) * (offset + j1 * elapsed);
  };
}
