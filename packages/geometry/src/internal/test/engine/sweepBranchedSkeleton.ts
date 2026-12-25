import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSweepBinding,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Each bone's parent and rest origin, metres, in the branched test body's
 * frame.
 */
const BONES: Array<
  [string, string | null, IAutoMovieVector3]
> = [
  ["chassis", null, { x: 0, y: 0, z: 0 }],
  ["mast", "chassis", { x: 0, y: 0.3, z: 0.012 }],
  ["jib", "mast", { x: 0, y: 0.66, z: 0 }],
  ["sideLeftInner", "mast", { x: 0.2, y: 0.456, z: 0 }],
  ["sideLeftOuter", "sideLeftInner", { x: 0.5, y: 0.456, z: 0 }],
  ["sideRightInner", "mast", { x: -0.2, y: 0.456, z: 0 }],
  ["sideRightOuter", "sideRightInner", { x: -0.5, y: 0.456, z: 0 }],
  ["forkLeftInner", "chassis", { x: 0.095, y: -0.16, z: 0 }],
  ["forkLeftOuter", "forkLeftInner", { x: 0.1, y: -0.55, z: 0 }],
  ["forkRightInner", "chassis", { x: -0.095, y: -0.16, z: 0 }],
  ["forkRightOuter", "forkRightInner", { x: -0.1, y: -0.55, z: 0 }],
];

/**
 * A skeleton for `sweepBranchedBody` and the bindings that make the body ride
 * it: the trunk on the chassis and mast with a joint station where they meet,
 * each side and fork tube on an inner and an outer bone, both with a joint station at the tube's middle, the top tube on
 * the jib, the fork curve on the chassis and each side tube's end ring on its
 * outer bone.
 *
 * Bones rest unrotated at the given origins. `pose` turns bones by local
 * rotations about their own origins and carries the turn down the chain, the
 * forward kinematics `resolvePose` performs, so a child's origin moves with its
 * parent.
 *
 * @returns The rest bones, a posing function and the bindings.
 */
export function sweepBranchedSkeleton(): {
  rest: IAutoMovieResolvedBone[];
  pose: (
    turns: Partial<Record<string, IAutoMovieQuaternion>>,
  ) => IAutoMovieResolvedBone[];
  bindings: {
    sweeps: Record<string, IAutoMovieSweepBinding>;
    curves: Record<string, string>;
    rings: Record<string, string>;
  };
} {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  function pose(
    turns: Partial<Record<string, IAutoMovieQuaternion>>,
  ): IAutoMovieResolvedBone[] {
    const world: Map<string, IAutoMovieResolvedBone> = new Map();
    for (const [bone, parent, origin] of BONES) {
      const local: IAutoMovieQuaternion = turns[bone] ?? identity;
      const up: IAutoMovieResolvedBone | undefined =
        parent === null ? undefined : world.get(parent);
      const restParent: IAutoMovieVector3 | undefined = BONES.find(
        (b) => b[0] === parent,
      )?.[2];
      const offset: IAutoMovieVector3 =
        up === undefined || restParent === undefined
          ? origin
          : rotate(up.worldRotation, {
              x: origin.x - restParent.x,
              y: origin.y - restParent.y,
              z: origin.z - restParent.z,
            });
      world.set(bone, {
        bone,
        localRotation: local,
        worldPosition:
          up === undefined
            ? origin
            : {
                x: up.worldPosition.x + offset.x,
                y: up.worldPosition.y + offset.y,
                z: up.worldPosition.z + offset.z,
              },
        worldRotation:
          up === undefined ? local : multiply(up.worldRotation, local),
      });
    }
    return BONES.map(([bone]): IAutoMovieResolvedBone => world.get(bone)!);
  }
  function tube(
    upper: string,
    lower: string,
  ): IAutoMovieSweepBinding {
    return {
      points: [upper, lower],
      stations: [equal(upper), equal(upper, lower), equal(lower)],
    };
  }
  return {
    rest: pose({}),
    pose,
    bindings: {
      sweeps: {
        trunk: {
          points: ["chassis", "mast", "mast"],
          stations: [equal("chassis"), equal("chassis", "mast"), equal("mast"), equal("mast"), equal("mast")],
        },
        sideLeft: tube("sideLeftInner", "sideLeftOuter"),
        sideRight: tube("sideRightInner", "sideRightOuter"),
        forkLeft: tube("forkLeftInner", "forkLeftOuter"),
        forkRight: tube("forkRightInner", "forkRightOuter"),
        top: { points: ["jib", "jib"], stations: [equal("jib"), equal("jib")] },
      },
      curves: { fork: "chassis" },
      rings: {
        "sideLeft.end": "sideLeftOuter",
        "sideRight.end": "sideRightOuter",
      },
    },
  };
}

/** The joints of a station with equal shares. */
function equal(...joints: readonly string[]): IAutoMovieSweepBinding.IShare[] {
  return joints.map((joint): IAutoMovieSweepBinding.IShare => ({ joint, weight: 1 }));
}

function multiply(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function rotate(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}
