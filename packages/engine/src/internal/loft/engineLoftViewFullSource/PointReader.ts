/**
 * A local section retains one station's conic data independently of its axis.
 * A collapsed pole has no local reader.
 */
export type PointReader = (phi: number) => [number, number];
