import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";

const TRIG_STEPS: number = 256;
const TRIG_INV_STEP: number = TRIG_STEPS / (Math.PI * 2);
const COS_RAD_TABLE: Float64Array = Float64Array.from(
  { length: TRIG_STEPS + 1 },
  (_, i) => AutoMovieGeometryMath.cos((i * Math.PI * 2) / TRIG_STEPS),
);
const SIN_RAD_TABLE: Float64Array = Float64Array.from(
  { length: TRIG_STEPS + 1 },
  (_, i) => AutoMovieGeometryMath.sin((i * Math.PI * 2) / TRIG_STEPS),
);

/**
 * Sections across a limb. Their middle follows the quadratic B-spline that the
 * joints control, so it is straight half way along a bone and rounds each
 * joint. The sections turn with it from one middle of a bone to the next, which
 * keeps them from meeting on the inner side of a short bone's bend. The front
 * axis turns with them without a twist.
 *
 * @param joints At least two joints of the limb, in millimetres.
 * @param front Direction that the front axis follows at the first bone.
 * @returns Frame at a place counted in bones from the first joint. It goes on along the end bones.
 */
export function frameHumanLimb(
  joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
): IHumanLimbFrame {
  const bones: AutoMovieVector3Tuple[] = joints.slice(1).map((joint, i) =>
    direct(AutoMovieGeometrySolidVector.sub(joint, joints[i]!)),
  );
  const fronts: AutoMovieVector3Tuple[] = [
    direct(
      AutoMovieGeometrySolidVector.combine([
        [1, front],
        [-AutoMovieGeometrySolidVector.dot(front, bones[0]!), bones[0]!],
      ]),
    ),
  ];
  // For each transported axis the sine and (1 - cosine) coefficients
  // in Rodrigues' formula are constant throughout the bend.
  const bends: {
    readonly angle: number;
    readonly alongTurn: AutoMovieVector3Tuple;
    readonly alongHold: AutoMovieVector3Tuple;
    readonly frontTurn: AutoMovieVector3Tuple;
    readonly frontHold: AutoMovieVector3Tuple;
  }[] = [];
  for (let i: number = 1; i < bones.length; ++i) {
    const before: AutoMovieVector3Tuple = fronts[i - 1]!;
    const cross: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(bones[i - 1]!, bones[i]!);
    const angle: number = AutoMovieGeometryMath.atan2(
      bendSine(cross),
      AutoMovieGeometrySolidVector.dot(bones[i - 1]!, bones[i]!),
    );
    // A straight joint turns about any axis by nothing.
    const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(cross) ?? before;
    const along = bones[i - 1]!;
    bends.push({
      angle,
      alongTurn: AutoMovieGeometrySolidVector.cross(axis, along),
      alongHold: AutoMovieGeometrySolidVector.scale(axis, AutoMovieGeometrySolidVector.dot(along, axis)),
      frontTurn: AutoMovieGeometrySolidVector.cross(axis, before),
      frontHold: AutoMovieGeometrySolidVector.scale(axis, AutoMovieGeometrySolidVector.dot(before, axis)),
    });
    fronts.push(AutoMovieGeometrySolidVector.rotate(before, axis, angle));
  }
  const sides: AutoMovieVector3Tuple[] = bones.map((b, i) => AutoMovieGeometrySolidVector.cross(b, fronts[i]!));
  // Section searches need the plane alone. Transport the front and side
  // only when drawing the section, keeping the same origin and normal.
  function read(place: number, point?: undefined, contact?: undefined, output?: IHumanRigFrame): IHumanRigFrame;
  function read(place: number, point: AutoMovieVector3Tuple, contact?: frameHumanLimb.IContact): number;
  function read(
    place: number,
    point?: AutoMovieVector3Tuple,
    contact?: frameHumanLimb.IContact,
    output?: IHumanRigFrame,
  ): IHumanRigFrame | number {
    const joint: number = Math.round(place);
    const bend = bends[joint - 1];
    if (bend) {
      const t: number = place - joint + 0.5;
      const angle: number = bend.angle *
        AutoMovieGeometryUnitStepOperations.smoothstep(t);
      const rest: number = 1 - t;
      const w0: number = rest * rest * 0.5;
      const w1: number = 0.5 + t - t * t;
      const w2: number = t * t * 0.5;
      const j0 = joints[joint - 1]!;
      const j1 = joints[joint]!;
      const j2 = joints[joint + 1]!;
      const ox: number = w0 * j0[0] + w1 * j1[0] + w2 * j2[0];
      const oy: number = w0 * j0[1] + w1 * j1[1] + w2 * j2[1];
      const oz: number = w0 * j0[2] + w1 * j1[2] + w2 * j2[2];
      let c: number;
      let s: number;
      if (angle === 0) {
        c = 1;
        s = 0;
      } else {
        // Rotate the nearest table direction by the residual angle.
        // atan2 of a length and a dot product lies in [0, π].
        const idx: number = Math.round(angle * TRIG_INV_STEP);
        const h: number = angle - (idx * (Math.PI * 2)) / TRIG_STEPS;
        const h2: number = h * h;
        const ch: number = 1 - 0.5 * h2 + (h2 * h2) / 24;
        const sh: number = h * (1 - h2 / 6);
        const ck: number = COS_RAD_TABLE[idx]!;
        const sk: number = SIN_RAD_TABLE[idx]!;
        c = ck * ch - sk * sh;
        s = sk * ch + ck * sh;
      }
      const omc: number = 1 - c;
      const b = bones[joint - 1]!;
      const ax: number = b[0] * c + bend.alongTurn[0] * s + bend.alongHold[0] * omc;
      const ay: number = b[1] * c + bend.alongTurn[1] * s + bend.alongHold[1] * omc;
      const az: number = b[2] * c + bend.alongTurn[2] * s + bend.alongHold[2] * omc;
      // A converged plane search immediately needs the section for
      // contact. Complete its transported axes from this same rotation.
      const distance = point && (ax * (point[0] - ox) + ay * (point[1] - oy) + az * (point[2] - oz));
      if (distance !== undefined && (!contact || Math.abs(distance) >= contact.tolerance))
        return distance;
      const f = fronts[joint - 1]!;
      const fx: number = f[0] * c + bend.frontTurn[0] * s + bend.frontHold[0] * omc;
      const fy: number = f[1] * c + bend.frontTurn[1] * s + bend.frontHold[1] * omc;
      const fz: number = f[2] * c + bend.frontTurn[2] * s + bend.frontHold[2] * omc;
      const target = output ?? contact?.destination?.();
      if (target) {
        frameHumanLimb.write(target.origin, ox, oy, oz);
        frameHumanLimb.write(target.along, ax, ay, az);
        frameHumanLimb.write(target.front, fx, fy, fz);
        frameHumanLimb.write(target.side, ay * fz - az * fy, az * fx - ax * fz, ax * fy - ay * fx);
      }
      const section: IHumanRigFrame = target ?? {
        origin: [ox, oy, oz],
        along: [ax, ay, az],
        front: [fx, fy, fz],
        side: [ay * fz - az * fy, az * fx - ax * fz, ax * fy - ay * fx],
      };
      if (distance === undefined) return section;
      contact!.keep(place, section);
      return distance;
    }
    const bone: number = Math.min(
      bones.length - 1,
      Math.max(0, Math.floor(place)),
    );
    const w1: number = place - bone;
    const w0: number = 1 - w1;
    const j0 = joints[bone]!;
    const j1 = joints[bone + 1]!;
    const ox: number = w0 * j0[0] + w1 * j1[0];
    const oy: number = w0 * j0[1] + w1 * j1[1];
    const oz: number = w0 * j0[2] + w1 * j1[2];
    const along = bones[bone]!;
    if (point) return along[0] * (point[0] - ox) + along[1] * (point[1] - oy) + along[2] * (point[2] - oz);
    if (output) {
      frameHumanLimb.write(output.origin, ox, oy, oz);
      frameHumanLimb.write(output.along, along[0], along[1], along[2]);
      frameHumanLimb.write(output.front, fronts[bone]![0], fronts[bone]![1], fronts[bone]![2]);
      frameHumanLimb.write(output.side, sides[bone]![0], sides[bone]![1], sides[bone]![2]);
      return output;
    }
    return { origin: [ox, oy, oz], along, front: fronts[bone]!, side: sides[bone]! };
  }
  return Object.assign((place: number): IHumanRigFrame => read(place), {
    into: (place: number, output: IHumanRigFrame): IHumanRigFrame => read(place, undefined, undefined, output),
    ahead: (point: AutoMovieVector3Tuple, place: number, contact?: frameHumanLimb.IContact): number =>
      read(place, point, contact),
  });
}

