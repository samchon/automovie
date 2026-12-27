import { weldDistance } from "../mesh-topology/weldDistance";
import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SEPARATION_CUTS } from "./SEPARATION_CUTS";
import { SEPARATION_SHARE } from "./SEPARATION_SHARE";
import { readGapAlong } from "./readGapAlong";

/**
 * Turn a direction in A's frame until the gap along it is greatest around there.
 *
 * Each vertex of the difference allows a gap that is linear in the direction, and the
 * least of them counts. The discs take off their radius times a sine, which bends. So a
 * step maximises the least of a few planes less one common bend, over the turns along two
 * directions that are no greater than its bound. That maximum lies at the top of one plane,
 * at the top of the line where two meet, where three meet, or on the bound, where one plane
 * has its greatest place by a trust region's secular equation (More and Sorensen 1983) and a
 * line has its two ends. This is a bundle method (Lemarechal 1978) with the exact second
 * derivative, so it ends as Newton's does. Each step that is taken raises the gap, and one
 * that raises nothing gives a plane that was not known or is halved. The step that
 * promises less than the tolerance of the two solids is the last one.
 *
 * Near the axis of a disc it stops. The gap along the axis itself has to be compared.
 *
 * Reads the direction from `work.found` and writes it back with the gap.
 */
export function climbSeparation(
  a: ISeparationCore,
  b: ISeparationCore,
  work: ISeparationWorkspace,
): void {
  const { found, corner, cuts, model, relative, tilt } = work;
  const span: number = a.reach +
    b.reach +
    Math.sqrt(squareOf(relative[9]!) + squareOf(relative[10]!) + squareOf(relative[11]!));
  const rounding: number = 4 * Number.EPSILON * span;
  const least: number = Math.max(rounding, a.tolerance, b.tolerance);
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
    const steep: boolean = Math.abs(z) > Math.abs(x) &&
      Math.abs(z) > Math.abs(y);
    const flat: number = steep
      ? Math.sqrt(y * y + z * z)
      : Math.sqrt(x * x + y * y);
    const ux: number = steep ? 0 : -y / flat, uy: number = steep ? z / flat : x / flat, uz: number = steep ? -y / flat : 0;
    const vx: number = y * uz -
      z * uy, vy: number = z * ux -
      x * uz, vz: number = x * uy -
      y * ux;

    // The bend: that of the sphere of directions, and that of each disc about its axis.
    let huu: number = value, huv: number = 0, hvv: number = value;
    let slopeU: number = 0, slopeV: number = 0, taken: number = 0;
    for (let side: number = 0; side < 2; ++side) {
      const disc = side === 0 ? a.disc : b.disc;
      if (disc === null) continue;
      const axis: Float64Array = side === 0 ? disc.axis : tilt;
      const ax: number = axis[0]!, ay: number = axis[1]!, az: number = axis[2]!;
      const along: number = x * ax + y * ay + z * az;
      let ex: number = x -
        along * ax, ey: number = y -
        along * ay, ez: number = z -
        along * az;
      const lean: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
      // Along the axis of a disc the gap has a corner and no slope.
      if (lean <= SEPARATION_SHARE) return false;
      ex /= lean;
      ey /= lean;
      ez /= lean;
      slopeU -= disc.radius * (ex * ux + ey * uy + ez * uz);
      slopeV -= disc.radius * (ex * vx + ey * vy + ez * vz);
      taken += disc.radius * lean;
      const tx: number = ay * ez -
        az * ey, ty: number = az * ex -
        ax * ez, tz: number = ax * ey -
        ay * ex;
      const tu: number = tx * ux +
        ty * uy +
        tz * uz, tv: number = tx * vx +
        ty * vy +
        tz * vz;
      const bend: number = disc.radius / lean;
      huu += bend * tu * tu;
      huv += bend * tu * tv;
      hvv += bend * tv * tv;
    }
    let base: number = Infinity;
    for (let i: number = 0; i < 3 * count; i += 3) {
      const cx: number = cuts[i]!, cy: number = cuts[i +
        1]!, cz: number = cuts[i +
        2]!;
      model[i] = -(cx * x + cy * y + cz * z) - taken;
      base = Math.min(base, model[i]!);
      model[i + 1] = slopeU - (cx * ux + cy * uy + cz * uz);
      model[i + 2] = slopeV - (cx * vx + cy * vy + cz * vz);
    }

    // Compare gains from the current support. Adding a quadratic gain to
    // the absolute gap can erase a turn that still moves a witness point.
    let bestU: number = 0, bestV: number = 0, best: number = 0;
    const determinant: number = huu * hvv - huv * huv;
    const topped: boolean = huu > 0 && determinant > 0;
    // The direction of the lower bend is (mu, mv), and the greater one stands that far above it.
    const half: number = (huu -
      hvv) /
      2, spread: number = Math.sqrt(
        half * half + huv * huv,
      ), apart: number = 2 *
      spread;
    let mu: number = half >= 0 ? huv : half - spread, mv: number = half >= 0 ? -half - spread : huv;
    const long: number = Math.sqrt(mu * mu + mv * mv);
    [mu, mv] = long > 0 ? [mu / long, mv / long] : [1, 0];
    for (let i: number = 0; i < 3 * count; i += 3) {
      const pu: number = model[i + 1]!, pv: number = model[i + 2]!;
      const topU: number = topped
        ? (hvv * pu - huv * pv) / determinant
        : Infinity;
      const topV: number = topped
        ? (huu * pv - huv * pu) / determinant
        : Infinity;
      if (topU * topU + topV * topV <= turn * turn) consider(topU, topV);
      else reachBound(pu * mu + pv * mv, pv * mu - pu * mv);
      for (let j: number = i + 3; j < 3 * count; j += 3) {
        // Where two planes meet, and the greatest gap along that line.
        const du: number = pu - model[j + 1]!, dv: number = pv - model[j + 2]!;
        const rise: number = model[j]! - model[i]!;
        const square: number = du * du + dv * dv;
        if (square <= squareOf(SEPARATION_SHARE * span)) continue;
        const su: number = du * rise / square, sv: number = dv * rise / square;
        const width: number = Math.sqrt(square);
        const lu: number = -dv / width, lv: number = du / width;
        // Half the length of the line within the bound.
        const room: number = turn * turn - su * su - sv * sv;
        const bend: number = lu * (huu * lu +
          huv * lv) +
          lv * (huv * lu +
          hvv * lv);
        const way: number = pu * lu + pv * lv -
          lu * (huu * su +
          huv * sv) -
          lv * (huv * su +
          hvv * sv);
        if (bend > 0 && squareOf(way / bend) <= room)
          consider(su + way / bend * lu, sv + way / bend * lv);
        else if (room >= 0) {
          const end: number = Math.sqrt(room);
          consider(su + end * lu, sv + end * lv);
          consider(su - end * lu, sv - end * lv);
        }
        for (let k: number = j + 3; k < 3 * count; k += 3) {
          const eu: number = pu -
            model[k +
            1]!, ev: number = pv -
            model[k +
            2]!;
          const cross: number = du * ev - dv * eu;
          if (
            Math.abs(cross) <=
            SEPARATION_SHARE * width * Math.sqrt(eu * eu + ev * ev)
          )
            continue;
          const other: number = model[k]! - model[i]!;
          consider(
            (rise * ev - other * dv) / cross,
            (other * du - rise * eu) / cross,
          );
        }
      }
    }
    if (bestU === 0 && bestV === 0) return false;

    const last: boolean = best <= least;
    const nx: number = x +
      bestU * ux +
      bestV * vx, ny: number = y +
      bestU * uy +
      bestV * vy, nz: number = z +
      bestU * uz +
      bestV * vz;
    const size: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const next: number = readGapAlong(
      a,
      b,
      work,
      nx / size,
      ny / size,
      nz / size,
    );
    const full: boolean = count === SEPARATION_CUTS;
    const known: boolean = !keep();
    if (next > value || (last && next >= value - rounding)) {
      x = nx / size;
      y = ny / size;
      z = nz / size;
      value = Math.max(value, next);
      turn = Math.min(TURN, 2 * turn);
      return !last;
    }
    if (last && (known || next >= value - least)) return false;
    if (known) {
      turn = Math.sqrt(bestU * bestU + bestV * bestV) / 2;
    } else if (full) turn /= 2;
    // A turn that moves nothing by more than rounding says nothing.
    return turn * span > rounding;

    /**
     * Compare the greatest place of one plane on the bound, and its mirror image across the
     * direction of the greater bend, where the plane can have a second top.
     *
     * @param one Slope of the plane along the direction of the lower bend.
     * @param two Slope along the other one.
     */
    function reachBound(one: number, two: number): void {
      // The place is the slope over the bends raised by the same amount, and its length falls as that grows.
      // One over the length is concave in it, so Newton's steps rise to the bound without passing it.
      let raised: number = Math.max(
        Math.abs(one) / turn,
        Math.abs(two) / turn - apart,
      );
      if (!(raised > 0)) {
        // No slope along the lower bend. The place goes along it as far as the bound lets it.
        const across: number = apart > 0 ? two / apart : 0;
        const along: number = Math.sqrt(
          Math.max(0, turn * turn - across * across),
        );
        place(along, across);
        place(-along, across);
        return;
      }
      for (;;) {
        const along: number = one /
          raised, across: number = two /
          (raised +
          apart);
        const size: number = Math.sqrt(along * along + across * across);
        const next: number = raised +
          size * size * (size -
          turn) / (turn *
          (along * along / raised +
          across * across / (raised +
          apart)));
        if (size > turn && next > raised) {
          raised = next;
          continue;
        }
        const share: number = turn / size;
        place(share * along, share * across);
        place(-share * along, share * across);
        return;
      }
    }

    function place(along: number, across: number): void {
      consider(along * mu - across * mv, along * mv + across * mu);
    }

    /** Compare what the planes and the bend say of one turn, where the step may go that far. */
    function consider(u: number, v: number): void {
      if (u * u + v * v > turn * turn + weldDistance(turn * turn)) return;
      let gap: number = Infinity;
      for (let i: number = 0; i < 3 * count; i += 3)
        gap =
          Math.min(gap, model[i]! - base + model[i + 1]! * u + model[i + 2]! * v);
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
      if (
        cuts[i] === corner[0] &&
        cuts[i +
        1] === corner[1] &&
        cuts[i +
        2] === corner[2]
      )
        return false;
    let at: number = 3 * count;
    if (count < SEPARATION_CUTS) ++count;
    else {
      at = 0;
      for (let i: number = 3; i < 3 * count; i += 3)
        if (model[i]! > model[at]!) at = i;
    }
    cuts[at] = corner[0]!;
    cuts[at + 1] = corner[1]!;
    cuts[at + 2] = corner[2]!;
    return true;
  }
}
/** Greatest turn of one step, radians. */
const TURN: number = 0.5;
