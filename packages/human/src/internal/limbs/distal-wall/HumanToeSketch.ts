type Point = readonly [u: number, v: number];
type Four = readonly [number, number, number, number];

/** Signed hinge offset and contacts in mm, followed by four or eight arc controls. */
export type HumanToeSketch = readonly [
  distanceMm: number,
  dorsal: Point, positive: Point, plantar: Point, negative: Point,
  ...arcs: [shoulders: Four] | [shoulders: readonly [...Four, ...Four], medians: Four],
];
