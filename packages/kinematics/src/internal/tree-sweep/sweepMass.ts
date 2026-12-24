import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ISweptLinks } from "./ISweptLinks";

const RADIAN: number = Math.PI / 180;

/** One kilogram at the origin of a link. */
const POINT: IAutoMovieRigMass = {
  mass: 1,
  centre: { x: 0, y: 0, z: 0 },
  moments: { x: 0, y: 0, z: 0 },
  products: { x: 0, y: 0, z: 0 },
};

/**
 * Weigh a body from its last links to the root.
 *
 * Each link gathers the mass, the first moment and the inertia of everything that hangs
 * on it, about the root's origin. One freedom then moves that mass as one rigid part, so
 * its momentum is one product.
 *
 * @reference Pinocchio b4a22836a550cc3f76d9706bcc15d42ee7c9835e (BSD-2-Clause),
 * `include/pinocchio/src/algorithm/center-of-mass.hxx`,
 * `JacobianCenterOfMassBackwardStep`, and `centroidal.hxx`, `CcrbaBackwardStep`: the
 * inward sums and one column of momentum for each freedom.
 *
 * Where nothing weighs anything the links count alike, as points at their origins, so that the
 * centre has a place. The mass and the momentum are 0 then.
 *
 * What came off is a body of its own and counts no more, neither does a freedom behind it.
 *
 * @param masses The mass of each link, by its number.
 * @param rates The rate of each freedom, in its own unit, or `null` where nobody asks how
 *   fast the centre moves.
 */
