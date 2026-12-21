import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieSoftBodyResolvedCapsule,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IReplayInput } from "./IReplayInput";

export function boundariesFor(
  domain: IReplayInput["domain"], reader: Reader, path: (string | number)[], performers: readonly string[],
  span?: { length: number; last: number; sites: ReadonlyMap<number, string> },
  entry?: ReturnType<Reader["read"]>,
): IAutoMovieResult<Boundary[], Finding, null> {
  const { fixedStepDuration: dt, maxSteps } = domain.solver;
  const end = reader.interval.end;
  const last = Soft.prepareSoftBodyStepAt(domain)(end);
  if (!(dt > 0 && Number.isSafeInteger(last) && last >= 0 && last <= maxSteps && last < 0xffff_ffff))
    return motionFailure("motion.soft", "budget", last, "a covered fixed-step interval",
      "The soft solver clock exceeds its declared budget.", path);
  const moving = domain.anchors.filter((row) => row.binding);
  const colliders = domain.colliders.filter((row) => row.kind === "body-capsule");
  const skin = domain.type === "lattice" ? domain.skin : undefined;
  const needsPose = skin !== undefined || colliders.length > 0 || moving.some(({ binding }) =>
    binding && (binding.kind !== "node" || performers.includes(binding.node)));
  const boundaries: Boundary[] = [];
  for (let step = 0; step <= last; ++step) {
    const filmSecond = Math.min(end, step * dt);
    const anchors: IAutoMovieSoftBodyResolvedAnchor[] = [];
    const capsules: IAutoMovieSoftBodyResolvedCapsule[] = [];
    if (!moving.length && !colliders.length && !skin) {
      boundaries.push({ step, anchors, capsules });
      continue;
    }
    const result = needsPose ? step === 0 && entry ? entry : reader.read({ filmSecond }) : undefined;
    if (result && !result.success) return result;
    const actors = new Map(result?.value.performers.map((row) => [row.id, row]));
    function bone(id: string, name: AutoMovieHumanoidBone): Frame | undefined {
      const actor = actors.get(id);
      const local = actor?.bones?.[Index[name]];
      return actor && local ? Rigid.prepareCompose(actor.root)({
        position: local.worldPosition, rotation: local.worldRotation,
      }) : undefined;
    }
    function missing(subject: string): IAutoMovieResult.IFailure<null, Finding> {
      const failure = motionFailure("motion.soft", "reference", subject, "an available material boundary",
        "A moving anchor, skin or collider has no posed owner.", path);
      return { ...failure, errors: failure.errors.map((row) => ({
        ...row, location: { subject, filmTime: filmSecond },
      })) };
    }
    const propFrames = new Map<string, ReturnType<Reader["prop"]>>();
    for (const { particle, binding } of moving) {
      if (!binding) continue;
      const owner = binding.kind === "node" ? binding.node : binding.actor;
      const site = span?.sites.get(particle);
      if (site !== undefined) {
        const endFrame = reader.prop(owner, { filmSecond }, site);
        if (!endFrame.success) {
          const sources = endFrame.errors.flatMap((e) => (e.source?.domain === "compiler" ? [e.source] : []));
          if (sources.length) return { success: false, value: null, errors: sources };
          return missing(owner);
        }
        anchors.push({ particle, position: endFrame.value.position });
        continue;
      }
      let frame = binding.kind === "node" ? actors.get(owner)?.root : bone(owner, binding.bone);
      if (!frame && binding.kind === "node") {
        let prop = propFrames.get(owner);
        if (!prop) {
          prop = reader.prop(owner, { filmSecond });
          propFrames.set(owner, prop);
        }
        if (prop.success) frame = prop.value;
        else {
          const sources = prop.errors.flatMap((e) => (e.source?.domain === "compiler" ? [e.source] : []));
          if (sources.length) return { success: false, value: null, errors: sources };
        }
      }
      if (!frame) return missing(owner);
      anchors.push({ particle, position: Rigid.preparePoint(frame)(binding.offset) });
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
    for (const { id, actor, capsule } of colliders) {
      const from = bone(actor, capsule.from);
      const to = bone(actor, capsule.to);
      if (!from || !to) return missing(actor);
      capsules.push({ id, from: from.position, to: to.position, radius: capsule.radius });
    }
    if (skin) {
      const actor = actors.get(skin.actor);
      if (!actor?.bones) return missing(skin.actor);
      const place = Rigid.prepareCompose(actor.root);
      const bones: IAutoMovieResolvedBone[] = [];
      for (const row of actor.bones) if (row) {
        const world = place({ position: row.worldPosition, rotation: row.worldRotation });
        bones.push({ ...row, worldPosition: world.position, worldRotation: world.rotation });
      }
      boundaries.push({ step, anchors, capsules, bones });
    } else boundaries.push({ step, anchors, capsules });
  }
  return { success: true, value: boundaries };
}
