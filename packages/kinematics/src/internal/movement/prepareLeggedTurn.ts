import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieEntity,
  IAutoMovieVector3,
  IAutoMovieMotionMovementLeggedPose as Pose,
} from "@automovie/interface";

// Turn about the authored feet. Each foot changes station only on its
// own transfer. At walking speed the first gait supplies clearance, scaled
// to the model as in prepareStridePose. Cheetah-Software c71c5a13,
// FootSwingTrajectory.cpp:17-36 splits lift and descent at mid-swing.
export function prepareLeggedTurn(
  source: Pick<Pose, "keys" | "table">,
  rest: IAutoMovieEntity.IPosed,
  withers?: number,
) {
  const { keys, table } = source;
  const index: number = keys.findIndex((key) => key.heading);
  if (index < 0) return undefined;
  const gait = table.gaits[table.order[0]!];
  if (!index || !gait || !withers || !(withers > 0) || keys.some((key, i) =>
    (i !== index && key.heading) || key.posture !== "stand" || key.pitch || key.shift ||
    key.planted || key.reaches?.length)) return null;
  const { degrees, steps, about, round } = keys[index]!.heading!;
  const rounds: number = round === undefined
    ? 1
    : Math.ceil(Math.abs(degrees) / round);
  const count: number = rounds * steps.length;
  if (!(Number.isFinite(degrees) && Number.isSafeInteger(count) && count > 0) ||
      steps.length !== table.limbs.length || new Set(steps).size !== steps.length ||
      !about.length || new Set(about).size !== about.length || about.some((
        id,
      ) => !steps.includes(id))) return null;
  const heights = new Map<string, number>();
  for (const limb of table.limbs) {
    const height: number = gait.lift[limb.pair] * withers;
    if (
      !steps.includes(limb.effector) ||
      !(height > 0 &&
      Number.isFinite(height))
    )
      return null;
    heights.set(limb.effector, height);
  }
  const centre = V.scale(
    about.map((id) => rest.effectors[id]!.position).reduce((a, b) =>
      V.add(a, b),
    ),
    1 / about.length,
  );
  const start: number = keys[index - 1]!.time;
  const end: number = keys[index]!.time;
  const duration: number = end - start;
  const jerk = Sampling.prepareMinimumJerk();
  const rotate = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function progress(t: number): number {
    return Math.max(0, Math.min(1, (t - start) / duration));
  }
  function root(t: number): Frame {
    const rotation = rotate(degrees * jerk.profile(progress(t)).s);
    return {
      rotation,
      position: V.subtract(centre, Q.rotateVector(rotation, centre)),
    };
  }
  function foot(id: string): (t: number) => IAutoMovieVector3 {
    const slot: number = steps.indexOf(id);
    const arm = V.subtract(rest.effectors[id]!.position, centre);
    const height: number = heights.get(id)!;
    return (t) => {
      const phase: number = progress(t) * rounds;
      const cycle: number = Math.floor(phase);
      const u: number = Math.max(
        0,
        Math.min(1, (phase - cycle) * steps.length - slot),
      );
      const turn = rotate(degrees * ((cycle + jerk.profile(u).s) / rounds));
      const delta = V.subtract(Q.rotateVector(turn, arm), arm);
      return { ...delta, y: height * jerk.profile(2 * Math.min(u, 1 - u)).s };
    };
  }
  return { root, foot };
}
