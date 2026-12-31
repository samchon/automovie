import type {
  AutoMovieAcousticMaterial,
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieFilmView,
  IAutoMovieProductionSoundEvent,
  IAutoMovieResolvedFrame,
  IAutoMovieResult,
  IAutoMovieRigSolid,
  IAutoMovieShotEventContract,
  IAutoMovieStagedEvent,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { ContactEdges } from "../contact-foley/ContactEdges";
import type { IContactGap } from "../contact-foley/IContactGap";
import { bodyGap } from "../contact-foley/bodyGap";
import { solidEdges } from "../contact-foley/solidEdges";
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
import { eventEnvironment } from "./eventEnvironment";
import { stagedFacts } from "./stagedFacts";

type Occurrence = ISoundOccurrenceSample & Pick<IAutoMovieShotEventContract, "kind"> & {
  readonly filmSecond: number;
};

/**
 * Sample the sound of an event of a staged scene: one that its shot declares, or
 * a touch of the motion that no shot declares.
 *
 * A declared contact is a claim about the motion. It sounds where and when the
 * bodies of the staging meet, as fast as they meet there, and is refused when
 * they do not. Each body sounds as the solid or the loose part that is touched, and as its
 * model where that matter does not say. It has the size of its model, and that of the
 * touched solid where no model has a shape. A body of which nothing tells the sound is not
 * heard, and a warning names it. Any other declared event sounds from the places of its
 * subjects.
 *
 * An undeclared touch takes the same way with the bodies that it joins.
 *
 * Only the moment of a touch sounds here. What slides on something else afterwards has a
 * sound of its own, `slideOccurrence`.
 *
 * @param search How the nearest solid is found. The occurrences of a film share one.
 * @param claim The touch or refusal already found while selecting undeclared sounds.
 * @returns The sample with the film second at which it sounds. Null for an
 *   undeclared touch that is silent: one without a speed, one of a body that comes
 *   into being with it, and one at a place without matter, which a warning names.
 */
export function stagedOccurrence(
  { binding, stage, staged, contacts, camera, posedStageAt, stageAt, ridingAt, eventDeclarations }: IShotReader,
  event: IAutoMovieCompilerFilm.IEvent, path: string,
  search: AutoMovieKinematicsStagedSampling.SolidSearch =
    AutoMovieKinematicsStagedSampling.prepareNearestSolid,
  edgeCache?: Map<IAutoMovieRigSolid, ContactEdges | null>,
  claim?: IAutoMovieStagedEvent | string,
): IAutoMovieResult<Occurrence | null, IAutoMovieConstraintError> {
  let errors: IAutoMovieConstraintError[] | undefined;
  let warnings: IAutoMovieConstraintError[] | undefined;
  function withFindings(
    result: IAutoMovieResult<Occurrence | null, IAutoMovieConstraintError>,
  ): IAutoMovieResult<Occurrence | null, IAutoMovieConstraintError> {
    if (!errors && !warnings) return result;
    const beside = warnings ? { warnings: [...warnings, ...(result.warnings ?? [])] } : {};
    return errors
      ? { success: false, value: result.value, errors: [...errors, ...(result.success ? [] : result.errors)], ...beside }
      : { ...result, ...beside };
  }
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
      : eventDeclarations
        ? eventDeclarations.get(event.id)
        : binding.shot.events?.find((item): boolean => item.id === event.id);
  if (!declaration)
    return fail("The shot has no declaration for the occurrence.");
  const { kind, subjects, sound } = declaration;
  function subjectsOfEvent(): Set<number> {
    const needed = new Set<number>();
    for (const id of subjects) {
      const body = stagedBody(staged, id);
      if (body !== null) needed.add(body);
    }
    return needed;
  }
  const start: number = displayTime(binding.range.start);
  let filmSecond: number = event.filmSecond;
  const sources: ISoundMass[] = [];
  const touched: Map<string, ITouched> = new Map();
  let impactSpeed: number = 0;
  if (kind === "contact") {
    const touch: IAutoMovieStagedEvent | string = own ?? claim ??
      claimedTouch({ binding, staged }, event, declaration);
    if (typeof touch === "string") return fail(touch);
    filmSecond = touch.second;
    const sides: readonly IAutoMovieResolvedFrame[] = touch.relation === -1
      ? []
      : [
          motion.relations[touch.relation]!.a,
          motion.relations[touch.relation]!.b,
        ];
    // Read only the touching bodies when no relation side is derived, avoiding
    // full-stage body evaluation for every contact occurrence.
    const hasDerivedSide: boolean = sides.some(
      (side): boolean => side.type === "derived",
    );
    const needed = subjectsOfEvent();
    for (const b of touch.bodies) if (b >= 0) needed.add(b);
    for (const side of sides)
      if (side.type !== "derived" && side.body >= 0) needed.add(side.body);
    const sample: IAutoMovieStagedSample = staged.playerFor(
      hasDerivedSide ? undefined : needed,
    ).read({ second: filmSecond, side: "left", rates: true });
    const place: ReturnType<typeof contactPlace> = contactPlace(
      motion,
      sample,
      touch,
      search,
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
    for (const id of subjects) {
      const body: number = stagedBody(staged, id)!;
      const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
      const site: number = sides.flatMap((side): readonly number[] =>
        side.type !== "derived" && side.body === body ? [side.site] : [])[0] ?? -1;
      if (state.type !== "present") continue;
      const { rig } = motion.bodies[body]!;
      const solid: IAutoMovieRigSolid | undefined = contacts.get(id)?.edges
        ? undefined
        : search(rig)(state, place.point)?.solid;
      let edges: ContactEdges | null | undefined;
      if (solid !== undefined) {
        if (edgeCache !== undefined && edgeCache.has(solid)) {
          edges = edgeCache.get(solid);
        } else {
          edges = solidEdges(solid);
          edgeCache?.set(solid, edges);
        }
      }
      touched.set(id, {
        material: matterAt(rig, state, site, place.point, search)?.acoustic,
        edges,
      });
    }
    sources.push({ centroid: place.point, count: 1, variance: 0 });
    impactSpeed = place.speed;
  } else {
    // A placement can ride a body outside the subject set. Use the scene's
    // pickup mask for those reads and keep ordinary body-only reads narrow.
    const needsLayout = subjects.some((id) => {
      if (!staged.names.bodies.has(id)) return staged.placed.size > 0;
      const placement = staged.placed.get(id);
      return placement !== undefined && staged.timedReplaces?.has(placement.id);
    });
    const sample = needsLayout
      ? staged.read(filmSecond)
      : staged.playerFor(subjectsOfEvent()).read({ second: filmSecond });
    let layout: IShotReader["stage"] | undefined;
    const facts: ReturnType<typeof stagedFacts> = stagedFacts(
      staged,
      sample,
      () => {
        if (layout !== undefined) return layout;
        if (!posedStageAt) {
          layout = stageAt ? stageAt(filmSecond, sample.side) : stage;
          return layout;
        }
        layout = eventEnvironment(staged, sample, posedStageAt, ridingAt, (answer) => {
          for (const finding of [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])]) {
            const target = finding.severity === "warning" ? (warnings ??= []) : (errors ??= []);
            target.push({
              ...finding,
              domain: "constraint",
              kind: "coverage",
              path,
              cause: finding.kind,
              reason: `${finding.path} — ${finding.reason}`,
            });
          }
        });
        return layout;
      },
    );
    for (const id of subjects) {
      const centroid: IAutoMovieVector3 | string = facts.point({
        kind: "node",
        id,
      });
      if (typeof centroid === "string") return withFindings(fail(centroid));
      sources.push({ centroid, count: 1, variance: 0 });
    }
  }
  const view: IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">> = camera(
    filmSecond,
  );
  if (!view.success) return withFindings(fail(view.errors[0]!.reason));
  const { camera: listener } = view.value;
  const mass: ReturnType<typeof resolveSourceMass> = resolveSourceMass(
    binding,
    subjects,
    sources,
    path,
  );
  if (!mass.success) return withFindings(mass);
  const measured: ReturnType<typeof sampleSoundOccurrence> = sampleSoundOccurrence({
    id: event.id, path, kind, sound, time: filmSecond - start,
    read: () => ({ success: true, value: { mass: mass.value, ...(kind === "contact" ? {
      contact: (
        missing: IContactGap[],
      ): IAutoMovieProductionSoundEvent.IContact => {
        const participants: IAutoMovieProductionSoundEvent.IContactParticipant[] = [];
        for (const subject of subjects) {
          const known: ReturnType<typeof contacts.get> = contacts.get(subject);
          const matter: ITouched | undefined = touched.get(subject);
          const material: AutoMovieAcousticMaterial | undefined = matter?.material ?? known?.material;
          const edges: ContactEdges | null | undefined = known?.edges ?? matter?.edges;
          const gap: IContactGap | null = bodyGap(subject, material, edges);
          if (gap) missing.push(gap);
          else participants.push({ subject, material: material!, edges: edges ?? null });
        }
        return { participants, impactSpeed };
      },
    } : {}) } }),
  }, () => listener);
  return withFindings(measured.success
    ? { ...measured, value: { ...measured.value, kind, filmSecond } }
    : measured);
}

/** What the matter of a body tells of its sound where it is touched. */
interface ITouched {
  readonly material: AutoMovieAcousticMaterial | undefined;

  /** Of the touched solid, null for ground, and undefined where a model or no solid gives them. */
  readonly edges: ContactEdges | null | undefined;
}
