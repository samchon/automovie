import type { IEffectParticleBlock } from "./IEffectParticleBlock";

/** Allocate only blocks visited by the reader, including after a long seek. */
export function effectParticleBlock(
  blocks: Map<number, IEffectParticleBlock>,
  index: number,
): IEffectParticleBlock | undefined {
  if (index >= 65_536) return undefined;
  const first: number = index - index % LENGTH;
  const known: IEffectParticleBlock | undefined = blocks.get(first);
  if (known !== undefined) return known;
  const block: IEffectParticleBlock = {
    first,
    flags: new Uint8Array(LENGTH),
    spawns: new Float64Array(LENGTH),
    lifetimes: new Float64Array(LENGTH),
    posX: new Float64Array(LENGTH),
    posY: new Float64Array(LENGTH),
    posZ: new Float64Array(LENGTH),
    velX: new Float64Array(LENGTH),
    velY: new Float64Array(LENGTH),
    velZ: new Float64Array(LENGTH),
    landings: new Float64Array(LENGTH),
  };
  blocks.set(first, block);
  return block;
}

// Keep the original 64-slot initial allocation and 65,536-slot ceiling per reader.
const LENGTH: number = 64;