export namespace frameHumanLimb {
  /** Each private axis owns its three components, including on a straight bone. */
  export function write(out: AutoMovieVector3Tuple, x: number, y: number, z: number): void {
    out[0] = x;
    out[1] = y;
    out[2] = z;
  }

  /** A search can keep the final section for the ensuing contact. */
  export interface IContact {
    readonly tolerance: number;
    /** A private reader may supply space only after a hit is known. */
    destination?(): IHumanRigFrame;
    keep(place: number, frame: IHumanRigFrame): void;
  }
}

interface IHumanLimbFrame {
  (place: number): IHumanRigFrame;
  /** Fill caller-owned axes instead of exposing the section. */
  into?(place: number, output: IHumanRigFrame): IHumanRigFrame;
  /** Signed distance from a point to the section plane, in millimetres. */
  ahead(point: AutoMovieVector3Tuple, place: number, contact?: frameHumanLimb.IContact): number;
}

/** Preserve the scaled, compensated length of a bend's cross product, including shallow turns. */
function bendSine(cross: AutoMovieVector3Tuple): number {
  const scale: number = Math.max(
    Math.abs(cross[0]),
    Math.abs(cross[1]),
    Math.abs(cross[2]),
  );
  if (scale === 0) return 0;
  let sum: number = 0;
  let lost: number = 0;
  for (const component of cross) {
    const ratio: number = component / scale;
    const square: number = ratio * ratio - lost;
    const next: number = sum + square;
    lost = next - sum - square;
    sum = next;
  }
  return scale * Math.sqrt(sum);
}

function direct(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(v);
  if (!unit) throw new RangeError("Two joints of a limb coincide.");
  return unit;
}
