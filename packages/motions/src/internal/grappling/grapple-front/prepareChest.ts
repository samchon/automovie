import type { IChestBody as IGrappleFrontChestBody } from "./IChestBody";

/**
 * Prepare the chest's front ahead of the hips.
 * Parameter body: The body.
 * Returns: The reader of the front, metres, by the trunk's pitch, degrees.
 */
export function prepareChest(body: IGrappleFrontChestBody): (pitch: number) => number {
  const m: typeof body.measure = body.measure;
  const height: number = m.chestHeight - m.hipHeight;
  return (pitch: number): number =>
    height * Math.sin((pitch * Math.PI) / 180) + m.chestDepth / 2;
}
