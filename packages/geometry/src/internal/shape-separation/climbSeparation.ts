import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SEPARATION_CUTS } from "./SEPARATION_CUTS";
import { readGapAlong } from "./readGapAlong";

/** Greatest turn of one step, radians. */
const TURN: number = 0.5;
/** Sine below which a direction runs along the axis of a disc, where the gap has a corner and no slope. */
const EDGE: number = 1e-9;
/** Radians below which a step says nothing. */
const STILL: number = 1e-14;

/**
 * Turn a direction in A's frame until the gap along it is greatest around there.
 *
 * Each vertex of the difference allows a gap that is linear in the direction, and the
 * least of them counts. The discs take off their radius times a sine, which bends. So a
 * step maximises the least of a few planes less one common bend, over the turns along two
 * directions, and that maximum lies where one, two or three of the planes meet. This is a
 * bundle method (Lemarechal 1978) with the exact second derivative, so it ends as
 * Newton's does. Each step that is taken raises the gap, and one that raises nothing gives
 * a plane that was not known or is halved.
 *
 * Near the axis of a disc it stops. The gap along the axis itself has to be compared.
 *
 * Reads the direction from `work.found` and writes it back with the gap.
 */
export function climbSeparation(a: ISeparationCore, b: ISeparationCore, work: ISeparationWorkspace): void {
  const { found, corner, cuts, model, relative, tilt } = work;
  const span: number = a.reach + b.reach + Math.sqrt(relative[9]! ** 2 + relative[10]! ** 2 + relative[11]! ** 2);
  const least: number = 4 * Number.EPSILON * span;
  let x: number = found[0]!, y: number = found[1]!, z: number = found[2]!;
  let value: number = readGapAlong(a, b, work, x, y, z);
  let count: number = 0;
  let turn: number = TURN;
  keep();
  while (climb());
  found[0] = x;
  found[1] = y;
  found[2] = z;
  found[3] = value;

  /** Take one step. Returns whether another one can raise the gap. */
  function climb(): boolean {
    const steep: boolean = Math.abs(z) > Math.abs(x) && Math.abs(z) > Math.abs(y);
    const flat: number = steep ? Math.sqrt(y * y + z * z) : Math.sqrt(x * x + y * y);
    const ux: number = steep ? 0 : -y / flat, uy: number = steep ? z / flat : x / flat, uz: number = steep ? -y / flat : 0;
    const vx: number = y * uz - z * uy, vy: number = z * ux - x * uz, vz: number = x * uy - y * ux;

    // The bend: that of the sphere of directions, and that of each disc about its axis.
    let huu: number = value, huv: number = 0, hvv: number = value;
    let slopeU: number = 0, slopeV: number = 0, taken: number = 0;
    for (let side: number = 0; side < 2; ++side) {
      const disc = side === 0 ? a.disc : b.disc;
      if (disc === null) continue;
      const axis: Float64Array = side === 0 ? disc.axis : tilt;
      const ax: number = axis[0]!, ay: number = axis[1]!, az: number = axis[2]!;
      const along: number = x * ax + y * ay + z * az;
      let ex: number = x - along * ax, ey: number = y - along * ay, ez: number = z - along * az;
      const lean: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (lean <= EDGE) return false;
      ex /= lean;
      ey /= lean;
      ez /= lean;
      slopeU -= disc.radius * (ex * ux + ey * uy + ez * uz);
      slopeV -= disc.radius * (ex * vx + ey * vy + ez * vz);
      taken += disc.radius * lean;
      const tx: number = ay * ez - az * ey, ty: number = az * ex - ax * ez, tz: number = ax * ey - ay * ex;
      const tu: number = tx * ux + ty * uy + tz * uz, tv: number = tx * vx + ty * vy + tz * vz;
      const bend: number = disc.radius / lean;
      huu += bend * tu * tu;
      huv += bend * tu * tv;
      hvv += bend * tv * tv;
    }
    for (let i: number = 0; i < 3 * count; i += 3) {
      const cx: number = cuts[i]!, cy: number = cuts[i + 1]!, cz: number = cuts[i + 2]!;
      model[i] = -(cx * x + cy * y + cz * z) - taken;
      model[i + 1] = slopeU - (cx * ux + cy * uy + cz * uz);
      model[i + 2] = slopeV - (cx * vx + cy * vy + cz * vz);
    }

    let bestU: number = 0, bestV: number = 0, best: number = value;
    const determinant: number = huu * hvv - huv * huv;
    for (let i: number = 0; i < 3 * count; i += 3) {
      const pu: number = model[i + 1]!, pv: number = model[i + 2]!;
      if (huu > 0 && determinant > 0) consider((hvv * pu - huv * pv) / determinant, (huu * pv - huv * pu) / determinant);
      const steepness: number = Math.sqrt(pu * pu + pv * pv);
      if (steepness > 0) consider(turn * pu / steepness, turn * pv / steepness);
      for (let j: number = i + 3; j < 3 * count; j += 3) {
        // Where two planes meet, and the greatest gap along that line.
        const du: number = pu - model[j + 1]!, dv: number = pv - model[j + 2]!;
        const rise: number = model[j]! - model[i]!;
        const square: number = du * du + dv * dv;
        if (square <= (EDGE * span) ** 2) continue;
        const su: number = du * rise / square, sv: number = dv * rise / square;
        const width: number = Math.sqrt(square);
        const lu: number = -dv / width, lv: number = du / width;
        const bend: number = lu * (huu * lu + huv * lv) + lv * (huv * lu + hvv * lv);
        const way: number = pu * lu + pv * lv - lu * (huu * su + huv * sv) - lv * (huv * su + hvv * sv);
        if (bend > 0) consider(su + way / bend * lu, sv + way / bend * lv);
        else {
          consider(su + turn * lu, sv + turn * lv);
          consider(su - turn * lu, sv - turn * lv);
        }
        for (let k: number = j + 3; k < 3 * count; k += 3) {
          const eu: number = pu - model[k + 1]!, ev: number = pv - model[k + 2]!;
          const cross: number = du * ev - dv * eu;
          if (Math.abs(cross) <= EDGE * width * Math.sqrt(eu * eu + ev * ev)) continue;
          const other: number = model[k]! - model[i]!;
          consider((rise * ev - other * dv) / cross, (other * du - rise * eu) / cross);
        }
      }
    }
    if (bestU === 0 && bestV === 0) return false;

    const last: boolean = best - value <= least;
    const nx: number = x + bestU * ux + bestV * vx, ny: number = y + bestU * uy + bestV * vy, nz: number = z + bestU * uz + bestV * vz;
    const size: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const next: number = readGapAlong(a, b, work, nx / size, ny / size, nz / size);
    const full: boolean = count === SEPARATION_CUTS;
    const known: boolean = !keep();
    if (next > value || (last && next >= value - least)) {
      x = nx / size;
      y = ny / size;
      z = nz / size;
      value = Math.max(value, next);
      turn = Math.min(TURN, 2 * turn);
      return !last;
    }
    if (known) {
      if (last) return false;
      turn = Math.sqrt(bestU * bestU + bestV * bestV) / 2;
    } else if (full) turn /= 2;
    return turn > STILL;

    /** Compare what the planes and the bend say of one turn. */
    function consider(u: number, v: number): void {
      const way: number = Math.sqrt(u * u + v * v);
      if (way > turn) {
        u *= turn / way;
        v *= turn / way;
      }
      let gap: number = Infinity;
      for (let i: number = 0; i < 3 * count; i += 3) gap = Math.min(gap, model[i]! + model[i + 1]! * u + model[i + 2]! * v);
      gap -= (huu * u * u + 2 * huv * u * v + hvv * v * v) / 2;
      if (!(gap > best)) return;
      best = gap;
      bestU = u;
      bestV = v;
    }
  }

  /** Keep the point that was read last, in the place of the one that allows most where there is no room. Returns whether it is new. */
  function keep(): boolean {
    for (let i: number = 0; i < 3 * count; i += 3)
      if (cuts[i] === corner[0] && cuts[i + 1] === corner[1] && cuts[i + 2] === corner[2]) return false;
    let at: number = 3 * count;
    if (count < SEPARATION_CUTS) ++count;
    else {
      at = 0;
      for (let i: number = 3; i < 3 * count; i += 3) if (model[i]! > model[at]!) at = i;
    }
    cuts[at] = corner[0]!;
    cuts[at + 1] = corner[1]!;
    cuts[at + 2] = corner[2]!;
    return true;
  }
}
