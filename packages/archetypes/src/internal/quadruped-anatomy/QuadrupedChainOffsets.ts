/**
 * Four bars' ends from their tops, from the top of a limb to its digit, in a
 * source rig's side view: metres ahead and metres down.
 */
export type QuadrupedChainOffsets = readonly [
  Readonly<{ ahead: number; down: number }>,
  Readonly<{ ahead: number; down: number }>,
  Readonly<{ ahead: number; down: number }>,
  Readonly<{ ahead: number; down: number }>,
];
