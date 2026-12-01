import {
  IAutoMovieActionCall,
  IAutoMovieActionTarget,
  IAutoMovieBeatEndState,
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
  IAutoMovieMotion,
  IAutoMovieVector3,
  IAutoMovieLaunchAction,
  IAutoMovieReactAction,
  IAutoMoviePose,
  AutoMovieBodyRegion,
} from "@automovie/interface";
import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieCompileLaunch,
  IAutoMovieCompiledPerformance,
  IAutoMovieLaunchResult,
  IAutoMovieBallisticSolution,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieGait,
  IAutoMovieLookAtAction,
  IAutoMovieYawPitch,
  IAutoMovieKeyframe,
  IAutoMovieRecoilPush,
  IAutoMovieMaskedContent,
  IAutoMoviePlacement,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { resumeActorSynthesisRuntime } from "../perform/internal/resumeActorSynthesisRuntime";
import { actorContextWorldFrame } from "../perform/internal/actorContextWorldFrame";
import { gaitMotion } from "../motion/internal/gaitMotion";
import { actorPointInModelSpace } from "../perform/internal/actorPointInModelSpace";
import { locomoteMotion } from "../motion/internal/locomoteMotion";
import { actorAimPoints } from "../perform/internal/actorAimPoints";
import { aimYawPitch } from "../kinematics/internal/aimYawPitch";
import { gazeChainJointsImplementation } from "../kinematics/internal/gazeChainJointsImplementation";
import { createDynamicActorPoseClip } from "../perform/internal/createDynamicActorPoseClip";
import { synthesizeActorReach } from "../perform/internal/synthesizeActorReach";
import { gestureMotion } from "../motion/internal/gestureMotion";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { GAIT_SAMPLES } from "./internal/GAIT_SAMPLES";
import type { IAutoMovieMaskedChannels } from "./internal/IAutoMovieMaskedChannels";
import type { IAutoMovieRegionPlacement } from "./internal/IAutoMovieRegionPlacement";
import type { ICompilePerformanceItem } from "./internal/ICompilePerformanceItem";
import type { ICompilePerformanceLane } from "./internal/ICompilePerformanceLane";
import type { ICompilePerformanceLaneShape } from "./internal/ICompilePerformanceLaneShape";
import type { IMakeActorSynthesizerAway } from "./internal/IMakeActorSynthesizerAway";
import type { IMakeActorSynthesizerDisplacement } from "./internal/IMakeActorSynthesizerDisplacement";
import type { IMakeActorSynthesizerExpression } from "./internal/IMakeActorSynthesizerExpression";
import type { IMakeActorSynthesizerForward } from "./internal/IMakeActorSynthesizerForward";
import type { IMakeActorSynthesizerLive } from "./internal/IMakeActorSynthesizerLive";
import type { IMakeActorSynthesizerRight } from "./internal/IMakeActorSynthesizerRight";
import { REACT_CHAIN } from "./internal/REACT_CHAIN";
import { REACT_MAX_DEFLECTION } from "./internal/REACT_MAX_DEFLECTION";
import { REACT_UNBALANCE_GAIN } from "./internal/REACT_UNBALANCE_GAIN";
import { ROOT_REGIONS } from "./internal/ROOT_REGIONS";
import { STILL_SPEED } from "./internal/STILL_SPEED";
import { assertUniqueActorGaits } from "./internal/assertUniqueActorGaits";
import { eventTimeKey } from "./internal/eventTimeKey";
import { firstActor } from "./internal/firstActor";
import { fitDeclaredSpan } from "./internal/fitDeclaredSpan";
import { frame } from "./internal/frame";
import { layerClips } from "./internal/layerClips";
import { maskMotionToRegion } from "./internal/maskMotionToRegion";
import { maskedAnything } from "./internal/maskedAnything";
import { object } from "./internal/object";
import { padRestLeadIn } from "./internal/padRestLeadIn";
import { seconds } from "./internal/seconds";
import { seedRestArticulation } from "./internal/seedRestArticulation";
import { AutoMovieEngineMotionClip } from "../motion/AutoMovieEngineMotionClip";
import { AutoMovieEngineMotionTrajectory } from "../motion/AutoMovieEngineMotionTrajectory";
import { AutoMovieEngineShot } from "./AutoMovieEngineShot";

