import {
  AutoMovieGeometryVector3,
  type AutoMovieGeometryKeyframesOperations,
} from "@automovie/geometry";
import type {
  AutoMovieAcousticMaterial,
  IAutoMovieCompiledShotSource,
  IAutoMovieModel,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSampledChannel,
  IAutoMovieShotEventContract,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoundSubjectSample } from "../spatial-sound/ISoundSubjectSample";
import type { prepareSampleSoundSubject } from "../spatial-sound/prepareSampleSoundSubject";
import { CONTACT_MODES } from "./CONTACT_MODES";
import type { IContactGap } from "./IContactGap";
import type { IRecordedImpact } from "./IRecordedImpact";
import { VELOCITY_STEP_SECONDS } from "./VELOCITY_STEP_SECONDS";
import { bodyGap } from "./bodyGap";
import { closingSpeed } from "./closingSpeed";
import { recordedImpact } from "./recordedImpact";

const create = AutoMovieGeometryVector3.create;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * The physical quantities of one contact event: each subject's acoustic class
 * and size, and the closing speed at the event's second.
 *
 * A participant's size is the largest edge of its model's rest box
 * (computeModelRestExtent) at the subject's largest absolute scale, the
 * characteristic length its modes scale with; a model the shot does not carry,
 * or one without a vertex, stands at the reference size and is told in `gaps`.
 * So is a contact in which nothing moves, which has the reference speed. The sound plan
 * supplies the rest size of each model and the current samples it already read.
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
  modelSize: (model: IAutoMovieModel) => number | null,
  objects: AutoMovieGeometryKeyframesOperations.ISampleClipSequence,
  readers: readonly ReturnType<typeof prepareSampleSoundSubject>[],
  currentSamples: readonly (ISoundSubjectSample | undefined)[],
  gaps: IContactGap[] = [],
): IAutoMovieProductionSoundEvent.IContact {
  const subjects: readonly string[] = event.subjects;
  const recorded: IRecordedImpact | undefined = recordedImpact(
    compiled.shot.interactions,
    event,
    time,
  );
  const before: number = time - VELOCITY_STEP_SECONDS;
  let earlier: (IAutoMovieSampledChannel | undefined)[] | undefined;
  const participants: IAutoMovieProductionSoundEvent.IContactParticipant[] = [];
  const velocities: IAutoMovieVector3[] = [];
  let moving: boolean = recorded !== undefined;
  let carried: boolean = false;
  for (const [index, subject] of subjects.entries()) {
    const current = currentSamples[index];
    if (current === undefined) continue;
    if (recorded !== undefined && subject === recorded.striker) {
      carried = true;
      velocities.push(recorded.velocity);
    } else {
      earlier ??= objects.sample(before);
      const previous = readers[index]!(before, earlier)!;
      const sampled: boolean = current.moving && previous.moving;
      moving ||= sampled;
      velocities.push(
        sampled
          ? scale(
              subtract(current.centroid, previous.centroid),
              1 / VELOCITY_STEP_SECONDS,
            )
          : create(),
      );
    }
    const model: IAutoMovieModel | undefined = compiled.models.find(
      (candidate: IAutoMovieModel): boolean => candidate.id === current.model,
    );
    const size: number | null = model === undefined ? null : modelSize(model);
    const material: AutoMovieAcousticMaterial = model?.acoustic ?? "soft";
    const gap: IContactGap | null = bodyGap(
      subject,
      model !== undefined,
      size !== null,
      material,
    );
    if (gap) gaps.push(gap);
    participants.push({
      subject,
      material,
      sizeMeters:
        size === null
          ? CONTACT_MODES.referenceSizeMeters
          : size * current.scale,
    });
  }
  if (recorded !== undefined && !carried) velocities.push(recorded.velocity);
  if (!moving) gaps.push({ missing: "speed", subject: null });
  return {
    participants,
    impactSpeed: moving
      ? closingSpeed(velocities)
      : CONTACT_MODES.referenceSpeed,
  };
}
