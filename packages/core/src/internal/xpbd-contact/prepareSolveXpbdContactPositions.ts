import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { powBinary64 } from "../binary64/binary64Operations";
import { applyXpbdPositionPair } from "../xpbd-dynamics/applyXpbdPositionPair";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
import { readXpbdWorldArm } from "../xpbd-world/readXpbdWorldArm";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { prepareCorrectXpbdContactRow } from "./prepareCorrectXpbdContactRow";
import { preparePairXpbdContactRow } from "./preparePairXpbdContactRow";
import { previousSolveXpbdContactPositions } from "./previousSolveXpbdContactPositions";
import { twistSolveXpbdContactPositions } from "./twistSolveXpbdContactPositions";

const EXTREME_LOW: number = powBinary64(2, -511);
const EXTREME_HIGH: number = powBinary64(2, 511);

/**
 * One position pass over the contacts.
 * @param h The substep, seconds.
 * @param allowed The depth left uncorrected, metres.
 * @param frequency The contact spring's natural frequency, hertz.
 * @returns One pass over the step's contacts, sensors skipped, with the
 * pass's articulated response (`prepareRespondXpbdArticulation`): a jointed
 * body's correction moves its whole tree along its joints' free axes; each
 * body alone when absent.
 */
export function prepareSolveXpbdContactPositions(
  h: number,
  allowed: number,
  frequency: number,
): (
  patches: AutoMovieCoreXpbdWorld.IPatches,
  trees?: AutoMovieCoreXpbdWorld.IArticulationResponder,
) => void {
  const correct: ReturnType<typeof prepareCorrectXpbdContactRow> =
    prepareCorrectXpbdContactRow(2 * Math.PI * frequency, h);
  return (patches, trees) => {
    for (let pi: number = 0; pi < patches.length; pi++) {
      const patch: readonly AutoMovieCoreXpbdWorld.IContact[] = patches[pi]!;
      const count: number = patch.length;
      let pressed: number = 0;
      let sumAx: number = 0;
      let sumAy: number = 0;
      let sumAz: number = 0;
      let sumBx: number = 0;
      let sumBy: number = 0;
      let sumBz: number = 0;
      for (let ci: number = 0; ci < count; ci++) {
        const contact: AutoMovieCoreXpbdWorld.IContact = patch[ci]!;
        const first: AutoMovieCoreXpbdBody = contact.a.body;
        const second: AutoMovieCoreXpbdBody = contact.b.body;
        const armA: IAutoMovieVector3 = readXpbdWorldArm(first, contact.localA);
        const armB: IAutoMovieVector3 = readXpbdWorldArm(
          second,
          contact.localB,
        );
        const n: IAutoMovieVector3 = contact.normal;
        const dx: number =
          second.center.x + armB.x - (first.center.x + armA.x);
        const dy: number =
          second.center.y + armB.y - (first.center.y + armA.y);
        const dz: number =
          second.center.z + armB.z - (first.center.z + armA.z);
        const depth: number = -(dx * n.x + dy * n.y + dz * n.z);
        contact.separation = -depth;
        if (depth > allowed || contact.normalLambda > 0) {
          const away: IAutoMovieVector3 = {
            x: n.x * -1,
            y: n.y * -1,
            z: n.z * -1,
          };
          contact.normalLambda += correct(
            trees,
            first,
            second,
            away,
            depth - allowed,
            armA,
            armB,
            contact.normalLambda,
          );
        }
        pressed += contact.normalLambda;
        sumAx += contact.localA.x;
        sumAy += contact.localA.y;
        sumAz += contact.localA.z;
        sumBx += contact.localB.x;
        sumBy += contact.localB.y;
        sumBz += contact.localB.z;
      }

      // Static friction acts on the patch as a whole, at its centroid with
      // the patch's normal multiplier (patch friction): it undoes the
      // centroid's tangential slip of the substep while the accumulated
      // tangential multiplier stays inside the cone mu * sum(lambda_n).
      if (pressed <= 0) continue;
      const head: AutoMovieCoreXpbdWorld.IContact = patch[0]!;
      const first: AutoMovieCoreXpbdBody = head.a.body;
      const second: AutoMovieCoreXpbdBody = head.b.body;
      const invCount: number = 1 / count;
      const localA: IAutoMovieVector3 = {
        x: sumAx * invCount,
        y: sumAy * invCount,
        z: sumAz * invCount,
      };
      const localB: IAutoMovieVector3 = {
        x: sumBx * invCount,
        y: sumBy * invCount,
        z: sumBz * invCount,
      };
      const armA: IAutoMovieVector3 = readXpbdWorldArm(first, localA);
      const armB: IAutoMovieVector3 = readXpbdWorldArm(second, localB);
      const prevA: IAutoMovieVector3 = previousSolveXpbdContactPositions(
        first,
        localA,
      );
      const prevB: IAutoMovieVector3 = previousSolveXpbdContactPositions(
        second,
        localB,
      );
      const slipX: number =
        first.center.x + armA.x -
          prevA.x -
          (second.center.x + armB.x -
          prevB.x);
      const slipY: number =
        first.center.y + armA.y -
          prevA.y -
          (second.center.y + armB.y -
          prevB.y);
      const slipZ: number =
        first.center.z + armA.z -
          prevA.z -
          (second.center.z + armB.z -
          prevB.z);
      const hn: IAutoMovieVector3 = head.normal;
      const slipNormal: number = slipX * hn.x + slipY * hn.y + slipZ * hn.z;
      const tanX: number = slipX - hn.x * slipNormal;
      const tanY: number = slipY - hn.y * slipNormal;
      const tanZ: number = slipZ - hn.z * slipNormal;
      const length: number = vecLen(tanX, tanY, tanZ);
      if (length > 0) {
        const backX: number = -tanX / length;
        const backY: number = -tanY / length;
        const backZ: number = -tanZ / length;
        const back: IAutoMovieVector3 = { x: backX, y: backY, z: backZ };
        const bound: number = head.friction * pressed;
        const rigidOnly: boolean =
          trees === undefined || (!trees.has(first) && !trees.has(second));
        if (rigidOnly) {
          const weight: number =
            readXpbdConstraintWeight(first, back, armA) +
            readXpbdConstraintWeight(second, back, armB);
          if (weight > 0) {
            const stepLen: number = length / weight;
            const wx: number = head.tangentLambda.x + backX * stepLen;
            const wy: number = head.tangentLambda.y + backY * stepLen;
            const wz: number = head.tangentLambda.z + backZ * stepLen;
            const size: number = vecLen(wx, wy, wz);
            let nextX: number = wx;
            let nextY: number = wy;
            let nextZ: number = wz;
            if (size > bound) {
              const s: number = bound / size;
              nextX = wx * s;
              nextY = wy * s;
              nextZ = wz * s;
            }
            const stepX: number = nextX - head.tangentLambda.x;
            const stepY: number = nextY - head.tangentLambda.y;
            const stepZ: number = nextZ - head.tangentLambda.z;
            const amount: number =
              stepX * backX + stepY * backY + stepZ * backZ;
            head.tangentLambda = { x: nextX, y: nextY, z: nextZ };
            const px: number = backX * amount;
            const py: number = backY * amount;
            const pz: number = backZ * amount;
            if (first.dynamic)
              applyXpbdPositionPair(
                first,
                null,
                { x: px, y: py, z: pz },
                armA,
                armA,
              );
            if (second.dynamic)
              applyXpbdPositionPair(
                second,
                null,
                { x: px * -1, y: py * -1, z: pz * -1 },
                armB,
                armB,
              );
            const restX: number = stepX + backX * -amount;
            const restY: number = stepY + backY * -amount;
            const restZ: number = stepZ + backZ * -amount;
            if (vecLen(restX, restY, restZ) > 0)
              applyXpbdPositionPair(
                first,
                second,
                { x: restX, y: restY, z: restZ },
                armA,
                armB,
              );
          }
        } else {
          const read: () => IAutoMovieXpbdContactRow =
            preparePairXpbdContactRow(trees, first, second, back, armA, armB);
          for (;;) {
            const along: IAutoMovieXpbdContactRow = read();
            if (along.weight <= 0) break;
            const stepLen: number = length / along.weight;
            const wx: number = head.tangentLambda.x + backX * stepLen;
            const wy: number = head.tangentLambda.y + backY * stepLen;
            const wz: number = head.tangentLambda.z + backZ * stepLen;
            const size: number = vecLen(wx, wy, wz);
            let nextX: number = wx;
            let nextY: number = wy;
            let nextZ: number = wz;
            if (size > bound) {
              const s: number = bound / size;
              nextX = wx * s;
              nextY = wy * s;
              nextZ = wz * s;
            }
            const stepX: number = nextX - head.tangentLambda.x;
            const stepY: number = nextY - head.tangentLambda.y;
            const stepZ: number = nextZ - head.tangentLambda.z;
            // The step along the slip moves the pair as the slip's own row; a
            // part of it off the slip (the cone's projection keeps it along
            // `back` here) moves them rigidly, as before.
            const amount: number =
              stepX * backX + stepY * backY + stepZ * backZ;
            if (along.limit(amount)) continue;
            head.tangentLambda = { x: nextX, y: nextY, z: nextZ };
            along.apply(amount);
            const restX: number = stepX + backX * -amount;
            const restY: number = stepY + backY * -amount;
            const restZ: number = stepZ + backZ * -amount;
            if (vecLen(restX, restY, restZ) > 0)
              applyXpbdPositionPair(
                first,
                second,
                { x: restX, y: restY, z: restZ },
                armA,
                armB,
              );
            break;
          }
        }
      }

      // Static torsional friction on the patch: it undoes the pair's relative
      // turn about the normal this substep while the accumulated torsional
      // multiplier stays inside the patch's Coulomb limit mu r sum(lambda_n),
      // a zero-compliance XPBD row as the patch friction is.
      if (head.twistRadius > 0)
        twistSolveXpbdContactPositions(
          trees,
          head,
          armA,
          armB,
          head.friction * head.twistRadius * pressed,
        );
    }
  };
}

function vecLen(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return largest === 0 || (largest >= EXTREME_LOW && largest <= EXTREME_HIGH)
    ? Math.sqrt(x * x + y * y + z * z)
    : Math.hypot(x, y, z);
}
