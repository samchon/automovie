import type { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Prepare the submerged volume of a cylinder about `Y`, with a half ball on each end where
 * `capped`.
 *
 * All is in closed form. With the plane at a height of `k` over the middle, its normal
 * leaning by `s` from the axis and by `p` along it, the deepest way of the solid lies in one
 * upright half plane, and a section across the axis is a disk cut by a chord. The wall adds
 * these cut disks from end to end, and each half ball is a ball cut by two planes.
 *
 * The solid is its own image through its middle, so a middle below the plane asks for what
 * remains above. The smaller part is therefore never a difference of two large ones.
 */
export function submergeRound(
  radius: number,
  halfLength: number,
  capped: boolean,
): AutoMovieGeometryPhysics.ISubmergedVolume {
  const whole: number =
    Math.PI * (radius * radius) * (2 * halfLength + (capped ? (4 * radius) / 3 : 0));
  /** The volume, the area of the section and its first moments outward and along the axis. */
  const sums: Float64Array = new Float64Array(4);
  return {
    get arm(): number {
      return capped ? radius + halfLength : hypotBinary64(radius, halfLength);
    },
    below: (height, x, y, z, gradient) => {
      const over: number = Math.abs(height);
      const lean: number = hypotBinary64(x, z);
      const along: number = Math.abs(y);
      sums.fill(0);
      addWall(sums, radius, halfLength, over, lean, along);
      if (capped)
        for (const side of [1, -1])
          addHalfBall(sums, radius, halfLength, over - side * along * halfLength, lean, along, side);
      const volume: number = height < 0 ? whole - sums[0]! : sums[0]!;
      if (gradient) {
        const area: number = sums[1]!;
        // The image through the middle turns both moments around.
        const outward: number = lean > 0 ? (height < 0 ? -sums[2]! : sums[2]!) / lean : 0;
        const upward: number = height < 0 ? -sums[3]! : sums[3]!;
        gradient[0] = 0 - area;
        gradient[1] = outward * x;
        gradient[2] = y < 0 ? -upward : upward;
        gradient[3] = outward * z;
      }
      return [volume, volume];
    },
  };
}

/**
 * Add the part of the wall below the plane.
 *
 * The depth of the rim below the plane grows evenly from one end to the other, so the sums
 * of the cut disks are the differences of their integrals over the depth, divided by
 * `along`. These differences cancel where the depth hardly changes. There three stations of
 * Gauss and Legendre take their place. The rule misses by `w^6 / 31500` times the sixth
 * derivative, for a change of `w` to either side of a depth `d`. That derivative of a chord
 * is at most about 60 times the chord over `d^6`. With `w <= d / 64` this leaves less than
 * `1e-13` of the sum, while the differences lose about five bits there and fewer beyond.
 */
function addWall(
  sums: Float64Array,
  radius: number,
  halfLength: number,
  over: number,
  lean: number,
  along: number,
): void {
  const reach: number = radius * lean;
  const lift: number = along * halfLength;
  const deep: number = reach + lift - over;
  const shallow: number = reach - lift - over;
  const square: number = radius * radius;
  if (deep <= 0) {
    // An end that lies in the plane counts by the mean of both its sides.
    if (deep === 0 && lean === 0 && halfLength > 0) {
      const area: number = (Math.PI * square) / 2;
      sums[1]! += area;
      sums[3]! += area * halfLength;
    }
    return;
  }
  if (shallow > 0 && 64 * lift <= reach - over) {
    for (const [station, weight] of STATIONS) {
      const depth: number = reach - over + station * lift;
      const { sine, area } = cutDisk(depth, reach);
      const section: number = (4 * halfLength * square * weight * sine) / reach;
      sums[0]! += 2 * halfLength * square * weight * area;
      sums[1]! += section;
      sums[2]! += (section * radius * (reach - depth)) / reach;
      sums[3]! += section * halfLength * station;
    }
    return;
  }
  const far: ICutDisk = cutDisk(deep, reach);
  const near: ICutDisk = cutDisk(shallow, reach);
  const volume: number = (square * (far.volume - near.volume)) / along;
  const bow: number = far.sine * (far.sine * far.sine) - near.sine * (near.sine * near.sine);
  sums[0]! += volume;
  sums[1]! += (square * (far.area - near.area)) / along;
  sums[2]! += (2 * square * radius * bow) / (3 * along);
  sums[3]! += (halfLength * square * (far.area + near.area) - volume) / along;
}

/** Places and weights of the rule of Gauss and Legendre on three stations, from -1 to 1. */
const STATIONS: readonly (readonly [station: number, weight: number])[] = [
  [-Math.sqrt(0.6), 5 / 18],
  [0, 4 / 9],
  [Math.sqrt(0.6), 5 / 18],
];

/**
 * Cut a disk of radius 1 by a chord. `depth` and `reach` share one unit, in which the
 * radius measures `reach`.
 */
function cutDisk(depth: number, reach: number): ICutDisk {
  if (depth <= 0) return { sine: 0, area: 0, volume: 0 };
  if (depth >= 2 * reach)
    return { sine: 0, area: Math.PI, volume: Math.PI * (depth - reach) };
  const share: number = depth / reach;
  const sine: number = Math.sqrt(share * (2 - share));
  const cosine: number = 1 - share;
  const angle: number = atan2Binary64(sine, cosine);
  if (angle >= 0.5)
    return {
      sine,
      area: angle - sine * cosine,
      volume: reach * (sine - angle * cosine - (sine * (sine * sine)) / 3),
    };
  // Both formulas cancel for a shallow cut, whose powers of the angle do not. Below half a
  // radian the eleventh term is less than the rounding of the sum.
  let area: number = 0;
  let volume: number = 0;
  let term: number = (angle * (angle * angle)) / 6;
  let four: number = 4;
  let nine: number = 9;
  for (let i: number = 1; i <= 10; ++i) {
    area += four * term;
    volume -= ((nine - 1) / 4 - 2 * i) * term;
    term *= (-angle * angle) / ((2 * i + 2) * (2 * i + 3));
    four *= 4;
    nine *= 9;
  }
  return { sine, area, volume: reach * volume };
}

/** A disk of radius 1 that a chord cuts. */
interface ICutDisk {
  /** Half the length of the chord. */
  readonly sine: number;

  /** The area of the part below the chord. */
  readonly area: number;

  /** The integral of that area over the depth, in the unit of the depth. */
  readonly volume: number;
}

/**
 * Add the part of a half ball below the plane.
 *
 * A ball that the plane cuts is halved by the end of the wall. Both halves together are its
 * cap. Their difference follows from the divergence theorem, by which three times the volume
 * of either half is its spherical area times the radius less its section times the height of
 * the centre. That area is twice the angle between both circles less the turn of the smaller
 * one along its arc (Gauss and Bonnet). The difference is written here in the depth of the
 * ball, so that it keeps its digits for a shallow cap.
 *
 * @param over Height of the centre of the ball over the plane.
 * @param side 1 for the end that lies deeper and -1 for the other.
 */
function addHalfBall(
  sums: Float64Array,
  radius: number,
  halfLength: number,
  over: number,
  lean: number,
  along: number,
  side: number,
): void {
  if (over >= radius) return;
  const ball: number = (4 * Math.PI * (radius * (radius * radius))) / 3;
  const height: number = Math.abs(over);
  if (height >= radius) {
    sums[0]! += ball / 2;
    return;
  }
  const depth: number = radius - height;
  /** The square of the radius of the section, and what a cap has besides pi / 3. */
  const square: number = depth * (radius + height);
  const cap: number = depth * depth * (2 * radius + height);
  const reach: number = radius * lean;
  let odd: number;
  let tilt: number;
  let bow: number = 0;
  if (height >= reach) {
    // The plane passes the end of the wall by, so one half has the whole section. At the
    // centre the section is the end itself, and each half has the mean of both its sides.
    odd = (Math.PI * cap) / 3;
    tilt = height > 0 ? Math.PI * square : 0;
  } else {
    /** The place and half the length of the chord in which the plane meets the end of the wall. */
    const place: number = height / lean;
    const half: number = (Math.sqrt(reach - height) * Math.sqrt(reach + height)) / lean;
    const share: number = along * place * half;
    const turn: number = atan2Binary64(along * place, half);
    const rest: number = atan2Binary64(
      along * depth * half,
      lean * (half * half) + along * along * place * radius,
    );
    odd = (2 * (2 * (radius * (radius * radius)) * rest + cap * turn - height * share)) / 3;
    tilt = 2 * (square * turn + share);
    bow = (2 * (half * (half * half))) / 3;
  }
  const whole: number = (Math.PI * cap) / 3;
  const area: number = (Math.PI * square + (over < 0 ? -side : side) * tilt) / 2;
  sums[0]! += ((over < 0 ? ball - whole : whole) + side * odd) / 2;
  sums[1]! += area;
  sums[2]! += area * over * lean - side * bow * along;
  sums[3]! += area * over * along + side * bow * lean + side * area * halfLength;
}
