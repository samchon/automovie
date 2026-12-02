import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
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
import { EquineExpressionAdmission } from "./equine/EquineExpressionAdmission";
import { EquineExpressionPose } from "./equine/EquineExpressionPose";
import { EquineHeadTrajectory } from "./equine/EquineHeadTrajectory";
import { EquineHeadReach } from "./equine/EquineHeadReach";

/**
 * A dog's cued attention over any of its rides: the neck and head turn to face
 * a scripted target and return while keeping the base ride's stride, paws and
 * trunk. A fitted collar and lead turn with the neck, carrying the lead's grasp
 * on its displayed rod.
 *
 * Each cue is a film window. The head blends in and out over its `ease` on a
 * minimum-jerk share and the neck shares the head's yaw, keeping both bars'
 * elevations. Outside every cue a sample is the base ride's own, so an authored
 * no response is the ride with no cue. Settle the dog with
 * `AutoMovieArchetypeQuadrupedRest.plan` and layer attention over that clip to
 * look while resting.
 */
export namespace AutoMovieArchetypeCanineAttention {
  /** Turn the neck and head to face a target over one window. */
  export interface IAttend {
    /** Film second the turn begins to blend in. */
    from: number;

    /** Film second the head is back at the base ride's carriage. */
    to: number;

    /** Seconds the blend in, and again the blend out, take. */
    ease: number;

    /** What the dog attends to: a fixed point or a moving one, metres. */
    target: AutoMovieArchetypeEquineExpressionCue.Target;
  }

  /**
   * Layer attention cues over a dog's ride.
   *
   * @param dog The dog as its producer built it, at rest.
   * @param ride Any ride of that dog: a gait, a rest cycle or a hold.
   * @param cues The attention windows in any order. Their windows may not
   *   overlap, and each `ease` is at most half its window.
   * @returns The layered ride, with `attendOn` and `attendOff` instants where
   *   each turn is fully held.
   * @throws {AutoMovieArchetypeRefusal} For an animal other than a dog, an
   *   empty or reversed window, an ease longer than half its window, or
   *   overlapping windows.
   */
  export function layer<Id extends string, D extends string>(
    dog: AutoMovieArchetype<Id, D>,
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
    cues: readonly IAttend[],
  ): AutoMovieArchetypeRide.IRide<Id, D> {
    const species: AutoMovieArchetypeQuadruped.ISpecies =
      AutoMovieArchetypeQuadruped.species(dog);
    if (species.archetype !== "dog")
      throw refuse(
        dog,
        "animal",
        dog.archetype,
        "Layer canine attention over a dog.",
      );
    const sorted: IAttend[] = [...cues].sort(
      (p: IAttend, q: IAttend): number => p.from - q.from,
    );
    sorted.forEach((cue: IAttend, index: number): void => {
      if (
        cue.to <= cue.from ||
        cue.ease <= 0 ||
        2 * cue.ease > cue.to - cue.from
      )
        throw refuse(
          dog,
          "cues",
          index,
          "Give each attention window a positive length and an ease of at most half of it.",
        );
      const next: IAttend | undefined = sorted[index + 1];
      if (next !== undefined && next.from < cue.to)
        throw refuse(
          dog,
          "cues",
          index,
          "End one attention window before the next one begins.",
        );
    });
    if (sorted.length === 0) return ride;

    const rigOf: ReturnType<typeof AutoMovieArchetypeQuadrupedSkeleton.prepareOf> =
      AutoMovieArchetypeQuadrupedSkeleton.prepareOf(dog);
    const rest: readonly (IAutoMovieTransform | undefined)[] =
      AutoMovieEngineKinematics.prepareArticulatedRig(
        rigOf(dog),
      )
        .demand()
        .read();
    const prepared: EquineExpressionPose.IPrepared =
      EquineExpressionPose.prepare(
        dog,
        species.nodding,
        species.noddingContacts ?? [],
        rest,
      );
    const pose: ReturnType<typeof EquineExpressionPose.preparePose> =
      EquineExpressionPose.preparePose(prepared);
    const inverseTrunk: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(prepared.trunk);
    const still: EquineHeadReach.ITurn = EquineHeadTrajectory.rest();
    const windows: readonly IWindow[] = sorted.map(
      (cue: IAttend): IWindow => ({
        start: cue.from,
        end: cue.to,
        cue,
        aim: EquineExpressionAdmission.prepareTarget(cue),
      }),
    );
    const find: (t: number) => IWindow | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(windows);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();

    function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
      const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
      // A window holds the seconds strictly inside both of its ends.
      const hit: IWindow | undefined = find(t);
      if (hit === undefined || t <= hit.start) return base;
      const cue: IAttend = hit.cue;
      const current: readonly (IAutoMovieTransform | undefined)[] =
        AutoMovieEngineKinematics.prepareArticulatedRig(
          rigOf(base.archetype),
        )
          .demand()
          .read();
      const ratio: number = share(
        Math.min(1, (t - cue.from) / cue.ease, (cue.to - t) / cue.ease),
      );
      const goal: EquineHeadReach.ITurn = EquineHeadReach.face(
        bars(current),
        EquineExpressionAdmission.local(base, hit.aim(t)),
      );
      const posed: AutoMovieArchetypeRide.IPose<Id, D> = pose(base, current, {
        head: {
          turn: EquineHeadTrajectory.shown(
            { direct: true, via: still },
            still,
            goal,
            ratio,
          ),
          share: 1,
        },
        ears: {},
        jaw: 0,
        lip: 0,
        roll: 0,
        tail: { raise: 0, swing: 0 },
      });
      return { ...posed, trajectory: base.trajectory };
    }

    // The neck and head bars of the current sample; the dog's muzzle length
    // does not enter a facing turn.
    function bars(
      current: readonly (IAutoMovieTransform | undefined)[],
    ): EquineHeadReach.IBars {
      const neck: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck]!;
      const poll: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!;
      return {
        root: neck.translation,
        neck: neck.rotation,
        poll: poll.translation,
        head: poll.rotation,
        muzzle: 0,
        body: AutoMovieEngineQuaternion.multiply(
          current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!.rotation,
          inverseTrunk,
        ),
      };
    }

    const instants: ILayerInstant[] = [
      ...ride.instants,
      ...sorted.flatMap(
        (cue: IAttend): { seconds: number; label: string }[] => [
          { seconds: cue.from + cue.ease, label: "attendOn" },
          { seconds: cue.to - cue.ease, label: "attendOff" },
        ],
      ),
    ].sort(
      (
        p: { seconds: number; label: string },
        q: { seconds: number; label: string },
      ): number => p.seconds - q.seconds,
    );
    return {
      plan: ride.plan,
      duration: ride.duration,
      instants,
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

  interface IWindow extends AutoMovieEngineKeyframeSearch.IInterval {
    cue: IAttend;
    aim: (t: number) => IAutoMovieVector3;
  }

  interface ILayerInstant {
    seconds: number;
    label: string;
  }
}

function refuse(
  dog: AutoMovieArchetype<string, string>,
  axis: string,
  value: string | number,
  fix: string,
): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: dog.archetype,
    axis,
    value,
    feasible: null,
    reason: `canine attention cannot use this ${axis}`,
    fix,
  });
}
