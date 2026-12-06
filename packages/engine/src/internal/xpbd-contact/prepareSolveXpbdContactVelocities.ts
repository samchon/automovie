import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readXpbdWorldArm } from "../xpbd-world/readXpbdWorldArm";
import { add as addVector3 } from "../vectors/vector3/add";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { mean as meanVector3 } from "../vectors/vector3/mean";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
import { applyXpbdAngularVelocityPair } from "../xpbd-dynamics/applyXpbdAngularVelocityPair";
import { applyXpbdVelocityPair } from "../xpbd-dynamics/applyXpbdVelocityPair";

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
    for (const patch of patches) {
      const pressedPoints: AutoMovieEngineXpbdWorld.IContact[] = patch.filter(
        (contact: AutoMovieEngineXpbdWorld.IContact): boolean =>
          contact.normalLambda > 0,
      );
      if (pressedPoints.length === 0) continue;
      const head: AutoMovieEngineXpbdWorld.IContact = patch[0]!;
      const first: AutoMovieEngineXpbdBody = head.a.body;
      const second: AutoMovieEngineXpbdBody = head.b.body;
      const pressed: number = pressedPoints.reduce(
        (sum: number, contact: AutoMovieEngineXpbdWorld.IContact): number =>
          sum + contact.normalLambda,
        0,
      );

      // Dynamic friction on the patch: an impulse against the centroid's
      // slip, at most what the cone mu * sum(lambda_n) leaves after the
      // positional friction, over h, and at most what stops the slip.
      const localA: IAutoMovieVector3 = meanVector3(
        pressedPoints.map(
          (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
            contact.localA,
        ),
      );
      const localB: IAutoMovieVector3 = meanVector3(
        pressedPoints.map(
          (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
            contact.localB,
        ),
      );
      const centreA: IAutoMovieVector3 = readXpbdWorldArm(
        first,
        localA,
      );
      const centreB: IAutoMovieVector3 = readXpbdWorldArm(
        second,
        localB,
      );
      const v: IAutoMovieVector3 = subtractVector3(
        first.velocityAtPoint(addVector3(first.center, centreA)),
        second.velocityAtPoint(
          addVector3(second.center, centreB),
        ),
      );
      const vt: IAutoMovieVector3 = subtractVector3(
        v,
        scaleVector3(
          head.normal,
          dotVector3(v, head.normal),
        ),
      );
      const speed: number = lengthVector3(vt);
      if (speed > 0) {
        const direction: IAutoMovieVector3 = {
          x: -vt.x / speed,
          y: -vt.y / speed,
          z: -vt.z / speed,
        };
        const weight: number =
          readXpbdConstraintWeight(first, direction, centreA) +
          readXpbdConstraintWeight(second, direction, centreB);
        const amount: number = Math.min(
          (head.friction * pressed -
            lengthVector3(head.tangentLambda)) /
            h -
            head.tangentImpulse,
          speed / weight,
        );
        if (weight > 0 && amount > 0) {
          head.tangentImpulse += amount;
          head.frictionImpulse = addVector3(
            head.frictionImpulse,
            scaleVector3(direction, amount),
          );
          applyXpbdVelocityPair(
            first,
            second,
            scaleVector3(direction, amount),
            centreA,
            centreB,
          );
        }
      }

      // Dynamic torsional friction on the patch: an angular impulse against
      // the pair's relative spin about the normal, at most what the torsional
      // limit mu r sum(lambda_n) leaves after the static torsional friction,
      // over h, and at most what stops the spin.
      const spin: number = dotVector3(
        head.normal,
        subtractVector3(
          first.angularVelocity,
          second.angularVelocity,
        ),
      );
      if (head.twistRadius > 0 && spin !== 0) {
        const weight: number =
          readXpbdConstraintWeight(first, head.normal) +
          readXpbdConstraintWeight(second, head.normal);
        const amount: number = Math.min(
          (head.friction * head.twistRadius * pressed -
            Math.abs(head.twistLambda)) /
            h -
            head.twistImpulse,
          Math.abs(spin) / weight,
        );
        if (weight > 0 && amount > 0) {
          head.twistImpulse += amount;
          applyXpbdAngularVelocityPair(
            first,
            second,
            scaleVector3(head.normal, -Math.sign(spin) * amount),
          );
        }
      }

      // Each pressed point's normal velocity becomes the restitution of its
      // approach before the step, which also removes the velocity the
      // position correction left (Mueller et al. 2020, eq. 34).
      for (const contact of pressedPoints) {
        const armA: IAutoMovieVector3 = readXpbdWorldArm(
          first,
          contact.localA,
        );
        const armB: IAutoMovieVector3 = readXpbdWorldArm(
          second,
          contact.localB,
        );
        const bounce: number =
          contact.approach > resting
            ? contact.restitution * contact.approach
            : 0;
        const after: IAutoMovieVector3 = subtractVector3(
          first.velocityAtPoint(addVector3(first.center, armA)),
          second.velocityAtPoint(
            addVector3(second.center, armB),
          ),
        );
        const away: IAutoMovieVector3 = scaleVector3(
          contact.normal,
          -1,
        );
        const normalWeight: number =
          readXpbdConstraintWeight(first, away, armA) +
          readXpbdConstraintWeight(second, away, armB);
        if (normalWeight <= 0) continue;
        // A contact only pushes: over the substep its position and velocity
        // impulses together stay nonnegative (Signorini), so the pass may
        // take back at most what the position pass gave.
        const push: number = Math.max(
          (bounce + dotVector3(after, contact.normal)) /
            normalWeight,
          -(contact.normalLambda / h + contact.velocityImpulse),
        );
        contact.velocityImpulse += push;
        applyXpbdVelocityPair(
          first,
          second,
          scaleVector3(away, push),
          armA,
          armB,
        );
      }
    }
  };
}
