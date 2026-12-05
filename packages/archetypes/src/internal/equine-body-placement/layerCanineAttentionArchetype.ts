import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { prepareTargetEquineExpressionAdmission } from "./prepareTargetEquineExpressionAdmission";
import { localEquineExpressionAdmission } from "./localEquineExpressionAdmission";
import type { IEquineExpressionPosePrepared } from "./IEquineExpressionPosePrepared";
import { prepareEquineExpressionPose } from "./prepareEquineExpressionPose";
import { preparePoseEquineExpressionPose } from "./preparePoseEquineExpressionPose";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { faceEquineHeadReach } from "./faceEquineHeadReach";
import { restEquineHeadTrajectory as equineHeadTrajectoryRest } from "./restEquineHeadTrajectory";
import { prepareLegEquineHeadTrajectory } from "./prepareLegEquineHeadTrajectory";
import { prepareQuadrupedFrames } from "../quadruped-placement/prepareQuadrupedFrames";
import type { AutoMovieArchetypeCanineAttention } from "../../animals/AutoMovieArchetypeCanineAttention";

/** Layer attention cues over a dog's ride. */
export function layerCanineAttentionArchetype<Id extends string, D extends string>(
  dog: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  cues: readonly AutoMovieArchetypeCanineAttention.IAttend[],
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
  const sorted: AutoMovieArchetypeCanineAttention.IAttend[] = [...cues].sort(
    (p: AutoMovieArchetypeCanineAttention.IAttend, q: AutoMovieArchetypeCanineAttention.IAttend): number => p.from - q.from,
  );
  sorted.forEach((cue: AutoMovieArchetypeCanineAttention.IAttend, index: number): void => {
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
    const next: AutoMovieArchetypeCanineAttention.IAttend | undefined = sorted[index + 1];
    if (next !== undefined && next.from < cue.to)
      throw refuse(
        dog,
        "cues",
        index,
        "End one attention window before the next one begins.",
      );
  });
  if (sorted.length === 0) return ride;

  const framesOf: ReturnType<typeof prepareQuadrupedFrames> =
    prepareQuadrupedFrames(dog, AutoMovieArchetypeQuadrupedSkeleton.BONES);
  const rest: readonly IAutoMovieTransform[] = framesOf(dog);
  const prepared: IEquineExpressionPosePrepared =
    prepareEquineExpressionPose(
      dog,
      species.nodding,
      species.noddingContacts ?? [],
      rest,
    );
  const pose: ReturnType<typeof preparePoseEquineExpressionPose> =
    preparePoseEquineExpressionPose(prepared);
  const inverseTrunk: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(prepared.trunk);
  const still: IEquineHeadReachTurn = equineHeadTrajectoryRest();
  const windows: readonly IWindow[] = sorted.map(
    (cue: AutoMovieArchetypeCanineAttention.IAttend): IWindow => ({
      start: cue.from,
      end: cue.to,
      cue,
      aim: prepareTargetEquineExpressionAdmission(cue),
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
    const cue: AutoMovieArchetypeCanineAttention.IAttend = hit.cue;
    const current: readonly IAutoMovieTransform[] = framesOf(base.archetype);
    const ratio: number = share(
      Math.min(1, (t - cue.from) / cue.ease, (cue.to - t) / cue.ease),
    );
    const goal: IEquineHeadReachTurn = faceEquineHeadReach(
      bars(current),
      localEquineExpressionAdmission(base, hit.aim(t)),
    );
    const posed: AutoMovieArchetypeRide.IPose<Id, D> = pose(base, current, {
      head: {
        turn: prepareLegEquineHeadTrajectory(still, goal)(ratio),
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
  ): IEquineHeadReachBars {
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
      (cue: AutoMovieArchetypeCanineAttention.IAttend): { time: number; label: string }[] => [
        { time: cue.from + cue.ease, label: "attendOn" },
        { time: cue.to - cue.ease, label: "attendOff" },
      ],
    ),
  ].sort(
    (
      p: { time: number; label: string },
      q: { time: number; label: string },
    ): number => p.time - q.time,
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
  cue: AutoMovieArchetypeCanineAttention.IAttend;
  aim: (t: number) => IAutoMovieVector3;
}

interface ILayerInstant {
  time: number;
  label: string;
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
