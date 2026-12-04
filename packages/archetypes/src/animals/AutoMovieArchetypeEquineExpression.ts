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

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineExpressionCue } from "./AutoMovieArchetypeEquineExpressionCue";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedSkeleton } from "./AutoMovieArchetypeQuadrupedSkeleton";
import * as EquineExpressionAdmission from "../internal/equine-body-placement/EquineExpressionAdmission";
import * as EquineExpressionConstants from "../internal/equine-animation-data/EquineExpressionConstants";
import * as EquineExpressionPose from "../internal/equine-body-placement/EquineExpressionPose";
import * as EquineHeadReach from "../internal/equine-body-placement/EquineHeadReach";
import * as EquineHeadTrajectory from "../internal/equine-body-placement/EquineHeadTrajectory";
import { prepareEquineHeadClearance } from "../internal/equine-body-placement/prepareEquineHeadClearance";
import * as QuadrupedBarrel from "../internal/quadruped-anatomy/QuadrupedBarrel";
import { prepareQuadrupedFrames } from "../internal/quadruped-placement/prepareQuadrupedFrames";

/**
 * An equid's expression layer over any of its rides: attention, muzzle reaches
 * for sniffing, greeting, feeding, drinking, rubbing and grooming, held head
 * carriages (doze, flehmen, yawn), each ear, the jaw, the lips, a neck shake
 * and the tail, and vocal and skin-twitch marks.
 *
 * The layer is a pose layer in the motion skill's sense: it samples the base
 * ride and re-poses only the neck and head, the ears, the jaw and the tail
 * through the animal's rig, so the base's stride, hooves, trunk, tack and
 * contacts are kept exactly and its timing and instants are kept. Each held cue
 * blends in and out on a minimum-jerk share over its `ease`; outside every cue
 * a sample is the base ride's own. On the head channel a cue that starts where
 * the one before it ends blends from that cue's turns rather than from rest,
 * and the one before holds until it hands over; a reach given another body to
 * go around plans its neck and head trajectory around that body's bars, refusing
 * when none clears. A muzzle reach solves the neck and head in closed form, a
 * suckling foal's with its poll bent down so it reaches up under the belly, its
 * head first dipped low and then raised to the udder, against the target read
 * at that sample, in the horse's current frame, so a moving partner is tracked;
 * a target out of reach, or one the head or neck could only reach through a
 * forelimb, is refused. A carriage pitches the neck and head by authored
 * angles; a curled upper lip turns about its root and a slack lower lip drops
 * the jaw a little; a shake rolls the neck about its own bar. Each vocalization
 * adds exactly one mark, `vocal:<call>`, to the instants and to `marks`, and
 * each skin twitch one instant `twitch:<region>`; each reach adds `<act>On` and
 * `<act>Off` where it is fully held.
 */
export namespace AutoMovieArchetypeEquineExpression {
  /**
   * The layered ride: the base ride's plan and duration, its instants with the
   * cues' added, and its vocal marks.
   */
  export interface IRide<
    Id extends string,
    D extends string,
  > extends AutoMovieArchetypeRide.IRide<Id, D> {
    /** The vocal marks, in time order. */
    marks: readonly AutoMovieArchetypeEquineExpressionCue.IMark[];
  }

