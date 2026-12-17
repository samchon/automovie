/**
 * The model fore-aft position a stance centres its hoof at: the neutral
 * hoof's moved toward the asked position, but no farther than half the
 * stance's travel, so the hoof stays within the stride's reach.
 * @param rest The neutral hoof's model fore-aft position, metres.
 * @param travel Signed metres the body travels over the stance.
 * @param under The model fore-aft position the hoof is centred toward.
 * @returns The centred fore-aft position, metres.
 */
export function centreQuadrupedHoofTrack(
  rest: number,
  travel: number,
  under: number,
): number {
  const reach: number = Math.abs(travel) / 2;
  return rest + Math.max(-reach, Math.min(reach, under - rest));
}
