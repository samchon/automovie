import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieQuaternion,
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  acosBinary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IRouteBody } from "./IRouteBody";
import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteFoot } from "./IRouteFoot";
import type { IRouteGround } from "./IRouteGround";
import type { IRoutePose } from "./IRoutePose";
import type { IRouteStand } from "./IRouteStand";

/**
 * Prepare a body for the ground that it goes on.
 *
 * It keeps its contacts over their places on the plan and leans with the plane of
 * least squares through their heights. Contacts on one line lean it along that
 * line only, and a single one not at all.
 *
 * @param spacing Metres over which a slope or a way against the one way of a ground
 *   counts against the other limits.
 */
export function prepareRouteBody(
  body: IAutoMovieRoutePlan.IBody,
  ground: IRouteGround,
  spacing: number,
): IRouteBody {
  const { contacts, step, slope, gap } = body;
  const cores: readonly ISeparationCore[] = body.shapes.map(
    prepareSeparationCore,
  );
  let girth: number = 0, reach: number = 0;
  for (const { vertices, radius } of cores)
    for (let o: number = 0; o < vertices.length; o += 3) {
      girth =
        Math.max(girth, hypotBinary64(vertices[o]!, vertices[o + 2]!) + radius);
      reach =
        Math.max(reach, hypotBinary64(vertices[o]!, vertices[o + 1]!, vertices[o + 2]!) + radius);
    }

  // The pseudoinverse of the contacts' spread turns heights into slopes.
  const middleX: number = contacts.reduce((sum, { x }) => sum + x, 0) /
    contacts.length;
  const middleZ: number = contacts.reduce((sum, { z }) => sum + z, 0) /
    contacts.length;
  let xx: number = 0, xz: number = 0, zz: number = 0;
  for (const { x, z } of contacts) {
    xx += (x - middleX) * (x - middleX);
    xz += (x - middleX) * (z - middleZ);
    zz += (z - middleZ) * (z - middleZ);
  }
  const spread: number = xx + zz, square: number = xx * zz - xz * xz;
  const flat: boolean = square <= FLAT * spread * spread;
  const divisor: number = spread === 0
    ? Infinity
    : flat
      ? spread * spread
      : square;
  const inverseXX: number = (flat ? xx : zz) / divisor;
  const inverseXZ: number = (flat ? xz : -xz) / divisor;
  const inverseZZ: number = (flat ? zz : xx) / divisor;

  const round: boolean = body.turning.radius === 0 && contacts.every((
    { x, z },
  ) => x === 0 && z === 0) &&
    body.shapes.every((shape) => {
      const { position, rotation } = shape.transform;
      if (position.x !== 0 || position.z !== 0) return false;
      if (shape.kind === "sphere") return true;
      if (shape.kind !== "capsule") return false;
      const axis: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
      return axis.x === 0 && axis.z === 0;
    });

  return {
    cores,
    girth,
    reach,
    round,
    settle: (pose, near) => stand(pose, null, near, 0, 0),
    carry: (from, pose, course, turn) => stand(pose, from, from.y, course, turn),
  };

  function stand(
    pose: IRoutePose,
    from: IRouteStand | null,
    near: number,
    course: number,
    turn: number | null,
  ): IRouteStand {
    const sin: number = sinBinary64(pose.heading), cos: number = cosBinary64(pose.heading);
    let breach: IRouteBreach | null = null;
    function miss(
      limit: IRouteBreach["limit"],
      excess: number,
      measured: number | null,
      bound: number,
    ): void {
      if (excess > (breach === null ? 0 : breach.excess))
        breach = { limit, excess, measured, bound, solid: null, pose };
    }
    // A turn on the spot goes no way.
    const goes: boolean = from !== null && turn !== null;
    const goesX: number = sinBinary64(pose.heading + course), goesZ: number = cosBinary64(pose.heading + course);
    function follow(under: number): void {
      const onward: IAutoMovieEnvironmentPlanPoint | null = goes && under >= 0
        ? ground.onward(under)
        : null;
      if (onward === null) return;
      const along: number = goesX * onward.x + goesZ * onward.z;
      miss(
        "direction",
        -along * spacing,
        acosBinary64(Math.max(-1, Math.min(1, along))) * RAD2DEG,
        ASIDE,
      );
    }
    const feet: IRouteFoot[] = contacts.map((contact, index) => {
      const x: number = pose.x + contact.x * cos + contact.z * sin;
      const z: number = pose.z - contact.x * sin + contact.z * cos;
      const before: IRouteFoot | null = from === null ? null : from.feet[index]!;
      const expected: number = before === null ? near
        : before.height + before.slopeX * (x - before.x) + before.slopeZ * (z - before.z);
      const found: IRouteFoot | null = ground.foot(x, z, expected, before === null ? 0 : step);
      if (before !== null) follow(before.ground);
      if (found !== null && (before === null || found.ground !== before.ground))
        follow(found.ground);
      // One ground may bend between two readings, and has no step.
      if (found !== null && (before === null || found.ground === before.ground ||
        Math.abs(found.height - expected) <= step)) {
        rest(found);
        return found;
      }
      if (before !== null) {
        // The way of the contact: the body's own, and its turn about the origin.
        const way: number = turn === null ? 0 : 1, spin: number = turn === null ? 1 : turn;
        const wayX: number = way * sinBinary64(pose.heading + course) + spin * (z - pose.z);
        const wayZ: number = way * cosBinary64(pose.heading + course) - spin * (x - pose.x);
        const speed: number = hypotBinary64(wayX, wayZ);
        const over: IRouteGround.IGap | null = speed === 0 ? null
          : ground.gap(x, z, wayX / speed, wayZ / speed, expected, step);
        if (over !== null && (found === null || over.width <= gap)) {
          miss("gap", over.width - gap, over.width, gap);
          miss("step", over.rise - step, over.rise, step);
          return over.foot;
        }
      }
      if (found !== null) {
        const rise: number = Math.abs(found.height - expected);
        miss("step", rise - step, rise, step);
        rest(found);
        return found;
      }
      miss("gap", Infinity, null, gap);
      return { x, z, height: expected, slopeX: 0, slopeZ: 0, ground: -1 };
    });

    let mean: number = 0, alongX: number = 0, alongZ: number = 0;
    for (const [index, { height }] of feet.entries()) {
      mean += height / feet.length;
      alongX += (contacts[index]!.x - middleX) * height;
      alongZ += (contacts[index]!.z - middleZ) * height;
    }
    const leanX: number = inverseXX * alongX + inverseXZ * alongZ;
    const leanZ: number = inverseXZ * alongX + inverseZZ * alongZ;
    const y: number = mean - leanX * middleX - leanZ * middleZ;
    for (const [index, { height }] of feet.entries()) {
      const off: number = Math.abs(
        height - y - leanX * contacts[index]!.x - leanZ * contacts[index]!.z,
      );
      miss("step", off - step, off, step);
    }
    const riseX: number = leanX * cos +
      leanZ * sin, riseZ: number = leanZ * cos -
      leanX * sin;
    const length: number = hypotBinary64(riseX, 1, riseZ);
    const up: IAutoMovieVector3 = {
      x: -riseX / length,
      y: 1 / length,
      z: -riseZ / length,
    };
    // The shortest turn from +Y to the normal, after the heading.
    const size: number = hypotBinary64(up.z, up.x, 1 + up.y);
    const half: number = pose.heading / 2;
    const { x: qx, y: qy, z: qz, w: qw }: IAutoMovieQuaternion = multiply(
      { x: up.z / size, y: 0, z: -up.x / size, w: (1 + up.y) / size },
      { x: 0, y: sinBinary64(half), z: 0, w: cosBinary64(half) },
    );
    return {
      pose,
      feet,
      y,
      up,
      placed: Float64Array.of(pose.x, y, pose.z, qx, qy, qz, qw),
      breach,
    };

    function rest({ slopeX, slopeZ }: IRouteFoot): void {
      const rise: number = hypotBinary64(slopeX, slopeZ);
      miss("slope", (rise - slope) * spacing, rise, slope);
    }
  }
}

/** Contacts as good as on one line, relative to their spread. */
const FLAT: number = 1e-12;

/** Greatest angle between a way and the one way of a ground, degrees. */
const ASIDE: number = 90;
