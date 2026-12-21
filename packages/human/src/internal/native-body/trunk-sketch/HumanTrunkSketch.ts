/**
 * A bilateral section in a central segment's bind frame, in millimetres.
 * Height follows +Y. The two sagittal contacts and the left contact's
 * first coordinate follow +X anteriorly, with +Z to the left. Each arc
 * pair specifies its median fullness and rational shoulders w/(1+w)
 * from the sagittal contact to the flank. A single shoulder is shared.
 */
export type HumanTrunkSketch = readonly [
  bone: "pelvis" | "thorax" | "head",
  height: number,
  front: number,
  back: number,
  flank: readonly [advance: number, reach: number],
  anterior: readonly [median: number, axial: number, lateral?: number],
  posterior: readonly [median: number, axial: number, lateral?: number],
];
