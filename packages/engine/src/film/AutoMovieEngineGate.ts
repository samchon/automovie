import {
  IAutoMovieActionCall,
  IAutoMovieCamera,
  IAutoMovieCameraAction,
  IAutoMovieClip,
  IAutoMovieConstraintViolation,
  IAutoMovieLight,
  IAutoMovieNode,
  IAutoMoviePropSpec,
  IAutoMovieSceneNode,
  IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieVector3,
  type IAutoMovieChannel,
  type IAutoMovieClassifyLocomoteGroundDisplacement,
  type IAutoMovieClipChannelGate,
  type IAutoMovieEnginePerformShotActionPlan,
  type IAutoMovieEnginePerformShotGateContext,
  type IAutoMovieObjectMotionGate,
  type IAutoMovieProfileApplication,
  type IAutoMovieResolveViolation,
  type IAutoMovieViolationAppendShotGateSink,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineMotionTrajectory } from "../motion/AutoMovieEngineMotionTrajectory";
import { AutoMovieEnginePositionalTargetShape } from "../perform/AutoMovieEnginePositionalTargetShape";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineMotionValidation } from "../validation/AutoMovieEngineMotionValidation";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { describeInvalidValue } from "../internal/validation-diagnostics/describeInvalidValue";
import { pushViolation } from "../internal/validation-shared/pushViolation";
import { validateHonorableChannel } from "../internal/motion-validation/validateHonorableChannel";
import { AutoMovieEngineProp } from "./AutoMovieEngineProp";
import { AutoMovieEngineShot } from "./AutoMovieEngineShot";
import { authoredRotationCriticalTimes } from "../internal/performance-gates/authoredRotationCriticalTimes";
import { refuseUnbendableArm } from "../internal/performance-gates/refuseUnbendableArm";

