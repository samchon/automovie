import type { IImplicitSheet } from "./IImplicitSheet";

/**
 * Let the skin beside a pushed place slide along with it.
 *
 * Vaillant et al., "Implicit Skinning" (2013), section 4.3: a point moves in
 * its tangent plane towards the mean value middle of its ring by
 * `1 - (1 - |e|)^2`, where `e` is the error that the push corrected, in units of
 * the field. The field runs over the part's radius, so `e` here is the push over
 * that radius. The source moves the pushed points as well.
 *
 * Own: the pushed points stay where contact put them. A point beside them has no
 * push of its own and takes the mean of its ring's errors, so the slide fades
 * over the rings around the push and starts from nothing with it.
 *
 * @param sheet The region's points.
 * @param positions Skinned positions, metres.
 * @param pushes Each pushed vertex's displacement, metres. The slides are added.
 * @param radius The part's radius, metres.
 */
export function slideImplicitSkin(
  sheet: IImplicitSheet,
  positions: ArrayLike<number>,
  pushes: Map<number, readonly [number, number, number]>,
  radius: number,
): void {
  const { pointOf, copies, rings, shares }: IImplicitSheet = sheet;
  const errors: Map<number, number> = new Map();
  const places: Map<number, number[]> = new Map();
  const placeOf = (p: number): number[] => {
    let place: number[] | undefined = places.get(p);
    if (place === undefined) {
      const o: number = 3 * copies[p]![0]!;
      place = [positions[o]!, positions[o + 1]!, positions[o + 2]!];
      places.set(p, place);
    }
    return place;
  };
  for (const [v, push] of pushes) {
    const p: number | undefined = pointOf.get(v);
    if (p === undefined || errors.has(p)) continue;
    errors.set(p, Math.min(1, Math.hypot(...push) / radius));
    const place: number[] = placeOf(p);
    for (let k: number = 0; k < 3; ++k) place[k] = place[k]! + push[k]!;
  }
  const pushed: ReadonlySet<number> = new Set(errors.keys());
  const belt: Set<number> = new Set();
  for (let pass: number = 0; pass < PASSES; ++pass) {
    for (const p of pass === 0 ? pushed : [...belt])
      for (const q of rings[p]!)
        if (!pushed.has(q) && rings[q]!.length > 0) belt.add(q);
    const moved: [p: number, error: number, place: number[]][] = [];
    for (const p of belt) {
      const ring: readonly number[] = rings[p]!;
      const [x, y, z]: number[] = placeOf(p);
      const middle: number[] = [0, 0, 0];
      const normal: number[] = [0, 0, 0];
      let error: number = 0;
      let spread: number = 0;
      for (let i: number = 0; i < ring.length; ++i) {
        const share: number = shares[p]![i]!;
        const a: number[] = placeOf(ring[i]!);
        const b: number[] = placeOf(ring[(i + 1) % ring.length]!);
        error += share * (errors.get(ring[i]!) ?? 0);
        const [ax, ay, az]: number[] = [a[0]! - x!, a[1]! - y!, a[2]! - z!];
        const [bx, by, bz]: number[] = [b[0]! - x!, b[1]! - y!, b[2]! - z!];
        spread += ax! ** 2 + ay! ** 2 + az! ** 2;
        middle[0]! += share * ax!;
        middle[1]! += share * ay!;
        middle[2]! += share * az!;
        normal[0]! += ay! * bz! - az! * by!;
        normal[1]! += az! * bx! - ax! * bz!;
        normal[2]! += ax! * by! - ay! * bx!;
      }
      const square: number =
        normal[0]! ** 2 + normal[1]! ** 2 + normal[2]! ** 2;
      // A ring drawn together to a line or a point has no tangent plane.
      if (square <= FLAT * spread ** 2) continue;
      const height: number =
        (middle[0]! * normal[0]! +
          middle[1]! * normal[1]! +
          middle[2]! * normal[2]!) /
        square;
      const strength: number = 1 - (1 - error) ** 2;
      moved.push([
        p,
        error,
        [x!, y!, z!].map(
          (c: number, k: number): number =>
            c + strength * (middle[k]! - height * normal[k]!),
        ),
      ]);
    }
    for (const [p, error, place] of moved) {
      errors.set(p, error);
      places.set(p, place);
    }
  }
  for (const p of belt) {
    const place: number[] = places.get(p)!;
    for (const v of copies[p]!) {
      const shift: [number, number, number] = [
        place[0]! - positions[3 * v]!,
        place[1]! - positions[3 * v + 1]!,
        place[2]! - positions[3 * v + 2]!,
      ];
      if (shift[0] !== 0 || shift[1] !== 0 || shift[2] !== 0) pushes.set(v, shift);
    }
  }
}

/** The slides after each march in the authors' code of Vaillant et al. 2013. */
const PASSES: number = 7;

/**
 * Own: a ring's squared area over its squared spread, below which rounding
 * alone gives its direction.
 */
const FLAT: number = 1e-12;
