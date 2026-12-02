import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieInteractionEvent,
  IAutoMovieModel,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSampledChannel,
  IAutoMovieShotEventContract,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AUTOMOVIE_CONTACT_MODES } from "../constants/AUTOMOVIE_CONTACT_MODES";
import { sampleSoundSubject } from "./sampleSoundSubject";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";

/*
 * The physical quantities of one contact event: each subject's acoustic class
 * and size, and the closing speed at the event's second.
 *
 * A participant's size is the largest edge of its model's rest box
 * (computeModelRestExtent) at the subject's largest absolute scale, the
 * characteristic length its modes scale with; a model the shot does not carry,
 * or one without a vertex, stands at the reference size. `extents` memoizes
 * the rest box per model record across one plan, so a model's geometry is
 * realized once however many contacts it takes part in.
 *
 * A participant's velocity is the one the shot recorded when it recorded one:
 * the `velocity` of the striking body (`object`, else `actor`) on the shot's
 * interaction event inside the contract window that is nearest the sampled
 * second and whose striker is a subject. A launch lands, and a hand takes or
 * lets go of what it carries, at velocities their producers solved exactly, so
 * a difference of the baked path could only approximate them. A recorded
 * striker the contract does not name still closes on the participants it does.
 *
 * Every other velocity is the backward difference of the subject's sampled
 * position over the millisecond ending at the event, so it reads the approach
 * into the contact rather than the rebound after it. A subject counts as
 * moving only when the shot samples its motion at both ends of that step; a
 * node whose translation track starts inside it is read as still, because the
 * position before the track's start is the node's rest transform, not its
 * path.
 */
export function deriveProductionSoundContact(
  compiled: IAutoMovieCompiledShotSource,
  event: IAutoMovieShotEventContract,
  time: number,
  extents: Map<IAutoMovieModel, IAutoMovieComputeModelRestExtent.IResult>,
): IAutoMovieProductionSoundEvent.IContact {
  const subjects: readonly string[] = event.subjects;
  const recorded: IAutoMovieInteractionEvent | undefined = recordedImpact(
    compiled,
    event,
    time,
  );
  const striker: string | null =
    recorded === undefined ? null : (recorded.object ?? recorded.actor);
  const before: number = time - VELOCITY_STEP_SECONDS;
  const objects: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence(
      compiled.shot.objectMotions,
    );
  const now: (IAutoMovieSampledChannel | undefined)[] = objects.sample(time);
  const earlier: (IAutoMovieSampledChannel | undefined)[] =
    objects.sample(before);
  const participants: IAutoMovieProductionSoundEvent.IContactParticipant[] = [];
  const velocities: IAutoMovieVector3[] = [];
  let moving: boolean = recorded !== undefined;
  let carried: boolean = false;
  for (const subject of subjects) {
    const current: sampleSoundSubject.ISample | undefined = sampleSoundSubject(
      compiled,
      subject,
      time,
      objects.keys,
      now,
    );
    if (current === undefined) continue;
    if (subject === striker) {
      carried = true;
      velocities.push(recorded!.velocity!);
    } else {
      const previous: sampleSoundSubject.ISample = sampleSoundSubject(
        compiled,
        subject,
        before,
        objects.keys,
        earlier,
      )!;
      const sampled: boolean = current.moving && previous.moving;
      moving ||= sampled;
      velocities.push(
        sampled
          ? AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(
                current.centroid,
                previous.centroid,
              ),
              1 / VELOCITY_STEP_SECONDS,
            )
          : AutoMovieEngineVector3.create(),
      );
    }
    const model: IAutoMovieModel | undefined = compiled.models.find(
      (candidate: IAutoMovieModel): boolean => candidate.id === current.model,
    );
    participants.push({
      subject,
      material: model?.acoustic ?? "soft",
      sizeMeters: participantSize(model, current.scale, extents),
    });
  }
  if (recorded !== undefined && !carried) velocities.push(recorded.velocity!);
  return {
    participants,
    impactSpeed: moving
      ? closingSpeed(velocities)
      : AUTOMOVIE_CONTACT_MODES.referenceSpeed,
  };
}

/*
 * One millisecond: short against any authored approach, long against the
 * binary64 rounding of shot-local seconds.
 */
const VELOCITY_STEP_SECONDS: number = 0.001;

/*
 * The shot's interaction event that records this contact's impact: one with a
 * velocity, inside the contract window, whose striker or struck body is a
 * subject, nearest the sampled second and first in shot order on a tie.
 */
function recordedImpact(
  compiled: IAutoMovieCompiledShotSource,
  event: IAutoMovieShotEventContract,
  time: number,
): IAutoMovieInteractionEvent | undefined {
  let best: IAutoMovieInteractionEvent | undefined;
  for (const candidate of compiled.shot.events ?? []) {
    if (
      candidate.velocity === undefined ||
      candidate.time < event.window.from ||
      candidate.time > event.window.to
    )
      continue;
    const striker: string | null = candidate.object ?? candidate.actor;
    if (
      !event.subjects.some(
        (subject: string): boolean =>
          subject === striker || subject === candidate.target,
      )
    )
      continue;
    if (
      best === undefined ||
      Math.abs(candidate.time - time) < Math.abs(best.time - time)
    )
      best = candidate;
  }
  return best;
}

/*
 * The largest edge of the model's rest box times the drawn scale, or the
 * reference size when there is no box to measure.
 */
function participantSize(
  model: IAutoMovieModel | undefined,
  scale: number,
  extents: Map<IAutoMovieModel, IAutoMovieComputeModelRestExtent.IResult>,
): number {
  if (model === undefined) return AUTOMOVIE_CONTACT_MODES.referenceSizeMeters;
  if (!extents.has(model)) extents.set(model, AutoMovieEngineFraming.computeModelRestExtent(model));
  const extent: IAutoMovieComputeModelRestExtent.IResult = extents.get(model)!;
  return extent === null
    ? AUTOMOVIE_CONTACT_MODES.referenceSizeMeters
    : Math.max(
        extent.max.x - extent.min.x,
        extent.max.y - extent.min.y,
        extent.max.z - extent.min.z,
      ) * scale;
}

/*
 * The largest speed of one participant relative to another, or a lone
 * participant's speed against the still world.
 */
function closingSpeed(velocities: readonly IAutoMovieVector3[]): number {
  if (velocities.length === 1)
    return AutoMovieEngineVector3.length(velocities[0]!);
  let fastest: number = 0;
  for (let i: number = 0; i < velocities.length; ++i)
    for (let j: number = i + 1; j < velocities.length; ++j)
      fastest = Math.max(
        fastest,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(velocities[i]!, velocities[j]!),
        ),
      );
  return fastest;
}
