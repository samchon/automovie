import {
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAdvance } from "./prepareAdvance";
import { between } from "./prepareLeggedArticulationClosure-operations/between";

/**
 * Prepare a closed-form two-bone reach solver (ozz-animation `IKTwoBoneJob`,
 * `744eb9d99f`) once for a fixed pair of links while allowing the distal tip
 * offset `point` in the second link's frame to vary per key.
 */
export function prepareLeggedTwoBoneDynamic(
  firstLink: IAutoMovieMotionChain.ILink,
  secondLink: IAutoMovieMotionChain.ILink,
  projectFirst?: (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion,
  projectSecond?: (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion,
  advanceFirst?: ReturnType<typeof prepareAdvance>,
  advanceSecond?: ReturnType<typeof prepareAdvance>,
): (props: {
  readonly base: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion];
  readonly parent: IAutoMovieRigidTransform;
  readonly target: IAutoMovieVector3;
  readonly point: IAutoMovieVector3;
  readonly pole: IAutoMovieVector3;
}) => IAutoMovieMotionChain.IReachResult {
  const NONE: number = 1e-12;
  const firstRestRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    firstLink.rest.rotation,
  );
  const secondRestRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    secondLink.rest.rotation,
  );
  const firstInvRest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    firstRestRot,
  );
  const secondInvRest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    secondRestRot,
  );
  const firstAxes: IAutoMovieJointAxes =
    firstLink.axes ?? AutoMovieEngineDefaultJointAxes;
  const secondAxes: IAutoMovieJointAxes =
    secondLink.axes ?? AutoMovieEngineDefaultJointAxes;
  const proj0: (q: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    projectFirst ??
    AutoMovieEngineMotionChain.prepareProjectRotation(firstLink.limit, firstAxes);
  const proj1: (q: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    projectSecond ??
    AutoMovieEngineMotionChain.prepareProjectRotation(secondLink.limit, secondAxes);
  const child0: ReturnType<typeof prepareAdvance> =
    advanceFirst ?? prepareAdvance(firstLink.rest);
  const child1: ReturnType<typeof prepareAdvance> =
    advanceSecond ?? prepareAdvance(secondLink.rest);
  const seg0Pos: IAutoMovieVector3 = secondLink.rest.position;
  const a: number = AutoMovieEngineVector3.length(seg0Pos);
  const secondLimit = secondLink.limit;
  const hinge: IAutoMovieVector3 | null =
    secondLimit.type === "clinical" &&
    secondLimit.constraint.flexion !== null &&
    secondLimit.constraint.abduction === null &&
    secondLimit.constraint.twist === null
      ? AutoMovieEngineQuaternion.rotateVector(secondRestRot, secondAxes.flexion)
      : null;

  function spun0(
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
    world: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    const placed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parent.rotation,
      firstRestRot,
    );
    return proj0(
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            firstInvRest,
            AutoMovieEngineQuaternion.inverse(parent.rotation),
          ),
          AutoMovieEngineQuaternion.multiply(
            world,
            AutoMovieEngineQuaternion.multiply(placed, rotation),
          ),
        ),
      ),
    );
  }

  function spun1(
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
    world: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    const placed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parent.rotation,
      secondRestRot,
    );
    return proj1(
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            secondInvRest,
            AutoMovieEngineQuaternion.inverse(parent.rotation),
          ),
          AutoMovieEngineQuaternion.multiply(
            world,
            AutoMovieEngineQuaternion.multiply(placed, rotation),
          ),
        ),
      ),
    );
  }

  return ({ base, parent, target, point, pole }): IAutoMovieMotionChain.IReachResult => {
    const b: number = AutoMovieEngineVector3.length(point);
    if (a <= NONE || b <= NONE)
      throw new RangeError(
        `A two-bone reach needs both links to have length, not ${a} and ${b} metres`,
      );
    const near: number = Math.abs(a - b);
    const far: number = a + b;
    const span: IAutoMovieMotionChain.ISpan = { near, far };
    const rotations: [IAutoMovieQuaternion, IAutoMovieQuaternion] = [
      proj0(AutoMovieEngineQuaternion.normalize(base[0])),
      proj1(AutoMovieEngineQuaternion.normalize(base[1])),
    ];
    const miss = (turns: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion]): number => {
      const f0: IAutoMovieRigidTransform = child0(parent, turns[0]);
      const f1: IAutoMovieRigidTransform = child1(f0, turns[1]);
      const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        f1.position,
        AutoMovieEngineQuaternion.rotateVector(f1.rotation, point),
      );
      return AutoMovieEngineVector3.distance(tip, target);
    };
    const rootFrame: IAutoMovieRigidTransform = child0(parent, rotations[0]);
    const root: IAutoMovieVector3 = rootFrame.position;
    const tx: number = target.x - root.x;
    const ty: number = target.y - root.y;
    const tz: number = target.z - root.z;
    const d: number = Math.hypot(tx, ty, tz);
    if (d > far + NONE || d < near - NONE || d <= NONE)
      return { rotations: [...rotations], residual: miss(rotations), span };
    const invD: number = 1 / d;
    const ux: number = tx * invD;
    const uy: number = ty * invD;
    const uz: number = tz * invD;
    const firstOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rootFrame.rotation,
      seg0Pos,
    );
    const sx: number = pole.x - root.x;
    const sy: number = pole.y - root.y;
    const sz: number = pole.z - root.z;
    const sideDotU: number = sx * ux + sy * uy + sz * uz;
    const ax: number = sx - ux * sideDotU;
    const ay: number = sy - uy * sideDotU;
    const az: number = sz - uz * sideDotU;
    const acrossLength: number = Math.hypot(ax, ay, az);
    const sideLength: number = Math.hypot(sx, sy, sz);
    if (acrossLength <= 1e-9 * Math.max(1, sideLength))
      throw new RangeError(
        "A two-bone reach's pole lies on the line from its root joint to its target",
      );
    const invAcross: number = 1 / acrossLength;
    const vx: number = ax * invAcross;
    const vy: number = ay * invAcross;
    const vz: number = az * invAcross;
    const differenceSquared: number = (a - b) * far;
    const cosine: number =
      d >= far - NONE
        ? 1
        : d <= near + NONE
          ? Math.sign(a - b)
          : Math.max(-1, Math.min(1, (differenceSquared / d + d) / (2 * a)));
    const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const aCos: number = a * cosine;
    const aSin: number = a * sine;
    const kneeOffset: IAutoMovieVector3 = {
      x: ux * aCos + vx * aSin,
      y: uy * aCos + vy * aSin,
      z: uz * aCos + vz * aSin,
    };
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const firstTurn: IAutoMovieQuaternion = between(firstOffset, kneeOffset);
    const firstRotation: IAutoMovieQuaternion = spun0(
      parent,
      rotations[0],
      firstTurn,
    );
    const firstPlaced: IAutoMovieRigidTransform = child0(parent, firstRotation);
    const trials: number = hinge === null ? 1 : 2;
    let best: IAutoMovieMotionChain.IReachResult | null = null;
    for (let signIndex: number = 0; signIndex < trials; ++signIndex) {
      const trial: [IAutoMovieQuaternion, IAutoMovieQuaternion] = [
        firstRotation,
        rotations[1],
      ];
      let placedRoot: IAutoMovieRigidTransform = firstPlaced;
      if (hinge !== null) {
        const sign: number = signIndex === 0 ? 1 : -1;
        const wx: number = nx * sign;
        const wy: number = ny * sign;
        const wz: number = nz * sign;
        const segOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          placedRoot.rotation,
          seg0Pos,
        );
        const segLen: number = Math.hypot(
          segOffset.x,
          segOffset.y,
          segOffset.z,
        );
        const along: IAutoMovieVector3 =
          segLen > 0
            ? {
                x: segOffset.x / segLen,
                y: segOffset.y / segLen,
                z: segOffset.z / segLen,
              }
            : { x: 0, y: 0, z: 0 };
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          placedRoot.rotation,
          hinge,
        );
        const axisDotAlong: number =
          axis.x * along.x + axis.y * along.y + axis.z * along.z;
        const fx: number = axis.x - along.x * axisDotAlong;
        const fy: number = axis.y - along.y * axisDotAlong;
        const fz: number = axis.z - along.z * axisDotAlong;
        if (Math.hypot(fx, fy, fz) > NONE) {
          const cx: number = fy * wz - fz * wy;
          const cy: number = fz * wx - fx * wz;
          const cz: number = fx * wy - fy * wx;
          const halfRad: number =
            0.5 *
            Math.atan2(
              cx * along.x + cy * along.y + cz * along.z,
              fx * wx + fy * wy + fz * wz,
            );
          const s: number = Math.sin(halfRad);
          const roll: IAutoMovieQuaternion = {
            x: along.x * s,
            y: along.y * s,
            z: along.z * s,
            w: Math.cos(halfRad),
          };
          trial[0] = spun0(parent, trial[0], roll);
          placedRoot = child0(parent, trial[0]);
        }
      }
      const middle: IAutoMovieRigidTransform = child1(placedRoot, trial[1]);
      const toX: number = target.x - middle.position.x;
      const toY: number = target.y - middle.position.y;
      const toZ: number = target.z - middle.position.z;
      if (Math.hypot(toX, toY, toZ) > NONE)
        trial[1] = spun1(
          placedRoot,
          trial[1],
          between(
            AutoMovieEngineQuaternion.rotateVector(middle.rotation, point),
            { x: toX, y: toY, z: toZ },
          ),
        );
      const result: IAutoMovieMotionChain.IReachResult = {
        rotations: trial,
        residual: miss(trial),
        span,
      };
      if (best === null || result.residual < best.residual) best = result;
    }
    return best!;
  };
}
