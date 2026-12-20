import { AutoMovieGeometryCounterRandomOperations } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader, IAutoMovieProductionSoundEvent } from "@automovie/interface";

import type { IEdit } from "../edit-clock/IEdit";
import type { ISpan } from "../edit-clock/ISpan";
import { displayTime } from "../edit-clock/displayTime";
import { frameTime } from "../edit-clock/frameTime";
import type { ISoundMass } from "../sound-planning/ISoundMass";
import { resolveSourceMass } from "../sound-planning/resolveSourceMass";
import { sampleSoundOccurrence } from "../sound-planning/sampleSoundOccurrence";
import type { IShotReader } from "./IShotReader";

export function occurrenceSound(
  reader: IShotReader, edit: IEdit, span: ISpan, id: string, frame: number, time: number, filmSecond: number,
): IAutoMovieProductionSoundEvent | null {
  const binding: typeof reader.binding = reader.binding;
  const event: NonNullable<typeof binding.shot.events>[number] | undefined =
    binding.shot.events?.find((item): boolean => item.id === id);
  const view: ReturnType<typeof reader.read> = reader.read(filmSecond);
  if (!event || !view.success) return null;
  const subjects: ISoundMass[] = [];
  for (const subject of event.subjects) {
    const performer: IAutoMoviePerformanceReader.ISubject | undefined =
      view.value.performance.performers.find((item): boolean => item.id === subject);
    const frame: IAutoMoviePerformanceReader.ISubject["root"] | undefined = performer?.root ??
      view.value.environment?.placements.find((item): boolean => item.id === subject)?.frame;
    if (!frame) return null;
    subjects.push({ centroid: frame.position, count: 1, variance: 0 });
  }
  const path: string = "$input.events";
  const mass: ReturnType<typeof resolveSourceMass> = resolveSourceMass(binding, event.subjects, subjects, path);
  if (!mass.success) return null;
  const result: ReturnType<typeof sampleSoundOccurrence> = sampleSoundOccurrence({
    id, path, kind: event.kind, time, read: () => ({ success: true, value: { mass: mass.value } }),
  }, () => view.value.camera);
  if (!result.success) return null;
  const { emitter, listener, distanceMeters, memberCount, spreadRadiusMeters, densityGain, pan, attenuation } = result.value;
  const index: number = edit.spans.indexOf(span);
  const shot: string = binding.shot.id;
  return { id: `${index}:${shot}:${id}`, shot, event: id, kind: event.kind, frame,
    timeSeconds: displayTime(frameTime(frame, edit.display.rate)), emitter, listener, distanceMeters,
    memberCount, spreadRadiusMeters, densityGain, pan, attenuation,
    seed: AutoMovieGeometryCounterRandomOperations.hashFnv1a32(`${edit.display.id}|${index}|${shot}|${id}|${frame}`),
  };
}