/** Gate authored object motions and stage actions before a shot compiles. */
export namespace AutoMovieEngineGate {
  /**
   * Admit shot-authored transform clips for staged nodes and prop joints.
   *
   * Require unique node and clip IDs, one writer per channel, and keys in
   * `[0, duration]` . Refuse performer targets and cubic splines.
   *
   * For a bound prop profile, inspect driven travel at clock endpoints,
   * authored keys, interpolation extrema and one-sided key boundaries. The
   * bound covers directly interpolated channels. Nonlinear driver combinations
   * may have additional extrema.
   */
  export function gateAuthoredObjectMotions(
    gate: IAutoMovieObjectMotionGate,
  ): IAutoMovieConstraintViolation[] {
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    if (gate.clips.length === 0) return out.items;

    const registry: Record<string, IAutoMoviePropSpec> = Object.create(null);
    for (const spec of gate.props ?? [])
      if (registry[spec.node] === undefined && AutoMovieEngineProp.forgeProp(spec).success)
        registry[spec.node] = spec;

    const placements: string[] = gate.scene.nodes.map((node): string => node.id).filter(
      (id, index, nodes) => nodes.indexOf(id) === index,
    );
    const staged: string[] = [
      ...placements,
      ...gate.scene.cameras.map((camera: IAutoMovieCamera): string => camera.id),
      ...gate.scene.lights.map((light: IAutoMovieLight): string => light.id),
    ];
    const lowered: IAutoMovieNode[] = AutoMovieEngineResolve.sceneToNodes({
      scene: gate.scene,
      props: registry,
      allowPartialModels: true,
    });

    const seen: string[] = [];
    const collided: string[] = [];
    for (const node of lowered) {
      if (seen.includes(node.id)) collided.push(node.id);
      seen.push(node.id);
    }
    if (collided.length !== 0)
      out.push(
        "type",
        gate.path,
        `the lowered scene carries ${collided[0]!} twice, so no object clip over this shot can be resolved; rename the colliding scene node or prop joint`,
        collided,
      );

    const drivable: string[] = lowered
        .map((node: IAutoMovieNode): string => node.id)
        .filter((id: string): boolean => !staged.includes(id));
    for (const id of placements) if (!gate.performed.has(id)) drivable.push(id);
    // Keyed by channel rather than by node, the grain the sampler resolves at: a
    // baked flight owning a projectile's translation leaves its rotation free.
    const bakedChannels: string[] = gate.baked.flatMap(
      (clip: IAutoMovieClip): string[] =>
        clip.tracks.map((track: IAutoMovieTrack): string =>
          AutoMovieEngineResolve.channelKey(track.channel),
        ),
    );
    const bakedIds: string[] = gate.baked.map(
      (clip: IAutoMovieClip): string => clip.id,
    );

    const channelGate: IAutoMovieClipChannelGate = (
      channel: IAutoMovieChannel,
      channelPath: string,
      violations: IAutoMovieConstraintViolation[],
    ): void => {
      validateHonorableChannel(channel, channelPath, violations);
      if (channel.kind !== "node") return;
      const node: string = channel.node;
      if (!drivable.includes(node)) {
        pushViolation(
          violations,
          "type",
          `${channelPath}.node`,
          gate.performed.has(node)
            ? `object motion node "${node}" is driven by this shot's performance; a performer moves off its rig, not off a transform clip`
            : `object motion node "${node}" is neither a staged scene node nor a lowered prop articulation joint of this shot`,
          node,
        );
        return;
      }
      const key: string = AutoMovieEngineResolve.channelKey(channel);
      if (bakedChannels.includes(key))
        pushViolation(
          violations,
          "type",
          channelPath,
          `object motion channel "${key}" is already driven by a clip this shot baked; one channel carries one authority`,
          key,
        );
    };

    const ids: { id: string; index: number }[] = [];
    const times: number[] = [0];
    gate.clips.forEach((clip: IAutoMovieClip, index: number): void => {
      const path: string = `${gate.path}[${index}]`;
      AutoMovieEngineMotionValidation.validateClipArtifact(clip, path, out.items, channelGate);
      const first: number | undefined = ids.find((seen) => seen.id === clip.id)?.index;
      if (first !== undefined)
        out.push(
          "type",
          `${path}.id`,
          `object motion clip id "${clip.id}" duplicates ${gate.path}[${first}].id`,
          clip.id,
        );
      else if (bakedIds.includes(clip.id))
        out.push(
          "type",
          `${path}.id`,
          `object motion clip id "${clip.id}" collides with a clip this shot baked`,
          clip.id,
        );
      else ids.push({ id: clip.id, index });

      clip.tracks.forEach((track: IAutoMovieTrack, trackIndex: number): void => {
        const trackPath: string = `${path}.tracks[${trackIndex}]`;
        if (track.interpolation === "cubicspline")
          out.push(
            "type",
            `${trackPath}.interpolation`,
            "an object motion track interpolates step or linear; a spline's tangents can leave a declared travel between two keys, and nothing clamps an object clip downstream",
            track.interpolation,
          );
        track.times.forEach((time: number, timeIndex: number): void => {
          if (time >= 0 && time <= gate.duration) {
            if (!times.includes(time)) times.push(time);
            return;
          }
          out.push(
            "range",
            `${trackPath}.times[${timeIndex}]`,
            `object motion key must land inside the shot's own clock of 0..${gate.duration}s`,
            time,
          );
        });
      });
    });
    if (out.items.length > 0) return out.items;

    const profiles: IAutoMovieProfileApplication[] = gate.scene.nodes.flatMap(
      (placement: IAutoMovieSceneNode): IAutoMovieProfileApplication[] => {
        const spec: IAutoMoviePropSpec | undefined = registry[placement.model];
        if (spec === undefined || spec.articulation === null) return [];
        return [
          {
            profile: spec.articulation.profile,
            binding: spec.articulation.binding,
            nodePrefix: AutoMovieEngineResolve.placementNodePrefix(placement.id),
          },
        ];
      },
    );
    if (profiles.length === 0) return out.items;
    for (const time of authoredRotationCriticalTimes(gate.clips, gate.duration))
      if (!times.includes(time)) times.push(time);
    // Only the channels these clips drive: `resolveFrame` clamps every bound
    // profile, so a prop whose rest joint already sits outside its own travel
    // would breach here too, and that is its own gate's fault to report.
    const driven: string[] = gate.clips.flatMap(
      (clip: IAutoMovieClip): string[] =>
        clip.tracks.map((track: IAutoMovieTrack): string =>
          AutoMovieEngineResolve.channelKey(track.channel),
        ),
    );
    const reported: string[] = [];
    const resolve = AutoMovieEngineResolve.prepareResolveFrame({
      nodes: lowered,
      clip: gate.clips,
      limits: [],
      profiles,
    });
    for (const t of times.sort(
      (left: number, right: number): number => left - right,
    )) {
      const violations: IAutoMovieResolveViolation[] = resolve(t).violations;
      for (const violation of violations) {
        // One channel, one refusal: a hinge held past its travel breaches at
        // every sampled key, and the author corrects one number.
        if (!driven.includes(violation.channel) || reported.includes(violation.channel))
          continue;
        reported.push(violation.channel);
        out.push(
          "range",
          gate.path,
          `object motion drives "${violation.channel}" past the travel profile "${violation.profile}" declares for it`,
          violation.channel,
        );
      }
    }
    return out.items;
  }

