import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieFilmView,
  IAutoMovieProductionSoundEvent,
  IAutoMovieResult,
  IAutoMovieShotEventContract,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IContactGap } from "../contact-foley/IContactGap";
import { bodyGap } from "../contact-foley/bodyGap";
import { closingSpeed } from "../contact-foley/closingSpeed";
import { displayTime } from "../edit-clock/displayTime";
import type { ISoundMass } from "../sound-planning/ISoundMass";
import type { ISoundOccurrenceSample } from "../sound-planning/ISoundOccurrenceSample";
import { resolveSourceMass } from "../sound-planning/resolveSourceMass";
import { sampleSoundOccurrence } from "../sound-planning/sampleSoundOccurrence";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { IShotReader } from "./IShotReader";
import { eventSubject } from "./eventSubject";
import { stagedOccurrence } from "./stagedOccurrence";

/** Sample the sound of one event, with the film second at which it sounds. Null for one that is silent. */
export function occurrenceSound(
  reader: IShotReader, event: IAutoMovieCompilerFilm.IEvent, path: string,
): IAutoMovieResult<(ISoundOccurrenceSample & Pick<IAutoMovieShotEventContract, "kind"> & { readonly filmSecond: number }) | null,
  IAutoMovieConstraintError, null> {
  if (reader.staged) return stagedOccurrence(reader, event, path);
  const sample: ReturnType<typeof reader.read> = reader.read(event.filmSecond);
  const declaration: NonNullable<IBinding["shot"]["events"]>[number] | undefined =
    reader.binding.shot.events?.find((item): boolean => item.id === event.id);
  const step: typeof event.footfall = event.footfall;
  function fail(
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    return {
      success: false,
      value: null,
      errors: [
        productionSoundFinding(
          "coverage",
          path,
          event.id,
          "One located occurrence with resolvable participants",
          reason,
          "Check the event subjects and the retained shot.",
        ),
      ],
    };
  }
  if (!sample.success) return fail(sample.errors[0]!.reason);
  const view: IAutoMovieFilmView = sample.value;
  const participants: IAutoMovieProductionSoundEvent.IContactParticipant[] = [];
  const gaps: IContactGap[] = [];
  const sources: ISoundMass[] = [];
  const velocities: IAutoMovieVector3[] = [];
  let moving: boolean = false;
  if (step) {
    const contact: IAutoMovieProductionSoundEvent.IContact | undefined = reader.footfalls.get(
      step.id,
    );
    if (!contact)
      return fail("The recorded touchdown has no retained contact.");
    participants.push(...contact.participants);
    sources.push({ centroid: step.point, count: 1, variance: 0 });
    velocities.push(step.velocity);
    moving = true;
  } else if (declaration) {
    let distance: number = Infinity;
    let striker: string | null = null;
    let velocity: IAutoMovieVector3 | null = null;
    const start: number = displayTime(reader.binding.range.start);
    for (const hit of reader.reader.interactions) {
      const t: number = hit.filmSecond - start;
      const delta: number = Math.abs(hit.filmSecond - event.filmSecond);
      const body: string | null = hit.object ?? hit.actor;
      if (!hit.velocity || delta >= distance ||
        (declaration.window ? t < declaration.window.from || t > declaration.window.to : delta !== 0) ||
        !declaration.subjects.some((id): boolean => id === body || id === hit.target)) continue;
      distance = delta;
      striker = body;
      velocity = hit.velocity;
    }
    for (const subject of declaration.subjects) {
      const resolved: ReturnType<typeof eventSubject> = eventSubject(
        view,
        subject,
      );
      if (!resolved) return fail("A source subject is absent or ambiguous.");
      sources.push({ centroid: resolved.position, count: 1, variance: 0 });
      if (declaration.kind !== "contact") continue;
      const performer = resolved.performer;
      const fixed = resolved.placement === null ? undefined :
        view.draws.find((item): boolean => item.placement === resolved.placement)?.model;
      const held = reader.contacts.get(subject);
      const participant: IAutoMovieProductionSoundEvent.IContactParticipant = held?.participant ??
        { subject, material: fixed?.acoustic ?? "soft", sizeMeters: CONTACT_MODES.referenceSizeMeters };
      participants.push(participant);
      const gap: IContactGap | null = bodyGap(
        subject,
        !!(held ?? fixed),
        held?.measured ?? false,
        participant.material,
      );
      if (gap) gaps.push(gap);
      const speed: IAutoMovieVector3 | null | undefined = subject === striker
        ? velocity
        : performer?.velocity;
      moving ||=
        subject === striker || (!!speed &&
        AutoMovieGeometryVector3.length(speed) > 0);
      velocities.push(speed ?? AutoMovieGeometryVector3.create());
    }
    if (
      velocity &&
      (striker === null ||
      !declaration.subjects.includes(striker))
    ) {
      velocities.push(velocity);
      moving = true;
    }
  } else return fail("The shot has no declaration for the occurrence.");
  const kind: IAutoMovieShotEventContract["kind"] = step
    ? "contact"
    : declaration!.kind;
  const mass: ReturnType<typeof resolveSourceMass> = resolveSourceMass(
    reader.binding,
    step ? [step.performer] : declaration!.subjects,
    sources,
    path,
  );
  if (!mass.success) return mass;
  const measured: ReturnType<typeof sampleSoundOccurrence> = sampleSoundOccurrence({
    id: event.id, path, kind, sound: step ? undefined : declaration?.sound, time: event.shotSecond, read: () => ({ success: true, value: { mass: mass.value,
      ...(kind === "contact" ? { contact: (
        missing,
      ): IAutoMovieProductionSoundEvent.IContact => {
        missing.push(...gaps);
        if (!moving) missing.push({ missing: "speed", subject: null });
        return { participants, impactSpeed: moving ? closingSpeed(velocities) : CONTACT_MODES.referenceSpeed };
      } } : {}),
    } }),
  }, () => view.camera);
  return measured.success
    ? {
        ...measured,
        value: { ...measured.value, kind, filmSecond: event.filmSecond },
      }
    : measured;
}
