import { powBinary64 } from "../../binary64/binary64Operations";
import type { IGjkEnclosedVector } from "./IGjkEnclosedVector";
import type { IGjkInterval } from "./IGjkInterval";
import { gjkZeroInterval } from "./gjkZeroInterval";
import { isGjkZeroInterval } from "./isGjkZeroInterval";
import { negateGjkInterval } from "./negateGjkInterval";
import { productGjkUpper } from "./productGjkUpper";
import { readGjkAdjacentDouble } from "./readGjkAdjacentDouble";
import { readGjkProductError } from "./readGjkProductError";
import { readGjkSumError } from "./readGjkSumError";
import { sumGjkUpper } from "./sumGjkUpper";
import { toGjkExactInterval } from "./toGjkExactInterval";

const NORM_FAST_MIN: number = powBinary64(2, -450);
const NORM_FAST_MAX: number = powBinary64(2, 450);

/** Binary64 enclosures for the represented inputs and exact rigid rotations. */
export class GjkEnclosure {
  private rounded(value: number, error: number): IGjkInterval {
    return [
      error >= 0 ? value : readGjkAdjacentDouble(value, false),
      error <= 0 ? value : readGjkAdjacentDouble(value, true),
    ];
  }

  private sum(a: number, b: number): IGjkInterval {
    if (a === -b && Math.abs(a) === Infinity) return UNBOUNDED;
    const value: number = a + b;
    // Own interval addition can overflow binary64 to +/-Infinity.
    if (Math.abs(value) === Infinity)
      return [
        readGjkAdjacentDouble(value, false),
        readGjkAdjacentDouble(value, true),
      ];
    return this.rounded(value, readGjkSumError(a, b, value));
  }

  private product(a: number, b: number): IGjkInterval {
    if (a === 0 || b === 0) return gjkZeroInterval;
    if (a === 1 || b === 1 || a === -1 || b === -1)
      return toGjkExactInterval(a * b);
    const value: number = a * b;
    // Own interval product can overflow binary64 to +/-Infinity.
    if (Math.abs(value) === Infinity)
      return [
        readGjkAdjacentDouble(value, false),
        readGjkAdjacentDouble(value, true),
      ];
    return this.rounded(value, readGjkProductError(a, b, value));
  }

  public add(a: IGjkInterval, b: IGjkInterval): IGjkInterval {
    if (isGjkZeroInterval(a)) return b;
    if (isGjkZeroInterval(b)) return a;
    const low: IGjkInterval = this.sum(a[0], b[0]);
    return a[0] === a[1] && b[0] === b[1]
      ? low
      : [low[0], this.sum(a[1], b[1])[1]];
  }

  public multiply(a: IGjkInterval, b: IGjkInterval): IGjkInterval {
    if (isGjkZeroInterval(a) || isGjkZeroInterval(b)) return gjkZeroInterval;
    const loLo: IGjkInterval = this.product(a[0], b[0]);
    if (a[0] === a[1] && b[0] === b[1]) return loLo;
    const loHi: IGjkInterval = this.product(a[0], b[1]);
    const hiLo: IGjkInterval = this.product(a[1], b[0]);
    const hiHi: IGjkInterval = this.product(a[1], b[1]);
    return [
      Math.min(loLo[0], loHi[0], hiLo[0], hiHi[0]),
      Math.max(loLo[1], loHi[1], hiLo[1], hiHi[1]),
    ];
  }

  private quotient(numerator: number, positive: number): IGjkInterval {
    if (numerator === 0) return gjkZeroInterval;
    if (positive === 1) return toGjkExactInterval(numerator);
    const value: number = numerator / positive;
    // Own interval quotient can overflow binary64 to +/-Infinity.
    if (Math.abs(value) === Infinity)
      return [
        readGjkAdjacentDouble(value, false),
        readGjkAdjacentDouble(value, true),
      ];
    const product: IGjkInterval = this.product(value, positive);
    return [
      product[1] <= numerator ? value : readGjkAdjacentDouble(value, false),
      product[0] >= numerator ? value : readGjkAdjacentDouble(value, true),
    ];
  }

