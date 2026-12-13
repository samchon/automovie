import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { powBinary64 } from "../binary64/binary64Operations";
import { applyXpbdAngularVelocityPair } from "../xpbd-dynamics/applyXpbdAngularVelocityPair";
import { applyXpbdVelocityPair } from "../xpbd-dynamics/applyXpbdVelocityPair";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
import { readXpbdWorldArm } from "../xpbd-world/readXpbdWorldArm";

const EXTREME_LOW: number = powBinary64(2, -511);
const EXTREME_HIGH: number = powBinary64(2, 511);

/**
 * The velocity pass over the contacts that pressed this step (Mueller, Macklin,
 * Chentanez, Jeschke and Kim 2020, section 3.6): dynamic friction on each
 * patch, along it and about its normal, at most what the cone and the
 * torsional limit leave after the positional friction, and each pressed
 * point's normal velocity set to the restitution of its approach.
 * @param h The substep, seconds.
 * @param gravity The world gravity's magnitude, metres per second squared.
 * @returns One pass over the step's contacts.
 */
export function prepareSolveXpbdContactVelocities(
  h: number,
  gravity: number,
): (patches: AutoMovieEngineXpbdWorld.IPatches) => void {
  // The approach gravity alone gives in two substeps.
  const resting: number = 2 * gravity * h;
  return (patches) => {
    for (let pi: number = 0; pi < patches.length; pi++) {
      const patch: readonly AutoMovieEngineXpbdWorld.IContact[] = patches[pi]!;
      const patchLen: number = patch.length;
      let pressedCount: number = 0;
      let pressed: number = 0;
      let sumAx: number = 0;
      let sumAy: number = 0;
      let sumAz: number = 0;
      let sumBx: number = 0;
      let sumBy: number = 0;
      let sumBz: number = 0;
      for (let ci: number = 0; ci < patchLen; ci++) {
        const contact: AutoMovieEngineXpbdWorld.IContact = patch[ci]!;
        if (contact.normalLambda <= 0) continue;
        pressedCount++;
        pressed += contact.normalLambda;
        sumAx += contact.localA.x;
        sumAy += contact.localA.y;
        sumAz += contact.localA.z;
        sumBx += contact.localB.x;
        sumBy += contact.localB.y;
        sumBz += contact.localB.z;
      }
      if (pressedCount === 0) continue;
      const head: AutoMovieEngineXpbdWorld.IContact = patch[0]!;
      const first: AutoMovieEngineXpbdBody = head.a.body;
      const second: AutoMovieEngineXpbdBody = head.b.body;
      const hn: IAutoMovieVector3 = head.normal;

      // Dynamic friction on the patch: an impulse against the centroid's
      // slip, at most what the cone mu * sum(lambda_n) leaves after the
      // positional friction, over h, and at most what stops the slip.
      const invPressed: number = 1 / pressedCount;
      const centreA: IAutoMovieVector3 = readXpbdWorldArm(first, {
        x: sumAx * invPressed,
        y: sumAy * invPressed,
        z: sumAz * invPressed,
      });
      const centreB: IAutoMovieVector3 = readXpbdWorldArm(second, {
        x: sumBx * invPressed,
        y: sumBy * invPressed,
        z: sumBz * invPressed,
      });
      const vA: IAutoMovieVector3 = first.velocityAtPoint({
        x: first.center.x + centreA.x,
        y: first.center.y + centreA.y,
        z: first.center.z + centreA.z,
      });
      const vB: IAutoMovieVector3 = second.velocityAtPoint({
        x: second.center.x + centreB.x,
        y: second.center.y + centreB.y,
        z: second.center.z + centreB.z,
      });
      const vx: number = vA.x - vB.x;
      const vy: number = vA.y - vB.y;
      const vz: number = vA.z - vB.z;
      const vn: number = vx * hn.x + vy * hn.y + vz * hn.z;
      const vtx: number = vx - hn.x * vn;
      const vty: number = vy - hn.y * vn;
      const vtz: number = vz - hn.z * vn;
      const speed: number = vecLen(vtx, vty, vtz);
      if (speed > 0) {
        const dx: number = -vtx / speed;
        const dy: number = -vty / speed;
        const dz: number = -vtz / speed;
        const direction: IAutoMovieVector3 = { x: dx, y: dy, z: dz };
        const weight: number =
          readXpbdConstraintWeight(first, direction, centreA) +
          readXpbdConstraintWeight(second, direction, centreB);
        const tl: IAutoMovieVector3 = head.tangentLambda;
        const amount: number = Math.min(
          (head.friction * pressed - vecLen(tl.x, tl.y, tl.z)) / h -
            head.tangentImpulse,
          speed / weight,
        );
        if (weight > 0 && amount > 0) {
          head.tangentImpulse += amount;
          const jx: number = dx * amount;
          const jy: number = dy * amount;
          const jz: number = dz * amount;
          head.frictionImpulse = {
            x: head.frictionImpulse.x + jx,
            y: head.frictionImpulse.y + jy,
            z: head.frictionImpulse.z + jz,
          };
          applyXpbdVelocityPair(
            first,
            second,
            { x: jx, y: jy, z: jz },
            centreA,
            centreB,
          );
        }
      }

      // Dynamic torsional friction on the patch: an angular impulse against
      // the pair's relative spin about the normal, at most what the torsional
      // limit mu r sum(lambda_n) leaves after the static torsional friction,
      // over h, and at most what stops the spin.
      const spin: number =
        hn.x * (first.angularVelocity.x - second.angularVelocity.x) +
        hn.y * (first.angularVelocity.y - second.angularVelocity.y) +
        hn.z * (first.angularVelocity.z - second.angularVelocity.z);
      if (head.twistRadius > 0 && spin !== 0) {
        const weight: number =
          readXpbdConstraintWeight(first, hn) +
          readXpbdConstraintWeight(second, hn);
        const amount: number = Math.min(
          (head.friction * head.twistRadius * pressed -
            Math.abs(head.twistLambda)) /
            h -
            head.twistImpulse,
          Math.abs(spin) / weight,
        );
        if (weight > 0 && amount > 0) {
          head.twistImpulse += amount;
          const s: number = -Math.sign(spin) * amount;
          applyXpbdAngularVelocityPair(first, second, {
            x: hn.x * s,
            y: hn.y * s,
            z: hn.z * s,
          });
        }
      }

      // Each pressed point's normal velocity becomes the restitution of its
      // approach before the step, which also removes the velocity the
      // position correction left (Mueller et al. 2020, eq. 34).
      for (let ci: number = 0; ci < patchLen; ci++) {
        const contact: AutoMovieEngineXpbdWorld.IContact = patch[ci]!;
        if (contact.normalLambda <= 0) continue;
        const armA: IAutoMovieVector3 = readXpbdWorldArm(first, contact.localA);
        const armB: IAutoMovieVector3 = readXpbdWorldArm(
          second,
          contact.localB,
        );
        const bounce: number =
          contact.approach > resting
            ? contact.restitution * contact.approach
            : 0;
        const velA: IAutoMovieVector3 = first.velocityAtPoint({
          x: first.center.x + armA.x,
          y: first.center.y + armA.y,
          z: first.center.z + armA.z,
        });
        const velB: IAutoMovieVector3 = second.velocityAtPoint({
          x: second.center.x + armB.x,
          y: second.center.y + armB.y,
          z: second.center.z + armB.z,
        });
        const cn: IAutoMovieVector3 = contact.normal;
        const away: IAutoMovieVector3 = {
          x: cn.x * -1,
          y: cn.y * -1,
          z: cn.z * -1,
        };
        const normalWeight: number =
          readXpbdConstraintWeight(first, away, armA) +
          readXpbdConstraintWeight(second, away, armB);
        if (normalWeight <= 0) continue;
        // A contact only pushes: over the substep its position and velocity
        // impulses together stay nonnegative (Signorini), so the pass may
        // take back at most what the position pass gave.
        const afterNormal: number =
          (velA.x - velB.x) * cn.x +
          (velA.y - velB.y) * cn.y +
          (velA.z - velB.z) * cn.z;
        const push: number = Math.max(
          (bounce + afterNormal) / normalWeight,
          -(contact.normalLambda / h + contact.velocityImpulse),
        );
        contact.velocityImpulse += push;
        applyXpbdVelocityPair(
          first,
          second,
          { x: away.x * push, y: away.y * push, z: away.z * push },
          armA,
          armB,
        );
      }
    }
  };
}

function vecLen(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return largest === 0 || (largest >= EXTREME_LOW && largest <= EXTREME_HIGH)
    ? Math.sqrt(x * x + y * y + z * z)
    : Math.hypot(x, y, z);
}
