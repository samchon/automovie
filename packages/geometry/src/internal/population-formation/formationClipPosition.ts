/**
 * Where one member stands in its cycle, in `[0, 1)`.
 *
 * Phase is the slot's compiled `motionPhase`, derived from the formation seed
 * and the slot index, so the member that leads the stride leads it on every
 * machine and in every run. What is added to it is the ground its unit has
 * covered, expressed in cycles. No clock is read, and nothing accumulates
 * between frames: the same cues at the same time always resolve to the same
 * mathematical point under these inputs. That does not establish identical
 * captured bytes across GPU arithmetic or unrelated host state.
 *
 * @param cadence The ground the unit has covered and its turn, in cycles.
 * @param phase The slot's compiled `motionPhase`.
 * @param radius The member's distance from its unit's origin, in metres.
 * @returns The member's position in its cycle, in `[0, 1)`.
 */
export function formationClipPosition(
  cadence: { advance: number; turn: number },
  phase: number,
  radius: number = 0,
): number {
  const raw: number = phase + cadence.advance + radius * cadence.turn;
  const share: number = raw - Math.floor(raw);
  // A position just below a whole cycle can round to the start of the next one.
  return share === 1 ? 0 : share;
}
