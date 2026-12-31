/**
 * Say that a shared length or area parts at an end, so that no speed belongs to its middle.
 *
 * @param speed Metres a second at which the end leaves the other surface.
 */
export function tellOpening(speed: number): string {
  return `The surfaces share a length that opens at ${speed} m/s, so the place of touch jumps to its other end.`;
}