  public divide(a: IGjkInterval, positive: IGjkInterval): IGjkInterval {
    if (isGjkZeroInterval(a)) return gjkZeroInterval;
    if (positive[0] <= 0 || positive[1] === Infinity) return UNBOUNDED;
    const low: IGjkInterval = this.quotient(
      a[0],
      a[0] >= 0 ? positive[1] : positive[0],
    );
    return a[0] === a[1] && positive[0] === positive[1]
      ? low
      : [low[0], this.quotient(a[1], a[1] >= 0 ? positive[0] : positive[1])[1]];
  }

  public normUpper(point: IGjkEnclosedVector): number {
    const x: IGjkInterval = point[0];
    const y: IGjkInterval = point[1];
    const z: IGjkInterval = point[2];
    const ax: number = maxMagnitude(x);
    const ay: number = maxMagnitude(y);
    const az: number = maxMagnitude(z);
    const largest: number = Math.max(ax, ay, az);
    if (largest === Infinity || largest === 0) return largest;
    const scale: number =
      largest < NORM_FAST_MIN || largest > NORM_FAST_MAX ? largest : 1;
    let sx: number = ax;
    let sy: number = ay;
    let sz: number = az;
    if (scale !== 1) {
      const divisor: IGjkInterval = toGjkExactInterval(scale);
      sx = maxMagnitude(this.divide(x, divisor));
      sy = maxMagnitude(this.divide(y, divisor));
      sz = maxMagnitude(this.divide(z, divisor));
    }
    const squared: number = sumGjkUpper(
      sumGjkUpper(
        productGjkUpper(sx, sx, sx * sx),
        productGjkUpper(sy, sy, sy * sy),
      ),
      productGjkUpper(sz, sz, sz * sz),
    );
    let length: number = Math.sqrt(squared);
    // Verify the square root even on implementations that approximate it.
    if (productLower(length, length) < squared) {
      length = readGjkAdjacentDouble(length, true);
      if (productLower(length, length) < squared) return Infinity;
    }
    return productGjkUpper(length, scale, length * scale);
  }

  private sub(a: IGjkInterval, b: IGjkInterval): IGjkInterval {
    if (isGjkZeroInterval(b)) return a;
    if (isGjkZeroInterval(a)) return negateGjkInterval(b);
    const low: IGjkInterval = this.sum(a[0], -b[1]);
    return a[0] === a[1] && b[0] === b[1]
      ? low
      : [low[0], this.sum(a[1], -b[0])[1]];
  }

  public difference(
    a: IGjkEnclosedVector,
    b: IGjkEnclosedVector,
  ): IGjkEnclosedVector {
    return [this.sub(a[0], b[0]), this.sub(a[1], b[1]), this.sub(a[2], b[2])];
  }

  public dot(a: IGjkEnclosedVector, b: IGjkEnclosedVector): IGjkInterval {
    return this.add(
      this.add(this.multiply(a[0], b[0]), this.multiply(a[1], b[1])),
      this.multiply(a[2], b[2]),
    );
  }

  public cross(
    a: IGjkEnclosedVector,
    b: IGjkEnclosedVector,
  ): IGjkEnclosedVector {
    return [
      this.add(
        this.multiply(a[1], b[2]),
        negateGjkInterval(this.multiply(a[2], b[1])),
      ),
      this.add(
        this.multiply(a[2], b[0]),
        negateGjkInterval(this.multiply(a[0], b[2])),
      ),
      this.add(
        this.multiply(a[0], b[1]),
        negateGjkInterval(this.multiply(a[1], b[0])),
      ),
    ];
  }
}

const UNBOUNDED: IGjkInterval = [-Infinity, Infinity];

function maxMagnitude(interval: IGjkInterval): number {
  return Math.max(Math.abs(interval[0]), Math.abs(interval[1]));
}

function productLower(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === 1 || b === 1 || a === -1 || b === -1) return a * b;
  const value: number = a * b;
  return readGjkProductError(a, b, value) >= 0
    ? value
    : readGjkAdjacentDouble(value, false);
}
