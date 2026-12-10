import type {
  IAutoMovieCamera,
  IAutoMovieCompiledShotSource,
  IAutoMovieFootfall,
  IAutoMovieLowerFilmSoundEvents,
  IAutoMovieModel,
  IAutoMoviePreparedSpace,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSampledChannel,
  IAutoMovieShotEventContract,
} from "@automovie/interface";

import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { prepareResolveCameraAt } from "../camera-moves/prepareResolveCameraAt";
import { deriveProductionSoundContact } from "../contact-foley/deriveProductionSoundContact";
import { prepareDeriveProductionSoundFootfall } from "../contact-foley/prepareDeriveProductionSoundFootfall";
import type { ISampleClipSequence } from "../keyframes/clip-playback/ISampleClipSequence";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import type { ISoundSubjectSample } from "../spatial-sound/ISoundSubjectSample";
import { prepareSampleSoundSubject } from "../spatial-sound/prepareSampleSoundSubject";
import type { IReadSoundOccurrence } from "./IReadSoundOccurrence";
import type { IShotSoundSource } from "./IShotSoundSource";
import type { ISoundOccurrence } from "./ISoundOccurrence";
import { resolveSourceMass } from "./resolveSourceMass";

/**
 * Prepare a shot's audible occurrences once: each realized event sample with
 * its declared kind and subjects, and each recorded footfall as a contact of
 * the foot with the surface under it.
 *
 * An occurrence derives its source mass and contact only when read.
 *
 * @throws When the shot's camera is missing, or a sample names an event the
 *   contract does not declare.
 */
export function prepareShotSoundSource(
  shot: string,
  declared: IAutoMovieLowerFilmSoundEvents.IShot,
  modelSize: (model: IAutoMovieModel) => number | null,
): IShotSoundSource {
  const compiled: IAutoMovieCompiledShotSource = declared.compiled;
  const camera: IAutoMovieCamera | undefined = compiled.scene.cameras.find(
    (candidate: IAutoMovieCamera): boolean =>
      candidate.id === compiled.shot.camera,
  );
  if (camera === undefined)
    throw new Error(
      `Sound lowering cannot find shot "${shot}" camera "${compiled.shot.camera}".`,
    );
  const objects: ISampleClipSequence = prepareSampleClipSequence(
    compiled.shot.objectMotions,
  );
  const readers: Map<string, ReturnType<typeof prepareSampleSoundSubject>> =
    new Map();
  function reader(
    subject: string,
  ): ReturnType<typeof prepareSampleSoundSubject> {
    let read: ReturnType<typeof prepareSampleSoundSubject> | undefined =
      readers.get(subject);
    if (read === undefined) {
      read = prepareSampleSoundSubject(compiled, subject, objects.keys);
      readers.set(subject, read);
    }
    return read;
  }

  const occurrences: ISoundOccurrence[] = compiled.eventSamples.map(
    (
      sample: IAutoMovieCompiledShotSource["eventSamples"][number],
    ): ISoundOccurrence => {
      const event: IAutoMovieShotEventContract | undefined =
        declared.contract.events.find(
          (candidate: IAutoMovieShotEventContract): boolean =>
            candidate.id === sample.id,
        );
      if (event === undefined)
        throw new Error(
          `Compiled shot "${shot}" sampled undeclared event "${sample.id}".`,
        );
      const subjects: ReturnType<typeof prepareSampleSoundSubject>[] =
        event.subjects.map(reader);
      return {
        id: event.id,
        kind: event.kind,
        time: sample.time,
        read: (): IReadSoundOccurrence => {
          const channels: readonly (IAutoMovieSampledChannel | undefined)[] =
            objects.sample(sample.time);
          const current: (ISoundSubjectSample | undefined)[] = subjects.map(
            (
              read: ReturnType<typeof prepareSampleSoundSubject>,
            ): ISoundSubjectSample | undefined => read(sample.time, channels),
          );
          return {
            mass: resolveSourceMass(compiled, event.subjects, current),
            ...(event.kind === "contact"
              ? {
                  contact: (): IAutoMovieProductionSoundEvent.IContact =>
                    deriveProductionSoundContact(
                      compiled,
                      event,
                      sample.time,
                      modelSize,
                      objects,
                      subjects,
                      current,
                    ),
                }
              : {}),
          };
        },
      };
    },
  );

  const footfalls: readonly IAutoMovieFootfall[] =
    compiled.shot.footfalls ?? [];
  if (footfalls.length !== 0) {
    // One prepared space serves every footfall of the shot.
    const space: IAutoMovieCompiledShotSource["scene"]["space"] =
      compiled.scene.space;
    const prepared: IAutoMoviePreparedSpace | null =
      space === undefined || space === null
        ? null
        : AutoMovieEngineSpace.prepareSpace(space);
    const contact: (
      footfall: IAutoMovieFootfall,
    ) => IAutoMovieProductionSoundEvent.IContact =
      prepareDeriveProductionSoundFootfall(compiled, prepared);
    for (const footfall of footfalls)
      occurrences.push({
        id: footfall.id,
        kind: "contact",
        time: footfall.time,
        read: (): IReadSoundOccurrence => ({
          mass: { centroid: footfall.point, count: 1, variance: 0 },
          contact: (): IAutoMovieProductionSoundEvent.IContact =>
            contact(footfall),
        }),
      });
  }

  return {
    occurrences,
    listenerAt: prepareResolveCameraAt(
      camera.transform,
      compiled.shot.cameraMotion,
      camera.id,
    ),
  };
}