export function sweepMass(
  rig: IAutoMovieResolvedRig,
  { frames, turns, shifts, parted }: ISweptLinks,
  masses: readonly IAutoMovieRigMass[],
  rates: Float64Array | null,
): AutoMovieKinematicsTreeSweep.IMass {
  // Whether each link still hangs on the root. A parent stands before its children.
  const hangs: boolean[] = [];
  rig.links.forEach(({ parent }, link: number): void => {
    hangs.push(!parted.has(link) && (link === 0 || hangs[parent]!));
  });
  if (masses.every(({ mass }, link: number) => mass === 0 || !hangs[link])) {
    const even: AutoMovieKinematicsTreeSweep.IMass = sweepMass(
      rig,
      { frames, turns, shifts, velocities: null, parted },
      masses.map(() => POINT),
      rates,
    );
    return { ...even, mass: 0, turning: new Float64Array(even.turning.length) };
  }
  const width: number = 6 + rig.coordinates.length;
  // Mass, first moment x y z, and inertia xx yy zz yz zx xy of what hangs on each link.
  const hung: Float64Array = new Float64Array(10 * masses.length);
  const [ox, oy, oz] = [frames[0]!, frames[1]!, frames[2]!];
  const arm: Float64Array = new Float64Array(3);
  const axes: Float64Array = new Float64Array(9);
  for (let link: number = masses.length - 1; link >= 0; --link) {
    const { mass, centre, moments, products } = masses[link]!;
    const at: number = 10 * link;
    AutoMovieGeometryRotationVectorOperations.turnVector(
      frames,
      7 * link + 3,
      centre.x,
      centre.y,
      centre.z,
      arm,
      0,
    );
    const x: number = frames[7 * link]! - ox + arm[0]!;
    const y: number = frames[7 * link + 1]! - oy + arm[1]!;
    const z: number = frames[7 * link + 2]! - oz + arm[2]!;
    AutoMovieGeometryRotationVectorOperations.turnVector(
      frames,
      7 * link + 3,
      1,
      0,
      0,
      axes,
      0,
    );
    AutoMovieGeometryRotationVectorOperations.turnVector(
      frames,
      7 * link + 3,
      0,
      1,
      0,
      axes,
      3,
    );
    AutoMovieGeometryRotationVectorOperations.turnVector(
      frames,
      7 * link + 3,
      0,
      0,
      1,
      axes,
      6,
    );
    // One entry of the inertia in world axes, `axes` holding the link's axes by rows.
    const turned = (row: number, column: number): number => {
      const [a, b, c] = [axes[row]!, axes[3 + row]!, axes[6 + row]!];
      const [d, e, f] = [axes[column]!, axes[3 + column]!, axes[6 + column]!];
      return a * (moments.x * d + products.z * e + products.y * f)
        + b * (products.z * d + moments.y * e + products.x * f)
        + c * (products.y * d + products.x * e + moments.z * f);
    };
    const own: readonly number[] = [
      mass,
      mass * x,
      mass * y,
      mass * z,
      turned(0, 0) + mass * (y * y + z * z),
      turned(1, 1) + mass * (z * z + x * x),
      turned(2, 2) + mass * (x * x + y * y),
      turned(1, 2) - mass * y * z,
      turned(2, 0) - mass * z * x,
      turned(0, 1) - mass * x * y,
    ];
    const behind: number = 10 * rig.links[link]!.parent;
    own.forEach((value: number, index: number): void => {
      hung[at + index] = hung[at + index]! + value;
      if (link > 0 && !parted.has(link))
        hung[behind + index] = hung[behind + index]! + hung[at + index]!;
    });
  }

  const total: number = hung[0]!;
  const [cx, cy, cz] = [hung[1]! / total, hung[2]! / total, hung[3]! / total];
  const derivative: Float64Array = new Float64Array(3 * width);
  const turning: Float64Array = new Float64Array(3 * width);
  const write = (freedom: number, link: number, slides: boolean): void => {
    const at: number = 10 * link;
    const unit: number = slides ? 1 : RADIAN;
    const [a, b, c] = [
      turns[3 * freedom]!,
      turns[3 * freedom + 1]!,
      turns[3 * freedom + 2]!,
    ];
    const [u, v, w] = [
      shifts[3 * freedom]!,
      shifts[3 * freedom + 1]!,
      shifts[3 * freedom + 2]!,
    ];
    const [m, rx, ry, rz] = [
      hung[at]!,
      hung[at + 1]!,
      hung[at + 2]!,
      hung[at + 3]!,
    ];
    const [xx, yy, zz, yz, zx, xy] = [
      hung[at + 4]!,
      hung[at + 5]!,
      hung[at + 6]!,
      hung[at + 7]!,
      hung[at + 8]!,
      hung[at + 9]!,
    ];
    const px: number = m * u + b * rz - c * ry;
    const py: number = m * v + c * rx - a * rz;
    const pz: number = m * w + a * ry - b * rx;
    derivative[freedom] = (unit * px) / total;
    derivative[width + freedom] = (unit * py) / total;
    derivative[2 * width + freedom] = (unit * pz) / total;
    turning[freedom] =
      unit * (xx * a + xy * b + zx * c + ry * w - rz * v - cy * pz +
      cz * py);
    turning[width +
      freedom] =
      unit * (xy * a + yy * b + yz * c + rz * u - rx * w - cz * px +
      cx * pz);
    turning[2 * width +
      freedom] =
      unit * (zx * a + yz * b + zz * c + rx * v - ry * u - cx * py +
      cy * px);
  };
  for (let freedom: number = 0; freedom < 6; ++freedom)
    write(freedom, 0, freedom < 3);
  rig.links.forEach(({ first, count }, link: number): void => {
    if (!hangs[link]) return;
    for (let index: number = first; index < first + count; ++index)
      write(6 + index, link, rig.coordinates[index]!.motion === "slide");
  });
  const speed = (row: number): number => rates!.reduce(
    (sum, rate, freedom) => sum + derivative[row * width + freedom]! * rate,
    0,
  );
  return {
    mass: total,
    centre: { x: ox + cx, y: oy + cy, z: oz + cz },
    velocity: rates && { x: speed(0), y: speed(1), z: speed(2) },
    derivative,
    turning,
  };
}
