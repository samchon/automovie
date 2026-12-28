/**
 * Largest grid width (`span + 1`) whose cubic index `(x * wide + y) * wide + z`
 * remains an exact binary64 integer (`208063^3 < 2^53 < 208064^3`).
 */
const MAX_PACKED_GRID_WIDE: number = 208063;

/** Exact key codec for 3D integer octree coordinates across arbitrary grid spans. */
export function loftGridKey(wide: number): {
  readonly encode: (x: number, y: number, z: number) => number | string;
  readonly decode: (key: number | string) => readonly [number, number, number];
} {
  if (wide <= MAX_PACKED_GRID_WIDE) {
    const stride: number = wide * wide;
    return {
      encode: (x: number, y: number, z: number): number => (x * wide + y) * wide + z,
      decode: (key: number | string): readonly [number, number, number] => {
        const value: number = key as number;
        const z: number = value % wide;
        const y: number = Math.floor(value / wide) % wide;
        const x: number = Math.floor(value / stride);
        return [x, y, z];
      },
    };
  }
  return {
    encode: (x: number, y: number, z: number): string => `${x},${y},${z}`,
    decode: (key: number | string): readonly [number, number, number] => {
      const parts: string[] = (key as string).split(",");
      return [Number(parts[0]), Number(parts[1]), Number(parts[2])];
    },
  };
}
