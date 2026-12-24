import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieSolverTermination,
  IAutoMovieMotionHumanBearing as Bearing,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieSolverWitness,
} from "@automovie/interface";

import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { prepareBearingClearance } from "./prepareBearingClearance";

interface IBody {
  rig: IRig;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
  root: Frame;
}

const up = { x: 0, y: 1, z: 0 };
const pitchAxis = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const rollAxis = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
const yawAxis = Q.prepareAxisAngle(up);
const tolerance = Film.FILM_REFINEMENT;
const lever = tolerance /
  (2 *
  Math.sin(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD / 2));

/** Preserve both feet, the authored leg pose and the exact torso anchor throughout correction. */
export function alignBearing(
  bearer: IBody, borne: IBody, key: Bearing.ICoupleKey,
): IAutoMovieResult<{ bearer: IBody; borne: IBody }, IAutoMovieCompilerFinding, null> {
  const fail = (
    error: string | number,
    why: string,
    termination?: AutoMovieSolverTermination,
    witness?: IAutoMovieSolverWitness,
  ) => motionFailure(
    "motion.bearPerson",
    "contact",
    error,
    "opposing material contacts without body overlap",
    why,
    [],
    termination || witness ? { termination, witness } : undefined,
  );
  const first = bearer.rig.geometry ??
    bearer.rig.segments ??
    bearer.rig.profile;
  const second = borne.rig.geometry ?? borne.rig.segments ?? borne.rig.profile;
  if (!first || !second) return { success: true, value: { bearer, borne } };
  const clear = prepareBearingClearance(first, second)();
  const pins: { owner: number; palm: string; region: string }[] = [];
  function model(body: IBody, owner: number) {
    const selected = new Set<Bone>(["spine", "chest", "neck", "head"]);
    const joints = new Map(body.pose.joints.map((j) => [j.bone, j]));
    for (const [i, side] of (["left", "right"] as const).entries()) {
      const grip = key.holds[i]?.grips;
      const region = owner
        ? key.clings[i]
        : grip?.type === "borne"
          ? grip.region
          : undefined;
      if (!region) continue;
      pins.push({
        owner,
        palm: side === "left" ? "palmLeft" : "palmRight",
        region,
      });
      selected.add(`${side}Shoulder`).add(`${side}UpperArm`).add(`${side}LowerArm`).add(
        `${side}Hand`,
      );
      const open = handPreset(digitChains(side), "flat");
      for (const bone of Object.keys(open) as Bone[]) {
        if (!body.rig.parents.has(bone)) continue;
        const thumb = bone === side + "ThumbMetacarpal" &&
          body.rig.skeleton?.bones.find((
          b,
        ) => b.bone === bone);
        if (thumb) selected.add(bone);
        const limit = thumb &&
          Rom.readJointRomConstraint(bone, thumb.constraint)?.flexion?.min;
        joints.set(bone, { bone, flexion: limit || 0, abduction: 0, twist: 0 });
      }
    }
    return prepareStanceJoints(
      { rig: body.rig, joints: [...joints.values()] },
      selected,
    );
  }
  const models = [model(bearer, 0), model(borne, 1)];
  const split = models[0]!.middle.length - 2;
  const tilt = split + models[1]!.middle.length - 2;
  const initial = [
    ...models.flatMap((m) => m.angles(0, 0, {}, false).slice(2)),
    0,
    0,
    0,
  ];
  function values(x: readonly number[], index: number) {
    return [0, 0, ...x.slice(index ? split : 0, index ? tilt : split)];
  }
  const project = (x: readonly number[]) => [
    ...models.flatMap((m, i) => m.project(values(x, i)).slice(2)),
    clampTilt(x[tilt]!, 180),
    clampTilt(x[tilt + 1]!, 180),
    clampTilt(x[tilt + 2]!, 180),
  ];
  function evaluate(x: readonly number[]) {
    const pair = [bearer, borne].map((body, i) => {
      const m = models[i]!;
      const joints = m.unpack(values(x, i));
      return { ...body, bones: m.resolve(joints), joints };
    });
    const a = pair[0]!, b = pair[1]!;
    const settle = Q.multiply(
      yawAxis(x[tilt + 2]!),
      Q.multiply(pitchAxis(x[tilt]!), rollAxis(x[tilt + 1]!)),
    );
    const rotation = Q.multiply(settle, b.root.rotation);
    const anchor = Rigid.preparePoint(a.root)(
      rigSite(a.rig, a.bones, key.on!)!.position,
    );
    const offset = rigSite(b.rig, b.bones, key.rests!)!.position;
    b.root =
      { rotation, position: V.subtract(anchor, Q.rotateVector(rotation, offset)) };
    const primary: number[] = [];
    for (const pin of pins) {
      const owner = pair[pin.owner]!, other = pair[1 - pin.owner]!;
      const p = Rigid.prepareCompose(owner.root)(
        rigSite(owner.rig, owner.bones, pin.palm)!,
      );
      const q = Rigid.prepareCompose(other.root)(
        rigSite(other.rig, other.bones, pin.region)!,
      );
      const delta = V.subtract(p.position, q.position);
      const angle = V.scale(
        V.add(Q.rotateVector(p.rotation, up), Q.rotateVector(q.rotation, up)),
        lever,
      );
      primary.push(delta.x, delta.y, delta.z, angle.x, angle.y, angle.z);
    }
    const inequalities: number[] = [];
    for (const residual of clear.active) inequalities.push(residual(pair));
    const secondary = x.map(
      (value, i) => (value - initial[i]!) * Q.DEG2RAD * lever,
    );
    return {
      pair,
      primary: primary.length ? primary : [0],
      inequalities,
      secondary,
    };
  }
  const descend = K.prepareDescendDigitTasks(
    initial.length,
    project,
    Rom.ROM_TOLERANCE,
  );
  let x = initial;
  let lastDescent: ReturnType<typeof descend> | undefined;
  for (;;) {
    const { pair, primary } = evaluate(x);
    const collision = clear.inspect(pair);
    if (!collision)
      return fail("geometry", "A collision carrier could not be placed.", "missingEvidence");
    if (!collision.added) {
      if (collision.depth > Film.FILM_SELF)
        return fail(collision.depth, "The held bodies overlap at " + collision.where + ".",
          mapTermination(lastDescent?.termination), {
            task: "bearingClearance:" + collision.where,
            measured: collision.depth,
            bound: Film.FILM_SELF,
            unit: "m",
            signedSlack: Film.FILM_SELF - collision.depth,
            iterations: lastDescent?.metrics.iterations,
            gainRatio: lastDescent?.metrics.finalGainRatio ?? null,
          });
      const residual = Math.hypot(...primary);
      if (
        residual > tolerance ||
        !models.every((m, i) => m.valid(pair[i]!.joints))
      )
        return fail(residual, "The grip cannot clear the body within the available joint ranges.",
          mapTermination(lastDescent?.termination), {
            task: "bearingPinFit",
            measured: residual,
            bound: tolerance,
            unit: "m",
            signedSlack: tolerance - residual,
            iterations: lastDescent?.metrics.iterations,
            gainRatio: lastDescent?.metrics.finalGainRatio ?? null,
          });
      for (const [i, body] of pair.entries())
        body.pose =
          { ...body.pose, joints: [...models[i]!.fixed, ...body.joints] };
      return { success: true, value: { bearer: pair[0]!, borne: pair[1]! } };
    }
    if (!x.length)
      return fail(collision.depth, "The measured bodies cannot clear one another.", "infeasible", {
        task: "bearingClearance:" + collision.where,
        measured: collision.depth,
        bound: Film.FILM_SELF,
        unit: "m",
        signedSlack: Film.FILM_SELF - collision.depth,
      });
    lastDescent = descend({
      start: x,
      read: evaluate,
      stopAtTolerance: true,
      tolerance: () => tolerance / 2,
      maxIterations: 50,
      skipFinalJacobian: true,
    });
    x = lastDescent.values;
  }
}

function clampTilt(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

function mapTermination(
  termination: ReturnType<ReturnType<typeof K.prepareDescendDigitTasks>>["termination"] | undefined,
): AutoMovieSolverTermination {
  if (termination === "maxIterations") return "exhausted";
  if (termination === "singular") return "singular";
  if (termination === "nonfinite") return "nonfinite";
  return "stalled";
}