  /**
   * Admit a non-frame stage action and record passing launch and attachment
   * jobs.
   *
   * Locomotion needs an admitted gait and horizontal travel. Launch needs
   * positive speed, a staged projectile and a distinct resolved aim. Hit
   * recoil targets a staged node or bone. Reaction force, hit force and emote
   * intensity stay in `[0, 1]` .
   *
   * Enact needs a nonblank clip ID. Look, reach, point and strike need a
   * resolved target. Reach, point and strike need a bendable named arm.
   * Attachment needs a distinct rigged parent, a valid bone and an optional
   * finite rigid offset.
   */
  export function gatePerformShotStageAction(
    context: IAutoMovieEnginePerformShotGateContext,
    plan: IAutoMovieEnginePerformShotActionPlan,
    action: Exclude<IAutoMovieActionCall, IAutoMovieCameraAction>,
    actors: readonly string[],
    index: number,
  ): void {
    const path: string = `${context.base}[${index}]`;
    const out: IAutoMovieViolationAppendShotGateSink = context.out;
    switch (action.verb) {
      case "locomote": {
        if (context.gaits !== undefined)
          for (const actor of actors) {
            const available: readonly string[] | undefined = context.gaits(
              actor,
            );
            if (available !== undefined && !available.includes(action.gait))
              out.push(
                "type",
                `${path}.gait`,
                `locomote gait "${describeInvalidValue(action.gait)}" is not one of actor "${describeInvalidValue(actor)}"'s gaits (${
                  available.length === 0 ? "none supplied" : available.join(", ")
                })`,
                action.gait,
              );
          }
        const relative: boolean =
          action.to.kind === "direction" || action.to.kind === "offscreen";
        if (relative) return;
        const destination: IAutoMovieVector3 | null = AutoMovieEngineShot.resolvePerformShotTarget(
          context,
          {
            target: action.to,
            path: `${path}.to`,
            label: "locomote target",
            subject: "a locomote destination",
            seconds: action.start,
            formationsFramed: false,
          },
        );
        if (destination === null) return;
        for (const actor of actors) {
          if (!context.nodeIds.has(actor)) continue;
          const origin: IAutoMovieVector3 = context.nodePositions.get(actor)!;
          const displacement: IAutoMovieClassifyLocomoteGroundDisplacement.IResult =
            AutoMovieEngineMotionTrajectory.classifyLocomoteGroundDisplacement({
              x: destination.x - origin.x,
              y: destination.y - origin.y,
              z: destination.z - origin.z,
            });
          if (displacement.verticalOnly)
            out.push(
              "range",
              `${path}.to`,
              `actor "${describeInvalidValue(actor)}" cannot locomote to a vertical-only destination (${Math.abs(destination.y - origin.y)} m height change with ${displacement.groundDistance} m XZ travel); choose a walkable ground point with horizontal travel or use another action verb`,
              action.to,
            );
        }
        return;
      }
      case "launch": {
        if (action.speed <= 0)
          out.push(
            "range",
            `${path}.speed`,
            `a launch speed must be > 0 m/s, but was ${describeInvalidValue(action.speed)}`,
            action.speed,
          );
        if (
          action.onHit !== undefined &&
          (action.onHit.force < 0 || action.onHit.force > 1)
        )
          out.push(
            "range",
            `${path}.onHit.force`,
            `reaction force must be within [0, 1], but was ${describeInvalidValue(action.onHit.force)}`,
            action.onHit.force,
          );
        const target: IAutoMovieVector3 | null = AutoMovieEngineShot.resolvePerformShotTarget(
          context,
          {
            target: action.at,
            path: `${path}.at`,
            label: "launch target",
            subject: "a launch target",
            seconds: 0,
            formationsFramed: false,
          },
        );
        const aimNode: string | null =
          action.at.kind === "node" || action.at.kind === "bone"
            ? action.at.node
            : null;
        // A recoil needs an identified struck actor, never a guessed group member.
        if (action.onHit !== undefined && aimNode === null)
          out.push(
            "type",
            `${path}.at`,
            "a launch's onHit requires a node or bone target identifying one staged scene node to recoil; a point or group identifies no struck actor; drop onHit or name the struck actor",
            action.at,
          );
        // A camera is a place to aim at, never a performer, but `onHit` injects
        // a recoil naming the struck id past the actor gate above.
        if (
          action.onHit !== undefined &&
          aimNode !== null &&
          context.cameraIds.has(aimNode)
        )
          out.push(
            "type",
            `${path}.at`,
            `a launch's onHit recoils the id it strikes, but "${aimNode}" is a camera, and a camera performs nothing but frame; drop onHit to shoot at the lens, or aim at a staged scene node`,
            action.at,
          );
        const stagedProjectile: boolean = context.nodeIds.has(
          action.projectile,
        );
        if (!stagedProjectile)
          out.push(
            "type",
            `${path}.projectile`,
            `a launch's projectile "${describeInvalidValue(action.projectile)}" must be a staged scene node`,
            action.projectile,
          );
        if (actors.includes(action.projectile))
          out.push(
            "type",
            `${path}.projectile`,
            `a launch's projectile "${describeInvalidValue(action.projectile)}" cannot also be a launching actor`,
            action.projectile,
          );
        if (action.at.kind === "node" && action.at.node === action.projectile)
          out.push(
            "type",
            `${path}.at`,
            `a launch's projectile "${describeInvalidValue(action.projectile)}" cannot target itself`,
            action.at,
          );
        if (stagedProjectile && target !== null)
          plan.launches.push({
            action,
            index,
            origin: context.nodePositions.get(action.projectile)!,
            target,
            targetNode: aimNode,
          });
        return;
      }
      case "enact":
        out.nonEmpty(`${path}.clip`, action.clip, "enact clip id");
        return;
      case "react":
        if (action.force < 0 || action.force > 1)
          out.push(
            "range",
            `${path}.force`,
            `reaction force must be within [0, 1], but was ${describeInvalidValue(action.force)}`,
            action.force,
          );
        AutoMovieEngineShot.resolvePerformShotTarget(context, {
          target: action.from,
          path: `${path}.from`,
          label: "react source",
          subject: "a react source",
          seconds: 0,
          formationsFramed: false,
        });
        return;
      case "emote":
        if (action.intensity < 0 || action.intensity > 1)
          out.push(
            "range",
            `${path}.intensity`,
            `emote intensity must be within [0, 1], but was ${describeInvalidValue(action.intensity)}`,
            action.intensity,
          );
        return;
      case "lookAt":
        AutoMovieEngineShot.resolvePerformShotTarget(context, {
          target: action.to,
          path: `${path}.to`,
          label: "lookAt target",
          subject: "a lookAt target",
          seconds: 0,
          formationsFramed: false,
        });
        return;
      case "reach":
        AutoMovieEngineShot.resolvePerformShotTarget(context, {
          target: action.to,
          path: `${path}.to`,
          label: "reach target",
          subject: "a reach target",
          seconds: 0,
          formationsFramed: false,
        });
        refuseUnbendableArm(context, action.hand, `${path}.hand`, actors);
        return;
      case "gesture":
        if (action.kind !== "point" && action.kind !== "strike") return;
        refuseUnbendableArm(context, "right", `${path}.kind`, actors);
        if (action.at !== undefined)
          AutoMovieEngineShot.resolvePerformShotTarget(context, {
            target: action.at,
            path: `${path}.at`,
            label: `${action.kind} gesture target`,
            subject: `a ${action.kind} gesture target`,
            seconds: 0,
            formationsFramed: false,
          });
        else
          out.push(
            "type",
            `${path}.at`,
            `a ${action.kind} gesture target must resolve to a point (${AutoMovieEnginePositionalTargetShape}), but none was given`,
            action.at,
          );
        return;
      case "attachTo": {
        const before: number = out.items.length;
        if (action.offset !== undefined) {
          const at: string = `${path}.offset`;
          const label: string = "attachment offset";
          out.unitQuaternion(
            `${at}.rotation`,
            action.offset.rotation,
            `${label} rotation`,
          );
        }
        for (const child of actors)
          if (child === action.parent)
            out.push(
              "type",
              `${path}.actor`,
              `an attachTo child "${describeInvalidValue(child)}" cannot attach to itself`,
              child,
            );
        if (!context.nodeIds.has(action.parent)) {
          out.push(
            "type",
            `${path}.parent`,
            `an attachTo parent "${describeInvalidValue(action.parent)}" must be a staged scene node`,
            action.parent,
          );
          return;
        }
        const rig: IAutoMovieSkeleton | null = context.skeleton(action.parent);
        if (rig === null)
          out.push(
            "type",
            `${path}.parent`,
            `an attachTo parent "${describeInvalidValue(action.parent)}" must have a rig to attach a bone of`,
            action.parent,
          );
        else if (
          !rig.bones.some(
            (bone: IAutoMovieSkeleton["bones"][number]): boolean =>
              bone.bone === action.bone,
          )
        )
          out.push(
            "type",
            `${path}.bone`,
            `bone "${describeInvalidValue(action.bone)}" is not on ${describeInvalidValue(action.parent)}'s skeleton`,
            action.bone,
          );
        else if (out.items.length === before)
          plan.attachments.push({ action, index });
        return;
      }
      case "hold":
        return;
    }
  }
}
