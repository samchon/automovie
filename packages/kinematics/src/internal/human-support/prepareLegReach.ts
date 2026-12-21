import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";

// Hold a seated pelvis and fit the front of the shank against a body site.
export function prepareLegReach(
  input: ISupportInput,
  { props }: Extract<IHumanAction.Part, { type: "reachLeg" }>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { rig, row, times, root, bones, end } = input;
  const { side, stages } = props;
  const fail = (kind: string, reason: string) => motionFailure("motion.reachLeg", kind, side,
    "a stationary seat and measured shin goals", reason);
  if (row.entryBase !== "seated" || props.knee || props.fold !== undefined || props.shift || !stages.length)
    return fail("service", "The requested leg trajectory needs a different support or bend law.");
  const lower = `${side}LowerLeg` as const, upper = `${side}UpperLeg` as const;
  const foot = `${side}Foot` as const;
  const shank = bones[Index[lower]], ankle = bones[Index[foot]];
  const radius = rig.measures?.get("shankRadius");
  if (!shank || !ankle || !(radius && radius > 0)) return fail("reference", "Missing shank dimensions.");
  const distal = Rigid.prepareLocalPoint(Rigid.bone(shank))(ankle.worldPosition);
  const model = prepareStanceJoints(input, new Set([upper, lower]));
  // The first two stance coordinates are pelvis pitch and roll. Both
  // are prescribed by the seat and must stay out of the Jacobian.
  const entry = model.angles(0, 0, {}, false).slice(2);
  const unpack = (x: readonly number[]) => model.unpack([0, 0, ...x]);
  const project = (x: readonly number[]): number[] => model.project([0, 0, ...x]).slice(2);
  const start = props.start === undefined ? row.entry : times.get(props.start);
  if (start === undefined || !(row.entry <= start && start < end)) return fail("timing", "Invalid leg launch.");
  const knots = [{ time: start, x: entry }];
  // The same projected clinical descent as prepareStanceFit, with the
  // root and the bearing leg fixed. Ceres 70d6efc7c7 solver.h:264.
  const solve = K.prepareDescendDigitTasks(entry.length, project, Rom.ROM_TOLERANCE);
  for (const stage of stages) {
    if (stage.type !== "goal" || stage.touch || stage.fixedWrist || stage.goal.effector.type !== "shin" ||
        stage.goal.effector.side !== side || stage.goal.target.type !== "site" ||
        (stage.goal.target.entity ?? row.performer) !== row.performer || stage.goal.freedom ||
        stage.goal.setback || stage.goal.retreat || stage.goal.approach || stage.goal.tolerance ||
        stage.goal.margin || stage.goal.delay)
      return fail("service", "The leg goal needs a stationary shin contact.");
    const site = rig.sites.get(stage.goal.target.site);
    if (!site)
      return fail("reference", "Missing shin target site.");
    for (let bone: typeof site.bone | null = site.bone; bone; bone = rig.parents.get(bone) ?? null)
      if (bone === upper) return fail("reference", "The shin needs an independent body site.");
    const a = times.get(stage.start), b = stage.end === undefined ? a : times.get(stage.end);
    const prior = knots.at(-1)!;
    if (a === undefined || b === undefined || !(prior.time < a && a <= b && b <= end))
      return fail("timing", "Invalid leg contact window.");
    const fraction = stage.goal.effector.at;
    if (fraction === undefined) return fail("service", "The contact needs a declared point along the shin.");
    if (!(fraction >= 0 && fraction <= 1)) return fail("range", "The site lies outside the shin.");
    const frame = input.station(stage.goal.target)?.frame;
    if (!frame) return fail("reference", "Missing target frame.");
    const target = Rigid.prepareRelative(root)(stage.goal.offset ? Rigid.prepareCompose(frame)(stage.goal.offset) : frame);
    const normal = Q.rotateVector(target.rotation, { x: 0, y: stage.goal.align === "frame" ? 1 : -1, z: 0 });
    const point = V.add(V.scale(distal, fraction), { x: 0, y: 0, z: radius });
    function read(x: readonly number[]) {
      const link = model.resolve(unpack(x))[Index[lower]]!;
      const delta = V.subtract(Rigid.preparePoint(Rigid.bone(link))(point), target.position);
      const turn = V.subtract(Q.rotateVector(link.worldRotation, { x: 0, y: 0, z: 1 }), normal);
      return { primary: [delta.x, delta.y, delta.z],
        secondary: [turn.x, turn.y, turn.z, ...x.map((v, i) => (v - entry[i]!) * Q.DEG2RAD)] };
    }
    const result = solve({ start: prior.x, read, secondaryAfterPrimary: true, maxIterations: 50,
      tolerance: () => Film.FILM_REFINEMENT, skipFinalJacobian: true });
    const x = [...result.values];
    const miss = Math.hypot(...read(x).primary);
    if (!(miss <= Film.FILM_REFINEMENT) || !model.valid(unpack(x)))
      return fail("reach", "The joint-limited shin misses the goal by " + miss + " m.");
    knots.push({ time: a, x });
    if (b > a) knots.push({ time: b, x });
  }
  if (props.back !== undefined) {
    const back = times.get(props.back);
    if (back === undefined || !(knots.at(-1)!.time < back && back <= end)) return fail("timing", "Invalid plant return.");
    knots.push({ time: back, x: entry });
  }
  const zero = { x: 0, y: 0, z: 0 };
  const rest = Sampling.prepareMinimumJerk();
  return { success: true, value: {
    contacts: [], footfalls: [], knots: knots.map((k) => k.time),
    at(second) {
      const i = knots.findIndex((k) => k.time >= second);
      const b = knots.at(i)!, a = knots[i - 1];
      let x = b.x;
      if (a && a.x !== b.x && second < b.time) {
        const share = rest.share((second - a.time) / (b.time - a.time));
        x = a.x.map((v, j) => v + share * (b.x[j]! - v));
      }
      return { root, velocity: zero, angularVelocity: zero, joints: [...model.fixed, ...unpack(x)], limbs: {} };
    },
  } };
}
