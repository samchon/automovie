import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IReplayInput } from "./IReplayInput";
import { softBindingOwner } from "./softBindingOwner";

export function boundariesFor(
  domain: IReplayInput["domain"], reader: Reader, path: (string | number)[], performers: readonly string[],
  span?: { length: number; last: number; sites: ReadonlyMap<number, string> },
  entry?: ReturnType<Reader["read"]>,
  grips?: ReadonlyMap<number, readonly boundariesFor.IMaterialGrip[]>,
): IAutoMovieResult<Boundary[], Finding, null> {
  const { fixedStepDuration: dt, maxSteps } = domain.solver;
  const end = reader.interval.end;
  const last = Soft.prepareSoftBodyStepAt(domain)(end);
  if (
    !(dt > 0 &&
    Number.isSafeInteger(last) &&
    last >= 0 &&
    last <= maxSteps &&
    last < 0xffff_ffff)
  )
    return motionFailure("motion.soft", "budget", last, "a covered fixed-step interval",
      "The soft solver clock exceeds its declared budget.", path);
  const moving = domain.anchors.filter((row) => row.binding);
  const colliders = domain.colliders.filter(
    (row) => row.kind === "body-capsule",
  );
  const skin = domain.type === "lattice" ? domain.skin : undefined;
  const alwaysNeedsPose = skin !== undefined || colliders.length > 0 || moving.some((
    { particle, binding },
  ) =>
    binding && !grips?.has(particle) && (binding.kind === "actor-bone" ||
      binding.kind === "node" && performers.includes(binding.node)));
  const boundaries: Boundary[] = [];
  for (let step = 0; step <= last; ++step) {
    const filmSecond = Math.min(end, step * dt);
    const anchors: IAutoMovieSoftBodyResolvedAnchor[] = [];
    const capsules: IAutoMovieSoftBodyResolvedCapsule[] = [];
    if (!moving.length && !colliders.length && !skin) {
      boundaries.push({ step, anchors, capsules });
      continue;
    }
    let stepNeedsPose = alwaysNeedsPose;
    if (!stepNeedsPose && grips) {
      for (let i = 0; i < moving.length; ++i) {
        const windows = grips.get(moving[i]!.particle);
        if (!windows) continue;
        for (let j = 0; j < windows.length; ++j) {
          const w = windows[j]!;
          if (filmSecond >= w.start && filmSecond < w.end) {
            stepNeedsPose = true;
            break;
          }
        }
        if (stepNeedsPose) break;
      }
    }
    const result = stepNeedsPose
      ? step === 0 && entry
        ? entry
        : reader.read({ filmSecond })
      : undefined;
    if (result && !result.success) return result;
    const stepPerformers = result?.value.performers;
    let actorsMap: Map<string, Reader.ISubject> | undefined;
    if (stepPerformers && stepPerformers.length > 1) {
      actorsMap = new Map<string, Reader.ISubject>();
      for (let i = 0; i < stepPerformers.length; ++i)
        actorsMap.set(stepPerformers[i]!.id, stepPerformers[i]!);
    }
    function actorOf(id: string): Reader.ISubject | undefined {
      if (!stepPerformers?.length) return undefined;
      if (actorsMap) return actorsMap.get(id);
      return stepPerformers[0]!.id === id ? stepPerformers[0] : undefined;
    }
    function bone(id: string, name: AutoMovieHumanoidBone): Frame | undefined {
      const actor = actorOf(id);
      const local = actor?.bones?.[Index[name]];
      if (!actor || !local) return undefined;
      return {
        position: Vector.add(
          actor.root.position,
          Q.rotateVector(actor.root.rotation, local.worldPosition),
        ),
        rotation: Q.normalize(
          Q.multiply(actor.root.rotation, local.worldRotation),
        ),
      };
    }
    function missing(
      subject: string,
    ): IAutoMovieResult.IFailure<null, Finding> {
      const failure = motionFailure(
        "motion.soft",
        "reference",
        subject,
        "an available material boundary",
        "A moving anchor, skin or collider has no posed owner.",
        path,
      );
      return {
        ...failure,
        errors: failure.errors.map((row) => ({
          ...row,
          location: { subject, filmTime: filmSecond },
        })),
      };
    }
    let propFrames: Map<string, ReturnType<Reader["prop"]>> | undefined;
    let released: number[] | undefined;
    for (let i = 0; i < moving.length; ++i) {
      const { particle, binding } = moving[i]!;
      if (!binding) continue;
      const windows = grips?.get(particle);
      if (windows) {
        let active: boundariesFor.IMaterialGrip | undefined;
        for (let j = 0; j < windows.length; ++j) {
          const w = windows[j]!;
          if (filmSecond >= w.start && filmSecond < w.end) {
            active = w;
            break;
          }
        }
        if (!active) {
          (released ??= []).push(particle);
          continue;
        }
        const handFrame = bone(active.actor, active.bone);
        if (!handFrame) return missing(active.actor);
        anchors.push({
          particle,
          position: Vector.add(
            handFrame.position,
            Q.rotateVector(handFrame.rotation, active.offset),
          ),
        });
        continue;
      }
      const owner = softBindingOwner(binding);
      const site = binding.kind === "site"
        ? binding.site
        : span?.sites.get(particle);
      if (binding.kind === "site" || site !== undefined) {
        const endFrame = reader.prop(owner, { filmSecond }, site);
        if (!endFrame.success) {
          const sources = endFrame.errors.flatMap(
            (e) => (e.source?.domain === "compiler" ? [e.source] : []),
          );
          if (sources.length)
            return { success: false, value: null, errors: sources };
          return missing(owner);
        }
        anchors.push({ particle, position: endFrame.value.position });
        continue;
      }
      let frame = binding.kind === "node"
        ? actorOf(owner)?.root
        : bone(owner, binding.bone);
      if (!frame && binding.kind === "node") {
        propFrames ??= new Map();
        let prop = propFrames.get(owner);
        if (!prop) {
          prop = reader.prop(owner, { filmSecond });
          propFrames.set(owner, prop);
        }
        if (prop.success) frame = prop.value;
        else {
          const sources = prop.errors.flatMap(
            (e) => (e.source?.domain === "compiler" ? [e.source] : []),
          );
          if (sources.length)
            return { success: false, value: null, errors: sources };
        }
      }
      if (!frame) return missing(owner);
      anchors.push({
        particle,
        position: Vector.add(
          frame.position,
          Q.rotateVector(frame.rotation, binding.offset),
        ),
      });
    }
    if (span) {
      const from = anchors.find((row) => row.particle === 0);
      const to = anchors.find((row) => row.particle === span.last);
      if (!from || !to) return missing(domain.id);
      const distance = Vector.distance(from.position, to.position);
      if (!(distance <= span.length))
        return motionFailure("motion.soft", "constraint", distance, "endpoint distance within the cord length",
          "The moving span exceeds the cord length.", [...path, "boundaries", step]);
    }
    for (let i = 0; i < colliders.length; ++i) {
      const { id, actor, capsule } = colliders[i]!;
      const from = bone(actor, capsule.from);
      const to = bone(actor, capsule.to);
      if (!from || !to) return missing(actor);
      capsules.push({
        id,
        from: from.position,
        to: to.position,
        radius: capsule.radius,
      });
    }
    if (skin) {
      const actor = actorOf(skin.actor);
      if (!actor?.bones) return missing(skin.actor);
      const place = Rigid.prepareCompose(actor.root);
      const bones: IAutoMovieResolvedBone[] = [];
      const localFrame: { position: Frame["position"]; rotation: Frame["rotation"] } = {
        position: actor.root.position,
        rotation: actor.root.rotation,
      };
      for (let i = 0; i < actor.bones.length; ++i) {
        const row = actor.bones[i];
        if (!row) continue;
        localFrame.position = row.worldPosition;
        localFrame.rotation = row.worldRotation;
        const world = place(localFrame);
        bones.push({
          ...row,
          worldPosition: world.position,
          worldRotation: world.rotation,
        });
      }
      boundaries.push({
        step,
        anchors,
        capsules,
        ...(released ? { released } : {}),
        bones,
      });
    } else boundaries.push({ step, anchors, capsules, ...(released ? { released } : {}) });
  }
  return { success: true, value: boundaries };
}

export namespace boundariesFor {
  export interface IMaterialGrip {
    readonly start: number;
    readonly end: number;
    readonly actor: string;
    readonly bone: "leftHand" | "rightHand";
    readonly offset: IAutoMovieVector3;
  }
}