  /**
   * Layer cues over an equid's ride.
   *
   * @param animal The equid at rest, as its producer built it: the rest frames
   *   the ears' and jaw's carriages are read in.
   * @param ride Any ride of that equid.
   * @param cues The cues.
   * @returns The layered ride.
   * @throws {AutoMovieArchetypeRefusal} For a non-equid, a malformed window,
   *   cues overlapping on one channel, a clearance that contradicts its act, or
   *   a fixed target out of reach where it is first fully held; a tracked
   *   target out of reach refuses at the sample that reads it.
   */
  export function layer<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
    cues: readonly AutoMovieArchetypeEquineExpressionCue.Cue[],
  ): IRide<Id, D> {
    const species: AutoMovieArchetypeQuadruped.ISpecies =
      AutoMovieArchetypeQuadruped.species(animal);
    if (species.nodding !== AutoMovieArchetypeQuadruped.BRIDLED)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: animal.archetype,
        axis: "animal",
        value: animal.archetype,
        feasible: null,
        reason: `a ${animal.archetype} has no equid's bridled head`,
        fix: "Layer equine expression over a horse, pony, donkey or mule.",
      });
    const held: readonly Held[] = EquineExpressionAdmission.admit(
      animal.archetype,
      cues,
    );
    const framesOf: ReturnType<typeof prepareQuadrupedFrames> =
      prepareQuadrupedFrames(animal, AutoMovieArchetypeQuadrupedSkeleton.BONES);
    const rest: readonly IAutoMovieTransform[] = framesOf(animal);
    const prepared: EquineExpressionPose.IPrepared =
      EquineExpressionPose.prepare(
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
    const radii: EquineHeadTrajectory.IRadii = {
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
    const pose: ReturnType<typeof EquineExpressionPose.preparePose> =
      EquineExpressionPose.preparePose(prepared);
    const inverseTrunk: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(prepared.trunk);
    const still: EquineHeadReach.ITurn = EquineHeadTrajectory.rest();

    // Each cue's envelope and its authored carriage, resolved once.
    const channelsOf: readonly IChannel[] = held.map(
      (cue: Held): IChannel => ({
        cue,
        envelope: EquineExpressionAdmission.prepareEnvelope(cue),
        ear:
          cue.kind === "ear"
            ? EquineExpressionConstants.EARS[cue.carriage]
            : undefined,
        raise:
          cue.kind === "tail"
            ? EquineExpressionConstants.TAILS[cue.carriage]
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
            : EquineExpressionAdmission.prepareTarget(cue),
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

    /*
     * The layered sample at a film second.
     */
    function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
      const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
      const channels: EquineExpressionPose.IChannels = {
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
              ? EquineExpressionConstants.OPEN_DEGREES
              : cue.action === "yawn"
                ? EquineExpressionConstants.YAWN_DEGREES
                : (EquineExpressionConstants.CHEW_DEGREES / 2) *
                  (1 -
                    Math.cos(
                      2 *
                        Math.PI *
                        EquineExpressionConstants.CHEW_HZ *
                        (t - cue.from),
                    )));
        else if (cue.kind === "lip") {
          if (cue.action === "curl")
            channels.lip = share * EquineExpressionConstants.CURL_DEGREES;
          else channels.jaw += share * EquineExpressionConstants.SLACK_DEGREES;
        } else if (cue.kind === "shake")
          channels.roll =
            share *
            EquineExpressionConstants.SHAKE.degrees *
            Math.sin(
              2 *
                Math.PI *
                EquineExpressionConstants.SHAKE.hertz *
                (t - cue.from),
            );
        else
          channels.tail = {
            raise: share * each.raise!,
            swing:
              cue.carriage === "swish"
                ? share *
                  EquineExpressionConstants.SWISH.degrees *
                  Math.sin(
                    2 *
                      Math.PI *
                      EquineExpressionConstants.SWISH.hertz *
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
        : EquineExpressionAdmission.local(base, heading.aim(t));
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

    /*
     * The head channel's turns at a second: the active cue's full turns, eased
     * in along a trajectory from rest, or from an adjacent cue's turns that it
     * takes over, and eased out to rest unless an adjacent cue takes over; a
     * reach around another body plans its trajectory around it
     * (`EquineHeadTrajectory`).
     */
    function trajectory(
      base: AutoMovieArchetypeRide.ISample<Id, D>,
      bars: EquineHeadReach.IBars,
      target: IAutoMovieVector3 | undefined,
      index: number,
      t: number,
    ): EquineHeadReach.ITurn {
      const aim: IAim = aimed[index]!;
      const cue: Heading = aim.cue;
      const before: IAim | undefined = aimed[index - 1];
      const after: IAim | undefined = aimed[index + 1];
      const rising: number = (t - cue.from) / cue.ease;
      const falling: number =
        after !== undefined && after.cue.from === cue.to
          ? Infinity
          : (cue.to - t) / cue.ease;
      const goal: EquineHeadReach.ITurn = turn(bars, cue, target);
      if (rising >= 1 && falling >= 1) return goal;
      const start: EquineHeadReach.ITurn =
        rising < falling && before !== undefined && before.cue.to === cue.from
          ? turn(
              bars,
              before.cue,
              before.aim === undefined
                ? undefined
                : EquineExpressionAdmission.local(base, before.aim(t)),
            )
          : still;
      const share: number = jerk.share(
        Math.max(0, Math.min(1, rising, falling)),
      );
      const path: EquineHeadTrajectory.TurnReader =
        cue.kind === "reach" && cue.around !== undefined
          ? EquineHeadTrajectory.plan(
              bars,
              radii,
              start,
              goal,
              obstacles(base, cue.around.at(t)),
            )
          : EquineHeadTrajectory.prepareLeg(start, goal);
      return path(share);
    }

    /*
     * The current neck and head bars.
     */
    function barsOf(
      current: readonly (IAutoMovieTransform | undefined)[],
    ): EquineHeadReach.IBars {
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

    /*
     * Another body's bars in this sample's model space.
     */
    function obstacles(
      base: AutoMovieArchetypeRide.ISample<Id, D>,
      other: AutoMovieArchetypeRide.IPose<string, string>,
    ): EquineHeadTrajectory.IObstacle[] {
      return other.archetype.parts.flatMap(
        (part: IAutoMovieModelPart): EquineHeadTrajectory.IObstacle[] => {
          const barrel: QuadrupedBarrel.IBar | undefined =
            other.archetype.record?.kind === "quadruped"
              ? QuadrupedBarrel.find(other.archetype, part.id)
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
                  points: QuadrupedBarrel.points(barrel.section, barrel.length),
                  transform: {
                    position: EquineExpressionAdmission.local(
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
            return EquineExpressionAdmission.local(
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

    /*
     * The full turns of a head-channel cue at a second.
     */
    function turn(
      bars: EquineHeadReach.IBars,
      cue: Heading,
      target: IAutoMovieVector3 | undefined,
    ): EquineHeadReach.ITurn {
      if (cue.kind === "carriage")
        return EquineHeadReach.pitched(
          bars,
          ...EquineExpressionConstants.CARRIAGES[cue.carriage],
        );
      if (cue.kind === "attend") return EquineHeadReach.face(bars, target!);
      return EquineHeadReach.reach(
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

  /*
   * A held cue with its envelope and its authored carriage, resolved once.
   */
  interface IChannel {
    cue: Held;
    envelope: (t: number) => number;
    ear: IAutoMovieVector3 | undefined;
    raise: number | undefined;
  }

  /*
   * A head cue with the reader of its target, when it faces one.
   */
  interface IAim {
    cue: Heading;
    aim: ((t: number) => IAutoMovieVector3) | undefined;
  }

  /*
   * A head cue's window and its place in the time-ordered head cues.
   */
  interface IHeadWindow extends AutoMovieEngineKeyframeSearch.IInterval {
    index: number;
  }
}
type Held = EquineExpressionConstants.Held;
type Heading = EquineExpressionConstants.Heading;

type Instant = EquineExpressionConstants.Instant;
