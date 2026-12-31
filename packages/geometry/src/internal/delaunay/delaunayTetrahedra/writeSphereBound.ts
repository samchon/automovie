import { adjacentFloat64 } from "../../binary64/binary64Operations/adjacentFloat64";

/** Store the centre and conservative squared radius used to filter a finite cell. */
export function writeSphereBound(
  cellSphere: Float64Array,
  px: Float64Array,
  py: Float64Array,
  pz: Float64Array,
  slot: number,
  a: number,
  b: number,
  c: number,
  d: number,
): void {
  const base: number = slot * 4;
  const ax: number = px[a]!;
  const ay: number = py[a]!;
  const az: number = pz[a]!;
  const rbx: number = px[b]! - ax;
  const rby: number = py[b]! - ay;
  const rbz: number = pz[b]! - az;
  const rcx: number = px[c]! - ax;
  const rcy: number = py[c]! - ay;
  const rcz: number = pz[c]! - az;
  const rdx: number = px[d]! - ax;
  const rdy: number = py[d]! - ay;
  const rdz: number = pz[d]! - az;
  // Outside this window the exact predicate alone decides membership.
  // Never form a determinant with overflowing edge products.
  cellSphere[base] = 0;
  cellSphere[base + 1] = 0;
  cellSphere[base + 2] = 0;
  cellSphere[base + 3] = Infinity;
  const origin: number = Math.max(ax, ay, az, -ax, -ay, -az);
  if (
    Math.max(rbx, rby, rbz, rcx, rcy, rcz, rdx, rdy, rdz) > 1e60 ||
    Math.min(rbx, rby, rbz, rcx, rcy, rcz, rdx, rdy, rdz) < -1e60 ||
    origin > 1e100
  ) return;
  const b2: number = rbx * rbx + rby * rby + rbz * rbz;
  const c2: number = rcx * rcx + rcy * rcy + rcz * rcz;
  const d2: number = rdx * rdx + rdy * rdy + rdz * rdz;
  const maxL2: number = b2 > c2 ? (b2 > d2 ? b2 : d2) : c2 > d2 ? c2 : d2;
  if (maxL2 < 1e-120) return;
  const length: number = Math.sqrt(maxL2);
  const volume: number = maxL2 * length;
  const cdx: number = rcy * rdz - rcz * rdy;
  const cdy: number = rcz * rdx - rcx * rdz;
  const cdz: number = rcx * rdy - rcy * rdx;
  const det: number = rbx * cdx + rby * cdy + rbz * cdz;
  const absDet: number = det < 0 ? -det : det;
  if (absDet <= 1e-6 * volume) return;
  const dbx: number = rdy * rbz - rdz * rby;
  const dby: number = rdz * rbx - rdx * rbz;
  const dbz: number = rdx * rby - rdy * rbx;
  const bcx: number = rby * rcz - rbz * rcy;
  const bcy: number = rbz * rcx - rbx * rcz;
  const bcz: number = rbx * rcy - rby * rcx;
  const inv2Det: number = 0.5 / det;
  const ux: number = (b2 * cdx + c2 * dbx + d2 * bcx) * inv2Det;
  const uy: number = (b2 * cdy + c2 * dby + d2 * bcy) * inv2Det;
  const uz: number = (b2 * cdz + c2 * dbz + d2 * bcz) * inv2Det;
  const r2: number = ux * ux + uy * uy + uz * uz;
  const ox: number = ax + ux;
  const oy: number = ay + uy;
  const oz: number = az + uz;
  const r: number = Math.sqrt(r2);
  // Write L for the longest edge from a. Each of the determinant's six
  // monomials and each of the numerator's eighteen sees at most 16
  // roundings, including edge subtraction. With e = Number.EPSILON,
  // (1 + e/2)^16 - 1 < 9e. Allow 128e L^3 and 512e L^4 respectively,
  // including rounded L and tiny products (L^4 >= 1e-240).
  // The determinant gate leaves |D_exact| > |det|/2. Subtracting the
  // quotients N/(2D) bounds each centre offset error, including division,
  // by 1024e (L+r) L^3/|det|. Twice its vector norm covers both the
  // radius change and centre motion. The last term covers translation,
  // the rounded radius and the query's three differences and squared norm.
  const offsetError: number =
    (1024 * Number.EPSILON * (length + r) * volume) / absDet;
  // The largest translated component is at most the origin magnitude plus r.
  const scale: number = length + r + 3 * (origin + r);
  const rBound: number = adjacentFloat64(
    r + 4 * offsetError + 32 * Number.EPSILON * scale, true,
  );
  cellSphere[base] = ox;
  cellSphere[base + 1] = oy;
  cellSphere[base + 2] = oz;
  cellSphere[base + 3] = adjacentFloat64(rBound * rBound, true);
}
