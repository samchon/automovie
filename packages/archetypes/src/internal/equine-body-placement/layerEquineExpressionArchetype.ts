import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { EquineNodding } from "./EquineNodding";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { admitEquineExpressionAdmission } from "./admitEquineExpressionAdmission";
import { localEquineExpressionAdmission } from "./localEquineExpressionAdmission";
import { prepareEnvelopeEquineExpressionAdmission } from "./prepareEnvelopeEquineExpressionAdmission";
import { prepareTargetEquineExpressionAdmission } from "./prepareTargetEquineExpressionAdmission";
import { EQUINE_EXPRESSION_CONSTANTS_CARRIAGES } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_CARRIAGES";
import { EQUINE_EXPRESSION_CONSTANTS_CHEW_DEGREES } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_CHEW_DEGREES";
import { EQUINE_EXPRESSION_CONSTANTS_CHEW_HZ } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_CHEW_HZ";
import { EQUINE_EXPRESSION_CONSTANTS_CURL_DEGREES } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_CURL_DEGREES";
import { EQUINE_EXPRESSION_CONSTANTS_EARS } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_EARS";
import { EQUINE_EXPRESSION_CONSTANTS_OPEN_DEGREES } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_OPEN_DEGREES";
import { EQUINE_EXPRESSION_CONSTANTS_SHAKE } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_SHAKE";
import { EQUINE_EXPRESSION_CONSTANTS_SLACK_DEGREES } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_SLACK_DEGREES";
import { EQUINE_EXPRESSION_CONSTANTS_SWISH } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_SWISH";
import { EQUINE_EXPRESSION_CONSTANTS_TAILS } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_TAILS";
import { EQUINE_EXPRESSION_CONSTANTS_YAWN_DEGREES } from "../equine-animation-data/EQUINE_EXPRESSION_CONSTANTS_YAWN_DEGREES";
import type { EquineExpressionConstantsHeading } from "../equine-animation-data/EquineExpressionConstantsHeading";
import type { EquineExpressionConstantsHeld } from "../equine-animation-data/EquineExpressionConstantsHeld";
import type { EquineExpressionConstantsInstant } from "../equine-animation-data/EquineExpressionConstantsInstant";
import type { IEquineExpressionPoseChannels } from "./IEquineExpressionPoseChannels";
import type { IEquineExpressionPosePrepared } from "./IEquineExpressionPosePrepared";
import { prepareEquineExpressionPose } from "./prepareEquineExpressionPose";
import { preparePoseEquineExpressionPose } from "./preparePoseEquineExpressionPose";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { faceEquineHeadReach } from "./faceEquineHeadReach";
import { pitchedEquineHeadReach } from "./pitchedEquineHeadReach";
import { reachEquineHeadReach } from "./reachEquineHeadReach";
import type { EquineHeadTrajectoryTurnReader } from "./EquineHeadTrajectoryTurnReader";
import type { IEquineHeadTrajectoryObstacle } from "./IEquineHeadTrajectoryObstacle";
import type { IEquineHeadTrajectoryRadii } from "./IEquineHeadTrajectoryRadii";
import { planEquineHeadTrajectory } from "./planEquineHeadTrajectory";
import { prepareLegEquineHeadTrajectory } from "./prepareLegEquineHeadTrajectory";
import { restEquineHeadTrajectory } from "./restEquineHeadTrajectory";
import { prepareEquineHeadClearance } from "./prepareEquineHeadClearance";
import type { IQuadrupedBarrelBar } from "../quadruped-anatomy/IQuadrupedBarrelBar";
import { findQuadrupedBarrel } from "../quadruped-anatomy/findQuadrupedBarrel";
import { pointsQuadrupedBarrel } from "../quadruped-anatomy/pointsQuadrupedBarrel";
import { prepareQuadrupedFrames } from "../quadruped-placement/prepareQuadrupedFrames";
import type { AutoMovieArchetypeEquineExpression } from "../../animals/AutoMovieArchetypeEquineExpression";

