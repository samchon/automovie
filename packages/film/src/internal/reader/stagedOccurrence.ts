import type {
  AutoMovieAcousticMaterial,
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieFilmView,
  IAutoMovieProductionSoundEvent,
  IAutoMovieResolvedFrame,
  IAutoMovieResult,
  IAutoMovieShotEventContract,
  IAutoMovieStagedEvent,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IContactGap } from "../contact-foley/IContactGap";
import { bodyGap } from "../contact-foley/bodyGap";
import { displayTime } from "../edit-clock/displayTime";
import type { ISoundMass } from "../sound-planning/ISoundMass";
import type { ISoundOccurrenceSample } from "../sound-planning/ISoundOccurrenceSample";
import { resolveSourceMass } from "../sound-planning/resolveSourceMass";
import { sampleSoundOccurrence } from "../sound-planning/sampleSoundOccurrence";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { addressText } from "../staged/addressText";
import { contactPlace } from "../staged/contactPlace";
import { matterAt } from "../staged/matterAt";
import { stagedBody } from "../staged/stagedBody";
import type { IShotReader } from "./IShotReader";
import { claimedTouch } from "./claimedTouch";
import { stagedFacts } from "./stagedFacts";

/**
 * Sample the sound of an event of a staged scene: one that its shot declares, or
 * a touch of the motion that no shot declares.
 *
 * A declared contact is a claim about the motion. It sounds where and when the
 * bodies of the staging meet, as fast as they meet there, and is refused when
 * they do not. Each body sounds as the solid or the loose part that is touched, and as its
 * model where that matter does not say. Any other declared event sounds from the places of
 * its subjects.
 *
 * An undeclared touch takes the same way with the bodies that it joins.
 *
 * Only the moment of a touch sounds here. What slides on something else afterwards has a
 * sound of its own, `slideOccurrence`.
 *
 * @returns The sample with the film second at which it sounds. Null for an
 *   undeclared touch that is silent: one without a speed, one of a body that comes
 *   into being with it, and one at a place without matter, which a warning names.
 */
export function stagedOccurrence(
  { binding, stage, staged, contacts, camera }: IShotReader,
  event: IAutoMovieCompilerFilm.IEvent, path: string,
): IAutoMovieResult<(ISoundOccurrenceSample & Pick<IAutoMovieShotEventContract, "kind"> & { readonly filmSecond: number }) | null,
  IAutoMovieConstraintError, null> {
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
          "Check the event subjects and the staging.",
        ),
      ],
    };
  }
  const { motion } = staged;
  const own: IAutoMovieStagedEvent | null = event.staged ?? null;
  const declaration: Pick<NonNullable<IBinding["shot"]["events"]>[number], "kind" | "window" | "sound"> & {
    readonly subjects: readonly string[];
  } | undefined =
    own
      ? {
          kind: "contact",
          subjects: [...new Set(own.bodies)].map(
            (body): string => motion.bodies[body]!.id,
          ),
        }
      : binding.shot.events?.find((item): boolean => item.id === event.id);
  if (!declaration)
    return fail("The shot has no declaration for the occurrence.");
  const { kind, subjects, sound } = declaration;
  const start: number = displayTime(binding.range.start);
  let filmSecond: number = event.filmSecond;
  const sources: ISoundMass[] = [];
  const touched: Map<string, AutoMovieAcousticMaterial> = new Map();
  let impactSpeed: number = 0;
  if (kind === "contact") {
    const touch: IAutoMovieStagedEvent | string = own ??
      claimedTouch({ binding, staged }, event, declaration);
    if (typeof touch === "string") return fail(touch);
    filmSecond = touch.second;
    // The speed before the touch is asked, so the bodies are read from the left.
    const sample: IAutoMovieStagedSample = staged.read(
      filmSecond,
      "left",
      true,
    );
    const place: ReturnType<typeof contactPlace> = contactPlace(
      motion,
      sample,
      touch,
    );
    if (!place && !own) return fail("The contact has no place on both bodies.");
    if (!place) return { success: true, value: null, ...(own!.bodies.some((
      body,
    ): boolean => sample.bodies[body]!.type === "absent") ? {} : {
      warnings: [{ ...productionSoundFinding("coverage", path, addressText(own!.statement), "A touch whose two sides are matter: a link, a loose part or the world",
        "A side of the relation is a place that is only reckoned, such as a centre of mass, where a body was some seconds ago or where its base alone would have it. Nothing is struck there, so it is silent.",
        "Relate a site of each body if they touch."), severity: "warning" }],
    }) };
    if (own && place.speed === 0) return { success: true, value: null };
    const sides: readonly IAutoMovieResolvedFrame[] = touch.relation === -1
      ? []
      : [motion.relations[touch.relation]!.a, motion.relations[touch.relation]!.b];
    for (const id of subjects) {
      const body: number = stagedBody(staged, id)!;
      const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
      const site: number = sides.flatMap((side): readonly number[] =>
        side.type !== "derived" && side.body === body ? [side.site] : [])[0] ?? -1;
      const material: AutoMovieAcousticMaterial | undefined =
        state.type === "present"
          ? matterAt(motion.bodies[body]!.rig, state, site, place.point)?.acoustic
          : undefined;
      if (material) touched.set(id, material);
    }
    sources.push({ centroid: place.point, count: 1, variance: 0 });
    impactSpeed = place.speed;
  } else {
    const facts: ReturnType<typeof stagedFacts> = stagedFacts(
      staged,
      staged.read(filmSecond),
      stage,
    );
    for (const id of subjects) {
      const centroid: IAutoMovieVector3 | string = facts.point({
        kind: "node",
        id,
      });
      if (typeof centroid === "string") return fail(centroid);
      sources.push({ centroid, count: 1, variance: 0 });
    }
  }
  const view: IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">> = camera(
    filmSecond,
  );
  if (!view.success) return fail(view.errors[0]!.reason);
  const { camera: listener } = view.value;
  const mass: ReturnType<typeof resolveSourceMass> = resolveSourceMass(
    binding,
    subjects,
    sources,
    path,
  );
  if (!mass.success) return mass;
  const participants: readonly IAutoMovieProductionSoundEvent.IContactParticipant[] = subjects.map((
    subject,
  ) => {
    const model: IAutoMovieProductionSoundEvent.IContactParticipant | undefined = contacts.get(subject)?.participant;
    return { subject, material: touched.get(subject) ?? model?.material ?? "soft",
      sizeMeters: model?.sizeMeters ?? CONTACT_MODES.referenceSizeMeters };
  });
  const measured: ReturnType<typeof sampleSoundOccurrence> = sampleSoundOccurrence({
    id: event.id, path, kind, sound, time: filmSecond - start,
    read: () => ({ success: true, value: { mass: mass.value, ...(kind === "contact" ? {
      contact: (
        missing: IContactGap[],
      ): IAutoMovieProductionSoundEvent.IContact => {
        for (const { subject, material } of participants) {
          const known = contacts.get(subject);
          const gap: IContactGap | null = bodyGap(subject, !!known || touched.has(subject), known?.measured ?? false, material);
          if (gap) missing.push(gap);
        }
        return { participants: [...participants], impactSpeed };
      },
    } : {}) } }),
  }, () => listener);
  return measured.success
    ? { ...measured, value: { ...measured.value, kind, filmSecond } }
    : measured;
}