/** Synthesize actor performances and launches. */
export namespace AutoMovieEnginePerformance {
  /**
   * Create the reference actor action callback from borrowed contexts and
   * placements. It supports gait locomotion, hold, gaze, expression, reference
   * gestures, analytic arm targets and ROM-bounded reactions; unknown actors or
   * unsupported/unresolvable content return null. Duplicate gait names throw at
   * construction.
   */
  export function makeActorSynthesizer(
    contexts: Map<string, IAutoMovieActorContext>,
    placements: Map<string, IAutoMovieVector3>,
    boneTargetAt?: (
      target: IAutoMovieActionTarget,
      seconds: number,
    ) => IAutoMovieVector3 | null,
    actorFrameAt?: (
      actor: string,
      seconds: number,
    ) => IAutoMovieActorWorldFrame | null,
  ): IAutoMovieActionSynthesizer {
    for (const [actor, ctx] of contexts) assertUniqueActorGaits(actor, ctx.gaits);
    return (
      action: IAutoMovieActionCall,
      actor: string,
      previous?: IAutoMovieBeatEndState | null,
    ): IAutoMovieMotion | null => {
      const live: IMakeActorSynthesizerLive = resumeActorSynthesisRuntime(
        contexts,
        placements,
        previous,
      );
      const nodes: Map<string, IAutoMovieVector3> = live.nodes;
      const known: IAutoMovieActorContext | undefined = live.contexts.get(actor);
      if (known === undefined) return null;
      // Hoisted function declarations below do not see the narrowing above.
      const ctx: IAutoMovieActorContext = known;
      const staticFrame: IAutoMovieActorWorldFrame = actorContextWorldFrame(ctx);
      function frameAt(seconds: number): IAutoMovieActorWorldFrame {
        return actorFrameAt?.(actor, seconds) ?? staticFrame;
      }
      function resolveTarget(
        target: IAutoMovieActionTarget,
        table: Map<string, IAutoMovieVector3>,
        seconds: number,
      ): IAutoMovieVector3 | null {
        return target.kind === "bone"
          ? (boneTargetAt?.(target, seconds) ?? null)
          : AutoMovieEngineShot.resolveTargetPoint(target, table);
      }
      if (action.verb === "locomote") {
        const gait: IAutoMovieGait | undefined = ctx.gaits.find(
          (g: IAutoMovieGait): boolean => g.name === action.gait,
        );
        if (gait === undefined) return null;
        const phase: number = ctx.gaitPhase ?? 0;
        const previousPeriod: number | undefined = ctx.gaitPeriod;
        const cycle: IAutoMovieMotion = seedRestArticulation(
          gaitMotion(
            `${actor}:${action.gait}`,
            ctx.skeleton,
            gait,
            GAIT_SAMPLES,
            previousPeriod !== undefined &&
              previousPeriod > 0 &&
              previousPeriod !== gait.period
              ? (phase / previousPeriod) * gait.period
              : phase,
          ),
          ctx.restPose,
        );
        const dest: IAutoMovieVector3 | null = resolveTarget(
          action.to,
          nodes,
          action.start,
        );

        if (dest === null) return fitDeclaredSpan(cycle, action.duration); // relative/unresolved → step in place

        const local: IAutoMovieVector3 = actorPointInModelSpace(
          dest,
          staticFrame,
        );
        const displacement: IMakeActorSynthesizerDisplacement =
          AutoMovieEngineMotionTrajectory.classifyLocomoteGroundDisplacement(local);
        if (displacement.alreadyThere)
          return fitDeclaredSpan(cycle, action.duration); // already there → step in place

        if (displacement.verticalOnly) return null;

        const travelSpeed: number =
          ctx.speed * (displacement.travelDistance / displacement.groundDistance);
        return fitDeclaredSpan(
          locomoteMotion(
            `${actor}:${action.gait}:travel`,
            cycle,
            displacement.travelDistance,
            travelSpeed,
            local,
            action.faceTravel === true,
          ),
          action.duration,
        );
      }
      if (action.verb === "hold")
        return AutoMovieEngineMotionClip.holdMotion(
          `${actor}:hold`,
          ctx.skeleton,
          ctx.restPose,
          action.duration,
        );
      if (action.verb === "lookAt") {
        const look: IAutoMovieLookAtAction = action;
        const aimPoints: Map<string, IAutoMovieVector3> = actorAimPoints(
          live.contexts,
          nodes,
        );

        const duration: number = action.duration === "auto" ? 1 : action.duration;

        function poseAt(time: number): IAutoMoviePose | null {
          const frame: IAutoMovieActorWorldFrame = frameAt(look.start + time);
          const eye: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
              x: 0,
              y: ctx.eyeHeight,
              z: 0,
            }),
          );
          const target: IAutoMovieVector3 | null = resolveTarget(
            look.to,
            aimPoints,
            look.start + time,
          );
          if (target === null) return null;
          const { yawDeg, pitchDeg }: IAutoMovieYawPitch = aimYawPitch(
            eye,
            target,
            frame.facingDeg,
          );
          return {
            skeleton: ctx.skeleton,
            root: null,
            joints: gazeChainJointsImplementation.run({
              rig: ctx.rig ?? null,
              flexionDeg: -pitchDeg,
              twistDeg: yawDeg,
            }),
          };
        }
        if (
          action.to.kind === "bone" ||
          (actorFrameAt?.(actor, action.start) ?? null) !== null
        )
          return createDynamicActorPoseClip({
            id: `${actor}:lookAt`,
            skeleton: ctx.skeleton,
            duration,
            poseAt,
          });
        const pose: IAutoMoviePose | null = poseAt(0);
        return pose === null
          ? null
          : {
              id: `${actor}:lookAt`,
              skeleton: ctx.skeleton,
              duration,
              loop: false,
              keyframes: [
                {
                  time: 0,
                  pose,
                  expression: null,
                  easing: "linear",
                  bezier: null,
                },
                {
                  time: duration,
                  pose,
                  expression: null,
                  easing: "linear",
                  bezier: null,
                },
              ],
            };
      }
      if (action.verb === "emote") {
        const duration: number = action.duration === "auto" ? 1 : action.duration;
        const expression: IMakeActorSynthesizerExpression = {
          preset: action.preset,
          intensity: action.intensity,
          blendshapes: null,
        };
        function frame(time: number): IAutoMovieKeyframe {
          return {
            time,
            pose: { skeleton: ctx.skeleton, root: null, joints: [] },
            expression,
            easing: "linear",
            bezier: null,
          };
        }
        return {
          id: `${actor}:emote`,
          skeleton: ctx.skeleton,
          duration,
          loop: false,
          keyframes: [frame(0), frame(duration)],
        };
      }
      if (action.verb === "gesture") {
        const duration: number = action.duration === "auto" ? 1 : action.duration;

        if (action.kind === "point" && ctx.rig !== undefined) {
          return synthesizeActorReach({
            kind: "point",
            action,
            duration,
            actor,
            ctx,
            nodes,
            staticFrame,
            frameAt,
            actorFrameAt,
            resolveTarget,
          });
        }

        if (action.kind === "strike" && ctx.rig !== undefined) {
          return synthesizeActorReach({
            kind: "strike",
            action,
            duration,
            actor,
            ctx,
            nodes,
            staticFrame,
            frameAt,
            actorFrameAt,
            resolveTarget,
          });
        }

        return gestureMotion(
          `${actor}:${action.kind}`,
          ctx.skeleton,
          action.kind,
          duration,
        );
      }
      if (action.verb === "reach") {
        return synthesizeActorReach({
          kind: "reach",
          action,
          actor,
          ctx,
          nodes,
          staticFrame,
          frameAt,
          actorFrameAt,
          resolveTarget,
        });
      }
      if (action.verb === "react") {
        if (ctx.rig === undefined) return null;
        const duration: number =
          action.duration === "auto" ? 0.5 : action.duration;
        const magnitude: number =
          REACT_MAX_DEFLECTION *
          Math.max(0, Math.min(1, action.force)) *
          (action.unbalance === true ? REACT_UNBALANCE_GAIN : 1);

        const source: IAutoMovieVector3 | null = resolveTarget(
          action.from,
          nodes,
          action.start,
        );
        const facing: number = (ctx.facingDeg * Math.PI) / 180;
        const forward: IMakeActorSynthesizerForward = {
          x: Math.sin(facing),
          y: 0,
          z: Math.cos(facing),
        };

        const right: IMakeActorSynthesizerRight = {
          x: -Math.cos(facing),
          y: 0,
          z: Math.sin(facing),
        };
        let push: IAutoMovieRecoilPush;
        if (source === null)
          push = { flexion: -magnitude }; // unknown → snap back
        else {
          const away: IMakeActorSynthesizerAway = {
            x: ctx.position.x - source.x,
            y: 0,
            z: ctx.position.z - source.z,
          };
          const dir: IAutoMovieVector3 =
            AutoMovieEngineVector3.length(away) < 1e-6
              ? forward
              : AutoMovieEngineVector3.normalize(away);
          push = {
            flexion: AutoMovieEngineVector3.dot(dir, forward) * magnitude,
            abduction: AutoMovieEngineVector3.dot(dir, right) * magnitude,
          };
        }
        return AutoMovieEngineMotionClip.reactMotion(
          `${actor}:react`,
          ctx.rig,
          push,
          [...REACT_CHAIN],
          duration,
        );
      }
      return null;
    };
  }

  /**
   * Compile admitted actions through an injected synthesizer into exact
   * actor-keyed timelines and deterministic region-loss reports. Null synthesis
   * is skipped; repeat expands one returned cycle, same-region nonoverlapping
   * actions arrange into lanes, and concurrent lanes layer sampled poses.
   */
  export function compilePerformance(
    actions: IAutoMovieActionCall[],
    synthesize: IAutoMovieActionSynthesizer,
  ): IAutoMovieCompiledPerformance {
    // 1. fan each action to every actor that performs it, grouped by body region
    const byActor: Map<
      string,
      Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]>
    > = new Map<string, Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]>>();
    actions.forEach((action: IAutoMovieActionCall, index: number): void => {
      const actors: string[] =
        typeof action.actor === "string" ? [action.actor] : action.actor;
      for (const actor of actors) {
        const base: IAutoMovieMotion | null = synthesize(action, actor);
        if (base === null) continue; // no motion for this actor, skip

        // 2. repeat: concatenate the base cycle N times within the action's span
        const cycles: number =
          action.repeat !== undefined && action.repeat > 1 ? action.repeat : 1;
        const motion: IAutoMovieMotion =
          cycles > 1
            ? AutoMovieEngineMotionClip.sequenceMotion(
                `${base.id}:x${cycles}`,
                Array.from({ length: cycles }, (): IAutoMovieMotion => base),
              )
            : base;

        const region: AutoMovieBodyRegion =
          AutoMovieEngineKinematics.actionRegion(action);
        const regions: Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]> =
          byActor.get(actor) ??
          new Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]>();
        const placements: IAutoMovieRegionPlacement[] = regions.get(region) ?? [];
        placements.push({ start: action.start, motion, action: index });
        regions.set(region, placements);
        byActor.set(actor, regions);
      }
    });

    // 3. Per actor, arrange non-overlapping placements into region lanes, then
    // layer every lane. Most regions need one lane. Content-disjoint actions may
    // overlap under the same broad region, though, and a second lane preserves
    // both instead of making arrangeMotion truncate one by timestamp.
    const performances: Record<string, IAutoMovieMotion> = {};
    const masked: IAutoMovieMaskedContent[] = [];
    for (const [actor, regions] of byActor) {
      const layered: boolean = regions.size > 1;
      const regionClips: IAutoMovieMotion[] = [...regions.entries()].flatMap(
        ([region, placements]: [
          AutoMovieBodyRegion,
          IAutoMovieRegionPlacement[],
        ]): IAutoMovieMotion[] => {
          const keepRoot: boolean = !layered || ROOT_REGIONS.includes(region);
          const lanes: Array<ICompilePerformanceLane> = [];
          for (const placement of [...placements].sort(
            (
              a: IAutoMovieRegionPlacement,
              b: IAutoMovieRegionPlacement,
            ): number => a.start - b.start || a.action - b.action,
          )) {
            const trimmed: IAutoMovieMaskedChannels & {
              motion: IAutoMovieMotion;
            } = maskMotionToRegion(placement.motion, region, keepRoot);
            if (maskedAnything(trimmed))
              masked.push({
                action: placement.action,
                actor,
                region,
                bones: trimmed.bones,
                root: trimmed.root,
                expression: trimmed.expression,
              });
            const item: ICompilePerformanceItem = {
              start: placement.start,
              motion: trimmed.motion,
            };
            const lane: ICompilePerformanceLaneShape | undefined = lanes.find(
              (candidate: {
                end: number;
                placements: IAutoMoviePlacement[];
              }): boolean => candidate.end <= item.start + 1e-9,
            );
            if (lane === undefined)
              lanes.push({
                end: item.start + item.motion.duration,
                placements: [item],
              });
            else {
              lane.placements.push(item);
              lane.end = item.start + item.motion.duration;
            }
          }
          return lanes.map(
            (
              lane: { end: number; placements: IAutoMoviePlacement[] },
              index: number,
            ): IAutoMovieMotion =>
              AutoMovieEngineMotionClip.arrangeMotion(
                `perform:${actor}:${region}:${index}`,
                lane.placements,
              ),
          );
        },
      );
      Object.defineProperty(performances, actor, {
        value: padRestLeadIn(
          regionClips.length === 1
            ? { ...regionClips[0]!, id: `perform:${actor}` }
            : layerClips(`perform:${actor}`, regionClips),
        ),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    // Action order first, then actor, so the report reads in the order the author
    // wrote the shot rather than in Map-insertion order.
    masked.sort(
      (a: IAutoMovieMaskedContent, b: IAutoMovieMaskedContent): number =>
        a.action - b.action ||
        AutoMovieEngineText.compareCodeUnits(a.actor, b.actor),
    );
    return { performances, masked };
  }

  /**
   * Compose the `launch` verb's engine primitives into one result: the
   * projectile's flight and the struck target's reaction, timed to the
   * engine-computed hit rather than a number the model had to guess.
   *
   * It {@link solveBallisticLaunch solves the aim} that connects `origin` to
   * `target` at `action.speed`, {@link projectileTrajectory bakes the flight}
   * into the projectile node's clip, and, when the launch carries an `onHit`
   * and strikes a node, schedules that node's `react` at the contact. Pass
   * `targetAt` to lead a moving target: the aim then solves through
   * {@link solveMovingLaunch} against where the mover will be when the
   * projectile arrives, and `target` only names the fallback sightline.
   *
   * Times differ by output. The clip is flight-local, keyed over `[0, hitTime]`
   * with id `trajectory:<projectile>`, and the caller shifts it by
   * `action.start` onto the shot clock. The `react` start, the event times, and
   * `targetAt`'s argument are shot-local seconds, so the hit lands at
   * `action.start + hitTime`. The events are a `contact` always, a `hit` when a
   * node is struck, and a `fall` when the react unbalances it; their
   * `actionIndex` is null for the caller to stamp.
   *
   * Returns null when the target is out of range at that speed. Throws
   * `RangeError` when `onHit` has no `targetNode`, because no actor can perform
   * that requested reaction.
   */
  export function compileLaunch(
    props: IAutoMovieCompileLaunch.IProps,
  ): IAutoMovieLaunchResult | null {
    const action: IAutoMovieLaunchAction = props.action;
    if (action.onHit !== undefined && props.targetNode === null)
      throw new RangeError(
        "A launch's onHit requires a targetNode identifying the struck actor; point and group aims identify no actor to recoil.",
      );
    const gravity: IAutoMovieVector3 = props.gravity ?? AutoMovieEngineGravity.DOWN;
    const arc: "direct" | "high" = props.arc ?? "direct";
    const targetAt: ((t: number) => IAutoMovieVector3) | undefined =
      props.targetAt;

    // The lead solver measures time from the release, so the mover is read at
    // the release instant plus flight time on the shot clock.
    const solution: IAutoMovieBallisticSolution | null =
      targetAt !== undefined
        ? AutoMovieEngineAir.solveMovingLaunch(
            props.origin,
            (flight: number): IAutoMovieVector3 =>
              targetAt(action.start + flight),
            action.speed,
            gravity,
            arc,
          )
        : AutoMovieEngineAir.solveBallisticLaunch(
            props.origin,
            props.target,
            action.speed,
            gravity,
            arc,
          );
    if (solution === null) return null;

    const projectile: IAutoMovieProjectile = {
      origin: props.origin,
      velocity: solution.velocity,
      gravity,
    };
    const clip: IAutoMovieClip = AutoMovieEngineAir.projectileTrajectory(
      action.projectile,
      projectile,
      solution.hitTime,
      props.fps,
    );
    const landing: IAutoMovieProjectileState = AutoMovieEngineAir.projectileAt(
      projectile,
      solution.hitTime,
    );
    const hitAt: number = action.start + solution.hitTime;
    const targetNode: string | null = props.targetNode;

    let react: IAutoMovieReactAction | null = null;
    if (action.onHit !== undefined && targetNode !== null) {
      // The blow comes from one metre upstream along the incoming velocity, so
      // `target - from` points down the projectile's travel and the synthesiser
      // recoils the body that way. A projectile arriving still has no direction,
      // so the sightline from the origin to the impact is used instead.
      const aimRef: IAutoMovieVector3 =
        targetAt !== undefined ? landing.position : props.target;
      const incoming: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(landing.velocity) < STILL_SPEED
          ? AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(aimRef, props.origin),
            )
          : AutoMovieEngineVector3.normalize(landing.velocity);
      react = {
        verb: "react",
        actor: targetNode,
        start: hitAt,
        duration: "auto",
        from: {
          kind: "point",
          point: AutoMovieEngineVector3.subtract(landing.position, incoming),
        },
        force: action.onHit.force,
        unbalance: action.onHit.unbalance,
      };
    }
    const sourceActor: string | null = firstActor(action);
    const events: IAutoMovieInteractionEvent[] = [
      {
        id: `contact:${action.projectile}:${targetNode ?? "point"}:${eventTimeKey(hitAt)}`,
        kind: "contact",
        source: "collisionSolver",
        time: hitAt,
        actor: sourceActor,
        target: targetNode,
        object: action.projectile,
        point: landing.position,
        actionIndex: null,
        reaction: null,
        velocity: landing.velocity,
      },
    ];
    if (targetNode !== null) {
      events.push({
        id: `hit:${action.projectile}:${targetNode}:${eventTimeKey(hitAt)}`,
        kind: "hit",
        source: "impactOutput",
        time: hitAt,
        actor: sourceActor,
        target: targetNode,
        object: action.projectile,
        point: landing.position,
        actionIndex: null,
        reaction: react === null ? null : targetNode,
        velocity: landing.velocity,
      });
      if (react?.unbalance === true)
        events.push({
          id: `fall:${targetNode}:${eventTimeKey(hitAt)}`,
          kind: "fall",
          source: "impactOutput",
          time: hitAt,
          actor: targetNode,
          target: null,
          object: action.projectile,
          point: landing.position,
          actionIndex: null,
          reaction: targetNode,
        });
    }

    return {
      clip,
      react,
      hitTime: solution.hitTime,
      hitPoint: landing.position,
      velocity: solution.velocity,
      events,
    };
  }
}
