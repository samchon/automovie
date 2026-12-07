import type { IOffset } from "./IOffset";

/** Iterate annuli by distance, then by world x and z for equal distances. */
export function* offsets(rings: number): Generator<IOffset> {
  const limit: number = rings * rings;
  for (let ring: number = 1; ring <= rings; ++ring) {
    const inner: number = ring * ring;
    const outer: number = Math.min(limit, (ring + 1) ** 2 - 1);
    const band: IOffset[] = [];
    for (let x: number = -ring; x <= ring; ++x) {
      const x2: number = x * x;
      const first: number = Math.ceil(Math.sqrt(Math.max(0, inner - x2)));
      const last: number = Math.floor(Math.sqrt(outer - x2));
      for (let z: number = first; z <= last; ++z) {
        const squared: number = x2 + z * z;
        band.push({ x, z, squared });
        if (z > 0) band.push({ x, z: -z, squared });
      }
    }
    band.sort(
      (a: IOffset, b: IOffset): number =>
        a.squared - b.squared || a.x - b.x || a.z - b.z,
    );
    yield* band;
  }
}
