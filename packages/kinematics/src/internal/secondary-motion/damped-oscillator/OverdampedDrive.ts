export type OverdampedDrive = (
  t: number,
  slowTime: number,
  fastTime: number,
  drift: number,
) => readonly [number, number];