/** Layer cues over an equid's ride. */
export function layerEquineExpressionArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  cues: readonly AutoMovieArchetypeEquineExpressionCue.Cue[],
): AutoMovieArchetypeEquineExpression.IRide<Id, D> {
  const species: AutoMovieArchetypeQuadruped.ISpecies =
    AutoMovieArchetypeQuadruped.species(animal);
  if (species.nodding !== EquineNodding)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: animal.archetype,
      axis: "animal",
      value: animal.archetype,
      feasible: null,
      reason: `a ${animal.archetype} has no equid's bridled head`,
      fix: "Layer equine expression over a horse, pony, donkey or mule.",
    });
  const held: readonly Held[] = admitEquineExpressionAdmission(
    animal.archetype,
    cues,
  );
  const framesOf: ReturnType<typeof prepareQuadrupedFrames> =
    prepareQuadrupedFrames(animal, AutoMovieArchetypeQuadrupedSkeleton.BONES);
  const rest: readonly IAutoMovieTransform[] = framesOf(animal);
  const prepared: IEquineExpressionPosePrepared =
    prepareEquineExpressionPose(
      animal,
      species.nodding,
      species.noddingContacts ?? [],
      rest,
    );
  const head: IAutoMovieModelPart = animal.parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "head",
  )!;
  if (
    head.geometry.type !== "primitive" ||
    head.geometry.shape.type !== "capsule"
  )
    throw new Error("the equine head is not a capsule");
  const muzzle: number =
    head.geometry.shape.height + head.geometry.shape.radius;
  function radius(id: string): number {
    const part: IAutoMovieModelPart = animal.parts.find(
      (each: IAutoMovieModelPart): boolean => each.id === id,
    )!;
    return part.geometry.type === "primitive" &&
      (part.geometry.shape.type === "capsule" ||
        part.geometry.shape.type === "cylinder")
      ? part.geometry.shape.radius
      : 0;
  }
  const radii: IEquineHeadTrajectoryRadii = {
    neck: radius("neck"),
    head: radius("head"),
  };

  // The head channel's cues in time order, one at a time: a cue that starts where the one before ends takes over from it.
  const heads: readonly Heading[] = held
    .filter(
      (cue: Held): cue is Heading =>
        cue.kind === "attend" ||
        cue.kind === "reach" ||
        cue.kind === "carriage",
    )
    .sort((p: Heading, q: Heading): number => p.from - q.from);
  const clearReach: ReturnType<typeof prepareEquineHeadClearance> | undefined =
    heads.some((cue: Heading): boolean => cue.kind === "reach")
      ? prepareEquineHeadClearance(animal)
      : undefined;

  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const pose: ReturnType<typeof preparePoseEquineExpressionPose> =
    preparePoseEquineExpressionPose(prepared);
  const inverseTrunk: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(prepared.trunk);
  const still: IEquineHeadReachTurn = restEquineHeadTrajectory();

  // Each cue's envelope and its authored carriage, resolved once.
  const channelsOf: readonly IChannel[] = held.map(
    (cue: Held): IChannel => ({
      cue,
      envelope: prepareEnvelopeEquineExpressionAdmission(cue),
      ear:
        cue.kind === "ear"
          ? EQUINE_EXPRESSION_CONSTANTS_EARS[cue.carriage]
          : undefined,
      raise:
        cue.kind === "tail"
          ? EQUINE_EXPRESSION_CONSTANTS_TAILS[cue.carriage]
          : undefined,
    }),
  );

  // Each head cue's target, resolved once, and the cue that holds a second.
  const aimed: readonly IAim[] = heads.map(
    (cue: Heading): IAim => ({
      cue,
      aim:
        cue.kind === "carriage"
          ? undefined
          : prepareTargetEquineExpressionAdmission(cue),
    }),
  );
  const turning: (t: number) => IHeadWindow | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(
      heads.map(
        (cue: Heading, index: number): IHeadWindow => ({
          start: cue.from,
          end: cue.to,
          index,
        }),
      ),
    );

  /**
   * The layered sample at a film second.
   */
  function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
    const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
    const channels: IEquineExpressionPoseChannels = {
      ears: {},
      jaw: 0,
      lip: 0,
      roll: 0,
      tail: { raise: 0, swing: 0 },
    };
    // A head cue holds the seconds strictly inside both of its ends.
    const window: IHeadWindow | undefined = turning(t);
    const index: number =
      window !== undefined && t > window.start ? window.index : -1;
    const heading: IAim | undefined = aimed[index];
    for (const each of channelsOf) {
      const cue: Held = each.cue;
      const share: number = each.envelope(t);
      if (share === 0) continue;
      if (
        cue.kind === "attend" ||
        cue.kind === "reach" ||
        cue.kind === "carriage"
      )
        continue;
      else if (cue.kind === "ear")
        channels.ears[cue.side] = {
          direction: each.ear!,
          share,
        };
      else if (cue.kind === "jaw")
        channels.jaw +=
          share *
          (cue.action === "open"
            ? EQUINE_EXPRESSION_CONSTANTS_OPEN_DEGREES
            : cue.action === "yawn"
              ? EQUINE_EXPRESSION_CONSTANTS_YAWN_DEGREES
              : (EQUINE_EXPRESSION_CONSTANTS_CHEW_DEGREES / 2) *
                (1 -
                  Math.cos(
                    2 *
                      Math.PI *
                      EQUINE_EXPRESSION_CONSTANTS_CHEW_HZ *
                      (t - cue.from),
                  )));
      else if (cue.kind === "lip") {
        if (cue.action === "curl")
          channels.lip = share * EQUINE_EXPRESSION_CONSTANTS_CURL_DEGREES;
        else channels.jaw += share * EQUINE_EXPRESSION_CONSTANTS_SLACK_DEGREES;
      } else if (cue.kind === "shake")
        channels.roll =
          share *
          EQUINE_EXPRESSION_CONSTANTS_SHAKE.degrees *
          Math.sin(
            2 *
              Math.PI *
              EQUINE_EXPRESSION_CONSTANTS_SHAKE.hertz *
              (t - cue.from),
          );
      else
        channels.tail = {
          raise: share * each.raise!,
          swing:
            cue.carriage === "swish"
              ? share *
                EQUINE_EXPRESSION_CONSTANTS_SWISH.degrees *
                Math.sin(
                  2 *
                    Math.PI *
                    EQUINE_EXPRESSION_CONSTANTS_SWISH.hertz *
                    (t - cue.from),
                )
              : 0,
        };
    }
    if (
      heading === undefined &&
      channels.jaw === 0 &&
      channels.lip === 0 &&
      channels.roll === 0 &&
      channels.tail.raise === 0 &&
      channels.tail.swing === 0 &&
      Object.keys(channels.ears).length === 0
    )
      return base;
    const current: readonly IAutoMovieTransform[] = framesOf(base.archetype);
    const target: IAutoMovieVector3 | undefined = heading?.aim === undefined
      ? undefined
      : localEquineExpressionAdmission(base, heading.aim(t));
    if (heading !== undefined)
      channels.head = {
        turn: trajectory(base, barsOf(current), target, index, t),
        share: 1,
      };
    const posed: AutoMovieArchetypeRide.IPose<Id, D> =
      pose(base, current, channels);
    if (heading?.cue.kind === "reach") clearReach!(posed.archetype, target!);
    return { ...posed, trajectory: base.trajectory };
  }

  /**
   * The head channel's turns at a second: the active cue's full turns, eased
   * in along a trajectory from rest, or from an adjacent cue's turns that it
   * takes over, and eased out to rest unless an adjacent cue takes over; a
   * reach around another body plans its trajectory around it
   * (`EquineHeadTrajectory`).
   */
  function trajectory(
    base: AutoMovieArchetypeRide.ISample<Id, D>,
    bars: IEquineHeadReachBars,
    target: IAutoMovieVector3 | undefined,
    index: number,
    t: number,
  ): IEquineHeadReachTurn {
    const aim: IAim = aimed[index]!;
    const cue: Heading = aim.cue;
    const before: IAim | undefined = aimed[index - 1];
    const after: IAim | undefined = aimed[index + 1];
    const rising: number = (t - cue.from) / cue.ease;
    const falling: number =
      after !== undefined && after.cue.from === cue.to
        ? Infinity
        : (cue.to - t) / cue.ease;
    const goal: IEquineHeadReachTurn = turn(bars, cue, target);
    if (rising >= 1 && falling >= 1) return goal;
    const start: IEquineHeadReachTurn =
      rising < falling && before !== undefined && before.cue.to === cue.from
        ? turn(
            bars,
            before.cue,
            before.aim === undefined
              ? undefined
              : localEquineExpressionAdmission(base, before.aim(t)),
          )
        : still;
    const share: number = jerk.share(
      Math.max(0, Math.min(1, rising, falling)),
    );
    const path: EquineHeadTrajectoryTurnReader =
      cue.kind === "reach" && cue.around !== undefined
        ? planEquineHeadTrajectory(
            bars,
            radii,
            start,
            goal,
            obstacles(base, cue.around.at(t)),
          )
        : prepareLegEquineHeadTrajectory(start, goal);
    return path(share);
  }

  /**
   * The current neck and head bars.
   */
  function barsOf(
    current: readonly (IAutoMovieTransform | undefined)[],
  ): IEquineHeadReachBars {
    const neck: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck]!;
    const poll: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!;
    return {
      root: neck.translation,
      neck: neck.rotation,
      poll: poll.translation,
      head: poll.rotation,
      muzzle,
      body: AutoMovieEngineQuaternion.multiply(
        current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!.rotation,
        inverseTrunk,
      ),
    };
  }

  /**
   * Another body's bars in this sample's model space.
   */
  function obstacles(
    base: AutoMovieArchetypeRide.ISample<Id, D>,
    other: AutoMovieArchetypeRide.IPose<string, string>,
  ): IEquineHeadTrajectoryObstacle[] {
    return other.archetype.parts.flatMap(
      (part: IAutoMovieModelPart): IEquineHeadTrajectoryObstacle[] => {
        const barrel: IQuadrupedBarrelBar | undefined =
          other.archetype.record?.kind === "quadruped"
            ? findQuadrupedBarrel(other.archetype, part.id)
            : undefined;
        if (barrel !== undefined) {
          const inverse: IAutoMovieTransform["rotation"] =
            AutoMovieEngineQuaternion.inverse(base.placement.rotation);
          const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
            other.placement,
            barrel.frame,
          );
          return [
            {
              kind: "solid",
              id: part.id,
              shape: {
                id: part.id,
                material: "obstacle",
                kind: "hull",
                points: pointsQuadrupedBarrel(barrel.section, barrel.length),
                transform: {
                  position: localEquineExpressionAdmission(
                    base,
                    world.translation,
                  ),
                  rotation: AutoMovieEngineQuaternion.multiply(
                    inverse,
                    world.rotation,
                  ),
                },
              },
            },
          ];
        }
        const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
        if (
          part.transform === null ||
          geometry.type !== "primitive" ||
          (geometry.shape.type !== "capsule" &&
            geometry.shape.type !== "cylinder")
        )
          return [];
        const half: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, {
            x: 0,
            y: geometry.shape.height / 2,
            z: 0,
          });
        function end(sign: number): IAutoMovieVector3 {
          return localEquineExpressionAdmission(
            base,
            AutoMovieArchetypeFrame.point(
              other.placement,
              AutoMovieEngineVector3.addScaled(
                part.transform!.translation,
                half,
                sign,
              ),
            ),
          );
        }
        return [
          {
            kind: "bar",
            id: part.id,
            from: end(-1),
            to: end(1),
            radius: geometry.shape.radius,
          },
        ];
      },
    );
  }

  /**
   * The full turns of a head-channel cue at a second.
   */
  function turn(
    bars: IEquineHeadReachBars,
    cue: Heading,
    target: IAutoMovieVector3 | undefined,
  ): IEquineHeadReachTurn {
    if (cue.kind === "carriage")
      return pitchedEquineHeadReach(
        bars,
        ...EQUINE_EXPRESSION_CONSTANTS_CARRIAGES[cue.carriage],
      );
    if (cue.kind === "attend") return faceEquineHeadReach(bars, target!);
    return reachEquineHeadReach(
      bars,
      target!,
      cue.gap,
      animal.archetype,
      cue.act === "suckle",
    );
  }

  // A fixed target is solved where it is first fully held, so an unreachable one refuses at admission.
  for (const cue of held)
    if (cue.kind === "reach" && cue.target.kind === "point")
      at(cue.from + cue.ease);

  const marks: AutoMovieArchetypeEquineExpressionCue.IMark[] = cues
    .filter(
      (
        cue: AutoMovieArchetypeEquineExpressionCue.Cue,
      ): cue is AutoMovieArchetypeEquineExpressionCue.IVocalize =>
        cue.kind === "vocalize",
    )
    .map(
      (
        cue: AutoMovieArchetypeEquineExpressionCue.IVocalize,
      ): AutoMovieArchetypeEquineExpressionCue.IMark => ({
        call: cue.call,
        time: cue.at,
        label: `vocal:${cue.call}`,
      }),
    )
    .sort(
      (
        p: AutoMovieArchetypeEquineExpressionCue.IMark,
        q: AutoMovieArchetypeEquineExpressionCue.IMark,
      ): number => p.time - q.time,
    );
  const instants: Instant[] = [
    ...ride.instants,
    ...marks.map(
      (mark: AutoMovieArchetypeEquineExpressionCue.IMark): Instant => ({
        time: mark.time,
        label: mark.label,
      }),
    ),
    ...cues.flatMap(
      (cue: AutoMovieArchetypeEquineExpressionCue.Cue): Instant[] =>
        cue.kind === "twitch"
          ? [{ time: cue.at, label: `twitch:${cue.region}` }]
          : [],
    ),
    ...held.flatMap((cue: Held): Instant[] =>
      cue.kind === "reach"
        ? [
            { time: cue.from + cue.ease, label: `${cue.act}On` },
            { time: cue.to - cue.ease, label: `${cue.act}Off` },
          ]
        : [],
    ),
  ].sort((p: Instant, q: Instant): number => p.time - q.time);
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants,
    marks,
    at,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}

/**
   * A held cue with its envelope and its authored carriage, resolved once.
   */
interface IChannel {
  cue: Held;
  envelope: (t: number) => number;
  ear: IAutoMovieVector3 | undefined;
  raise: number | undefined;
}

/**
   * A head cue with the reader of its target, when it faces one.
   */
interface IAim {
  cue: Heading;
  aim: ((t: number) => IAutoMovieVector3) | undefined;
}

/**
   * A head cue's window and its place in the time-ordered head cues.
   */
interface IHeadWindow extends AutoMovieEngineKeyframeSearch.IInterval {
  index: number;
}

type Held = EquineExpressionConstantsHeld;

type Heading = EquineExpressionConstantsHeading;

type Instant = EquineExpressionConstantsInstant;
