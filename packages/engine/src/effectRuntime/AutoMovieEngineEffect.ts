import {
  IAutoMovieCompiledEffect,
  IAutoMovieCompiledFilmEffect,
  IAutoMovieEffectRecipe,
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieProductionFrameRate,
  IAutoMovieShotEffectCue,
  IAutoMovieWorldEffectZone,
  type IAutoMovieEffectParticle,
  type IAutoMovieEffectSample,
  type IAutoMovieFilmEffectCurrentIdentity,
  type IAutoMovieMaterializeCompiledEffects,
  type IAutoMovieMaterializeProductionFilmEffects,
  type IAutoMovieProductionFilmEffectSample,
  type IAutoMovieProductionFilmFrameForShotTime,
  type IAutoMovieProjectProductionShotEffectFilmIntervals,
  type IAutoMovieSampleProductionFilmEffects,
  type IAutoMovieShotEffect,
  type IAutoMovieShotEffectFilmInterval,
  type IAutoMovieVector3,
  type IAutoMovieVerifyProductionFilmEffectPopulation,
} from "@automovie/interface";

import { AutoMovieEngineProduction } from "../film/AutoMovieEngineProduction";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineEnvelope } from "../motion/AutoMovieEngineEnvelope";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEngineCanonicalJsonError } from "../text/AutoMovieEngineCanonicalJsonError";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineFilmEffectRuntimeError } from "./AutoMovieEngineFilmEffectRuntimeError";

/** Deterministic sampling of compiled effect cues. */
export namespace AutoMovieEngineEffect {
  /**
   * Sample an admitted compiled cue at `time` in seconds on its clock. The
   * requested time determines whether the cue is active in `[start, end)`.
   * Active state follows the clock's fixed step with a 1e-9 quotient allowance.
   * It uses the cue start when the step precedes it and the requested time when
   * the rounded step reaches the exclusive end. Inactive samples contain no
   * particles and have zero intensity.
   *
   * `cameraDistance` is finite, measured in metres, and defaults to zero. Far
   * level of detail retains spawn indices divisible by four. The recipe caps
   * the number of live particles. Spawn identity depends only on the compiled
   * cue and particle index, so sampling order and worker count cannot change
   * it.
   */
  export function sample(
    effect: IAutoMovieCompiledEffect,
    time: number,
    cameraDistance: number = 0,
  ): IAutoMovieEffectSample {
    return prepareSample(effect)(time, cameraDistance);
  }

  /** Prepare the fixed controls of a cue for repeated absolute-time reads. */
  export function prepareSample(
    effect: IAutoMovieCompiledEffect,
  ): (time: number, cameraDistance?: number) => IAutoMovieEffectSample {
    const recipe: IAutoMovieEffectRecipe = effect.recipe;
    const step: number = effect.fixedStepDuration;
    const cueSpan: number = Math.max(step, effect.end - effect.start);
    const intensityChange: number = effect.intensity.to - effect.intensity.from;
    const maximumLifetime: number = recipe.particle.lifetime.max;
    const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
      recipe.motion.ballistic;
    const retainsStains: boolean = ballistic?.retainStains === true;
    const lifetimeAt: (u: number) => number =
      AutoMovieEngineEnvelope.prepareLerp(
        recipe.particle.lifetime.min,
        recipe.particle.lifetime.max,
      );
    const xAt: (u: number) => number = AutoMovieEngineEnvelope.prepareLerp(
      effect.bounds.min.x,
      effect.bounds.max.x,
    );
    const yAt: (u: number) => number = AutoMovieEngineEnvelope.prepareLerp(
      effect.bounds.min.y,
      effect.bounds.max.y,
    );
    const zAt: (u: number) => number = AutoMovieEngineEnvelope.prepareLerp(
      effect.bounds.min.z,
      effect.bounds.max.z,
    );
    const sizeAt: (u: number) => number = AutoMovieEngineEnvelope.prepareLerp(
      recipe.particle.size.min,
      recipe.particle.size.max,
    );
    const opacityAt: (u: number) => number =
      AutoMovieEngineEnvelope.prepareLerp(
        recipe.particle.opacity.min,
        recipe.particle.opacity.max,
      );
    const finalSize: number | undefined = recipe.particle.size.end;
    return sampleAt;

    function sampleAt(
      time: number,
      cameraDistance: number = 0,
    ): IAutoMovieEffectSample {
      const stepTime: number = Math.floor(Math.max(0, time) / step + 1e-9) * step;
      if (time < effect.start || time >= effect.end)
        return { time: stepTime, active: false, intensity: 0, particles: [] };
      const sampledTime: number = Math.max(
        effect.start,
        stepTime < effect.end ? stepTime : time,
      );
      const cueProgress: number = (sampledTime - effect.start) / cueSpan;
      const intensity: number = effect.intensity.from + intensityChange * cueProgress;
      const emissionElapsed: number = Math.min(
        sampledTime - effect.start,
        recipe.emission.duration,
      );
      const regularSpawned: number = Math.floor(
        emissionElapsed * recipe.emission.rate + 1e-9,
      );
      const earliestRegular: number =
        retainsStains
          ? 0
          : Math.max(
              0,
              Math.floor(
                Math.max(0, sampledTime - effect.start - maximumLifetime) *
                  recipe.emission.rate,
              ),
            );
      const candidates: number[] = [
        ...Array.from(
          { length: recipe.emission.burst },
          (_: unknown, index: number): number => index,
        ),
        ...Array.from(
          { length: Math.max(0, regularSpawned - earliestRegular) },
          (_: unknown, offset: number): number =>
            recipe.emission.burst + earliestRegular + offset,
        ),
      ];
      const thinned: number[] =
        cameraDistance > recipe.budget.lodDistance
          ? candidates.filter((index: number): boolean => index % 4 === 0)
          : candidates;
      const particles: IAutoMovieEffectParticle[] = [];

      for (const index of thinned) {
        const regular: number = index - recipe.emission.burst;
        const spawnTime: number =
          regular < 0
            ? effect.start
            : effect.start + (regular + 1) / recipe.emission.rate;
        const age: number = sampledTime - spawnTime;
        const lifetime: number = lifetimeAt(
          effectValue(effect.seed, index, 0x6c696665),
        );
        if (age < 0 || (age >= lifetime && !retainsStains)) continue;
        const ageRatio: number = Math.min(1, age / lifetime);
        const initial: IAutoMovieVector3 = {
          x: xAt(effectValue(effect.seed, index, 0x706f7358)),
          y: yAt(effectValue(effect.seed, index, 0x706f7359)),
          z: zAt(effectValue(effect.seed, index, 0x706f735a)),
        };
        const turbulenceAngle: number =
          effectValue(effect.seed, index, 0x74757262) * Math.PI * 2;
        const turbulenceSpeed: number =
          recipe.motion.turbulence * effectValue(effect.seed, index, 0x73706565);
        const velocity: IAutoMovieVector3 = {
          x: recipe.motion.wind.x + Math.cos(turbulenceAngle) * turbulenceSpeed,
          y: recipe.motion.wind.y + recipe.motion.rise,
          z: recipe.motion.wind.z + Math.sin(turbulenceAngle) * turbulenceSpeed,
        };
        if (ballistic?.velocitySpread)
          for (const [axis, domain] of [
            ["x", 0x76737078],
            ["y", 0x76737079],
            ["z", 0x7673707a],
          ] as const)
            velocity[axis] +=
              (effectValue(effect.seed, index, domain) * 2 - 1) *
              ballistic.velocitySpread[axis];
        const landing: number =
          ballistic === undefined
            ? Infinity
            : initial.y < ballistic.floor
              ? 0
              : ballistic.gravity > 0
                ? (velocity.y +
                    Math.sqrt(
                      velocity.y ** 2 +
                        2 * ballistic.gravity * (initial.y - ballistic.floor),
                    )) /
                  ballistic.gravity
                : velocity.y < 0
                  ? (ballistic.floor - initial.y) / velocity.y
                  : Infinity;
        const settled: boolean = age >= landing;
        // Retention preserves a stain formed by a live particle. An airborne
        // particle that expired before landing cannot reappear on a later seek.
        if (age >= lifetime && landing >= lifetime) continue;
        if (age >= lifetime && !settled) continue;
        if (settled && !retainsStains) continue;
        const travel: number = Math.min(age, landing);
        const initialSize: number = sizeAt(
          effectValue(effect.seed, index, 0x73697a65),
        );
        let size: number = initialSize;
        if (finalSize !== undefined) {
          const travelRatio: number = travel / lifetime;
          size = initialSize * (1 - travelRatio) + finalSize * travelRatio;
        }
        const opacity: number =
          opacityAt(effectValue(effect.seed, index, 0x6f706163)) *
          intensity *
          (settled || recipe.particle.opacity.envelope === "constant"
            ? 1
            : Math.sin(Math.PI * ageRatio));
        particles.push({
          index,
          position: {
            x: initial.x + velocity.x * travel,
            y: settled
              ? ballistic!.floor
              : initial.y +
                velocity.y * travel -
                0.5 * (ballistic?.gravity ?? 0) * travel ** 2,
            z: initial.z + velocity.z * travel,
          },
          size: size * (settled ? (ballistic?.stainSizeMultiplier ?? 1) : 1),
          opacity,
          ageRatio,
          ...(settled ? { normal: { x: 0, y: 1, z: 0 } } : {}),
        });
        if (particles.length === recipe.budget.maxParticles) break;
      }
      return { time: sampledTime, active: true, intensity, particles };
    }
  }

  /**
   * Refuse malformed optional transport, opacity-envelope and final-size
   * controls before compiled bytes are published.
   */
  export function admitEffectTransport(recipe: IAutoMovieEffectRecipe): void {
    if (
      recipe.particle.opacity.envelope !== undefined &&
      !["sine", "constant"].includes(recipe.particle.opacity.envelope)
    )
      throw new Error("Invalid effect opacity envelope");
    const size: IAutoMovieEffectRecipe["particle"]["size"] = recipe.particle.size;
    if (size.end !== undefined && (size.end < size.max || size.end > 20))
      throw new Error("Invalid effect final particle extent");
    const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
      recipe.motion.ballistic;
    if (ballistic === undefined) return;
    if (
      ballistic.gravity < 0 ||
      (ballistic.stainSizeMultiplier !== undefined &&
        (ballistic.stainSizeMultiplier <= 0 ||
          ballistic.stainSizeMultiplier > 16)) ||
      (ballistic.velocitySpread !== undefined &&
        [
          ballistic.velocitySpread.x,
          ballistic.velocitySpread.y,
          ballistic.velocitySpread.z,
        ].some((value: number): boolean => value < 0 || value > 50))
    )
      throw new Error("Invalid effect ballistic transport");
  }

  /**
   * Estimate a frame from the float product, or `null` when it cannot be exact.
   *
   * The product `seconds * numerator / denominator`, rounded by the caller's
   * `round` and clamped at zero, only starts the search; callers settle the
   * frame by the exact boundary comparison the sampler performs. Two frames of
   * headroom below `Number.MAX_SAFE_INTEGER` keep that correction inside the
   * safe-integer range, and an infinite or NaN product fails the comparison and
   * is reported as unrepresentable.
   */
  export function estimateProductionFilmFrame(
    time: number,
    frameRate: IAutoMovieProductionFrameRate,
    round: (value: number) => number,
  ): number | null {
    const frame: number = Math.max(
      0,
      round((time * frameRate.numerator) / frameRate.denominator),
    );
    return frame <= Number.MAX_SAFE_INTEGER - 2 ? frame : null;
  }

  /**
   * Materialize effect cues into builder-owned deterministic streams.
   *
   * A shot contract owns shot-local cues and a production and film pair owns
   * film-global cues; each owner derives a domain-separated stream seed from
   * its identity, the cue, and the recipe and zone it activates. The shot
   * protocol `automovie.effect-stream.v1` hashes the shot id with the recipe
   * and zone seeds, and the film protocol `automovie.film-effect-seed.v1`
   * hashes the owner pair with the whole recipe and zone records. The seed is
   * the first 13 hex digits of that SHA-256, a 52-bit safe integer. Domain tags
   * distinguish the serialized inputs; truncation still permits different
   * inputs to share a seed.
   *
   * A cue whose zone or recipe is absent materializes nothing, because the
   * owner's validator reports that refusal. Streams are ordered by code-unit
   * cue id, every stream steps at the caller's `fixedStepSeconds`, and each
   * carries the SHA-256 of its canonical JSON, computed without a Node built-in
   * and equal to the Node builder digest of the same stream. Bounds, recipe and
   * intensity are deep copies, so editing a stream never edits the world or the
   * cue.
   */
  export function materializeCompiledEffects(
    props: IAutoMovieMaterializeCompiledEffects.IProps,
  ): IAutoMovieCompiledEffect[] {
    return [...props.cues]
      .sort(
        (left: IAutoMovieShotEffectCue, right: IAutoMovieShotEffectCue): number =>
          AutoMovieEngineText.compareCodeUnits(left.id, right.id),
      )
      .flatMap((cue: IAutoMovieShotEffectCue): IAutoMovieCompiledEffect[] => {
        const zone: IAutoMovieWorldEffectZone | undefined =
          props.world.effectZones.find(
            (candidate: IAutoMovieWorldEffectZone): boolean =>
              candidate.id === cue.zone,
          );
        const recipe: IAutoMovieEffectRecipe | undefined =
          zone === undefined
            ? undefined
            : props.world.effectRecipes.find(
                (candidate: IAutoMovieEffectRecipe): boolean =>
                  candidate.id === zone.recipe,
              );
        if (zone === undefined || recipe === undefined) return [];
        admitEffectTransport(recipe);
        const seedDigest: string = AutoMovieEngineRenderTarget.autoMovieRenderDigest(
          AutoMovieEngineCanonicalJson.canonicalize(
            props.type === "shot"
              ? {
                  protocol: "automovie.effect-stream.v1",
                  shot: props.contract.id,
                  cue: cue.id,
                  recipeSeed: recipe.seed,
                  zoneSeed: zone.seed,
                }
              : {
                  protocol: "automovie.film-effect-seed.v1",
                  owner: props.seedOwner,
                  cue: cue.id,
                  recipe,
                  zone,
                },
          ),
        );
        const core: Omit<IAutoMovieCompiledEffect, "digest"> = {
          version: 1,
          id: cue.id,
          zone: zone.id,
          kind: recipe.kind,
          bounds: structuredClone(zone.bounds),
          seed: Number.parseInt(seedDigest.slice(7, 20), 16),
          recipe: structuredClone(recipe),
          start: cue.start,
          end: cue.end,
          intensity: structuredClone(cue.intensity),
          ...(cue.event === undefined ? {} : { event: cue.event }),
          fixedStepDuration: props.fixedStepSeconds,
        };
        return [
          {
            ...core,
            digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(AutoMovieEngineCanonicalJson.canonicalize(core)),
          },
        ];
      });
  }

  /**
   * Materialize normalized film cues into current, deterministic effect
   * streams.
   *
   * Every cue becomes one `IAutoMovieCompiledFilmEffect` in start-frame then
   * code-unit id order, stamped with exactly the four fields of `identity`, the
   * reduced `frameRate`, its half-open frame interval and a digest of all of
   * them. The inner stream steps one frame at a time, spans the exact boundary
   * seconds of the interval, holds the cue's intensity constant, and takes its
   * seed from the film seed protocol of {@link materializeCompiledEffects}.
   *
   * Every refusal throws {@link AutoMovieEngineFilmEffectRuntimeError}: a
   * malformed identity, rate, world id, shot interval or cue, or a repeated cue
   * id, is `film-effect-input-invalid`; a cue on an unknown zone is
   * `film-effect-zone-missing`; a zone whose recipe is unknown is
   * `film-effect-recipe-missing`; and two film cues, or a film cue and a shot
   * interval, overlapping on one zone are `film-effect-owner-conflict`, naming
   * both cues and the shared frames.
   */
  export function materializeProductionFilmEffects(
    props: IAutoMovieMaterializeProductionFilmEffects.IProps,
  ): IAutoMovieCompiledFilmEffect[] {
    validateProductionFilmEffectIdentity(props.identity);
    const frameRate: IAutoMovieProductionFrameRate =
      productionFilmEffectFrameRate(
        props.frameRate,
        "film-effect-input-invalid",
      );
    admitUnique(
      props.world.effectRecipes,
      "recipe",
      (value: IAutoMovieEffectRecipe): string => value.id,
    );
    admitUnique(
      props.world.effectZones,
      "zone",
      (value: IAutoMovieWorldEffectZone): string => value.id,
    );
    const shotIntervals: readonly IAutoMovieShotEffectFilmInterval[] =
      admitShotIntervals(props.shotEffects ?? []);
    const cues: FilmEffectCue[] = sortProductionFilmEffectCues(props.effects);
    for (const [place, cue] of cues.entries()) {
      validateCue(cue);
      if (
        cues.some(
          (earlier: FilmEffectCue, index: number): boolean =>
            index < place && earlier.id === cue.id,
        )
      )
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-input-invalid",
          `Film effect cue id "${cue.id}" must be unique.`,
        );
      const zone: IAutoMovieWorldEffectZone | undefined =
        props.world.effectZones.find(
          (candidate: IAutoMovieWorldEffectZone): boolean =>
            candidate.id === cue.zone,
        );
      if (zone === undefined)
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-zone-missing",
          `Film effect cue "${cue.id}" references missing world zone "${cue.zone}".`,
        );
      if (
        props.world.effectRecipes.some(
          (candidate: IAutoMovieEffectRecipe): boolean =>
            candidate.id === zone.recipe,
        ) === false
      )
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-recipe-missing",
          `Film effect cue "${cue.id}" uses zone "${zone.id}" whose recipe "${zone.recipe}" is missing.`,
        );
      const endFrame: number = cue.startFrame + cue.durationFrames;
      const latest: FilmEffectCue | undefined = cues
        .slice(0, place)
        .reverse()
        .find((earlier: FilmEffectCue): boolean => earlier.zone === cue.zone);
      if (
        latest !== undefined &&
        cue.startFrame < latest.startFrame + latest.durationFrames
      )
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-owner-conflict",
          `Film effect cues "${latest.id}" and "${cue.id}" both own zone "${cue.zone}" during frames ${cue.startFrame}..${Math.min(endFrame, latest.startFrame + latest.durationFrames)}.`,
        );
      const conflict: IAutoMovieShotEffectFilmInterval | undefined =
        shotIntervals.find(
          (candidate: IAutoMovieShotEffectFilmInterval): boolean =>
            candidate.zone === cue.zone &&
            candidate.startFrame < endFrame &&
            cue.startFrame < candidate.endFrame,
        );
      if (conflict !== undefined)
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-owner-conflict",
          `Film effect cue "${cue.id}" and shot effect cue "${conflict.cue}" on shot "${conflict.shot}" both own zone "${cue.zone}" during frames ${Math.max(cue.startFrame, conflict.startFrame)}..${Math.min(endFrame, conflict.endFrame)}.`,
        );
    }
    const streams: IAutoMovieCompiledEffect[] =
      materializeCompiledEffects({
        type: "film",
        world: props.world,
        fixedStepSeconds: frameRate.denominator / frameRate.numerator,
        seedOwner: {
          production: props.identity.production,
          film: props.identity.film,
        },
        cues: cues.map(
          (cue: FilmEffectCue): IAutoMovieShotEffectCue => ({
            id: cue.id,
            zone: cue.zone,
            start: AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
              frame: cue.startFrame,
              frameRate,
            }),
            end: AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
              frame: cue.startFrame + cue.durationFrames,
              frameRate,
            }),
            intensity: { from: cue.intensity, to: cue.intensity },
          }),
        ),
      });
    return cues.map((cue: FilmEffectCue): IAutoMovieCompiledFilmEffect => {
      const core: Omit<IAutoMovieCompiledFilmEffect, "digest"> = {
        version: 1,
        owner: "film",
        clock: "timeline-frame",
        production: props.identity.production,
        film: props.identity.film,
        compileFingerprint: props.identity.compileFingerprint,
        editFingerprint: props.identity.editFingerprint,
        frameRate,
        startFrame: cue.startFrame,
        endFrame: cue.startFrame + cue.durationFrames,
        effect: streams.find(
          (stream: IAutoMovieCompiledEffect): boolean => stream.id === cue.id,
        )!,
      };
      return {
        ...core,
        digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(AutoMovieEngineCanonicalJson.canonicalize(core)),
      };
    });
  }

  /**
   * Identify the normalized edit state shared by planning and film effects.
   *
   * The digest is SHA-256 over the UTF-8 bytes of the canonical JSON v2 of a
   * record tagged `automovie.production-render-edit.v2` that carries the
   * timeline's id, `fps`, `frameRate`, `totalFrames`, segments, omissions and
   * tracks. Builder provenance (`version`, `builder`, `inputFingerprint`,
   * `sourceDigest`) is left out, so recompiling an unchanged edit keeps its
   * edit identity. The engine computes it without a Node built-in, and the
   * bytes and digest equal what the Node builder path produces for the same
   * edit, so a browser viewer and the render planner compare one identity.
   */
  export function productionFilmEffectEditFingerprint(
    timeline: IAutoMovieFilmTimeline,
  ): string {
    return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      AutoMovieEngineCanonicalJson.canonicalize({
        protocol: "automovie.production-render-edit.v2",
        id: timeline.id,
        fps: timeline.fps,
        frameRate: timeline.frameRate,
        totalFrames: timeline.totalFrames,
        segments: timeline.segments,
        omissions: timeline.omissions,
        tracks: timeline.tracks,
      }),
    );
  }

  /**
   * Reduce one film-effect frame rate, or refuse it under the caller's code.
   *
   * A positive safe integer `n` becomes `n/1`, and a rational with positive
   * safe-integer terms is divided by their greatest common divisor. The writer
   * reports a malformed rate as `film-effect-input-invalid` and the reader
   * reports it as `film-effect-runtime-invalid`, while both reduce through the
   * one engine rate identity rather than a second rational rule. Any failure of
   * the reduction, including a persisted rate that is not an object, becomes
   * that one coded refusal.
   */
  export function productionFilmEffectFrameRate(
    frameRate: number | IAutoMovieProductionFrameRate,
    code: "film-effect-input-invalid" | "film-effect-runtime-invalid",
  ): IAutoMovieProductionFrameRate {
    try {
      return AutoMovieEngineProduction.canonicalProductionFrameRate(frameRate);
    } catch {
      throw new AutoMovieEngineFilmEffectRuntimeError(
        code,
        "Film effect frame rate must be a positive exact rational identity.",
      );
    }
  }

  /**
   * Resolve the timeline's exact rate for a film-effect question, or refuse it.
   *
   * The declared `frameRate` is reduced, or `fps` is read as `fps/1` when no
   * rational is declared. A display `fps` that disagrees with the declared
   * rational rate, a fractional `fps` without one, or a non-positive term is
   * refused as `film-effect-input-invalid`, so no projection or verification
   * runs against an ambiguous clock.
   */
  export function productionFilmEffectTimelineFrameRate(
    timeline: Pick<IAutoMovieFilmTimeline, "fps" | "frameRate">,
  ): IAutoMovieProductionFrameRate {
    try {
      return AutoMovieEngineProduction.resolveProductionFrameRate(timeline);
    } catch {
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        "Film effect timeline frame rate must be a consistent positive exact rational identity.",
      );
    }
  }

  /**
   * Map one shot-local review time to its only realized film frame.
   *
   * A shot page and a review capture know a shot and a second, not a film
   * frame. The second is first mapped to the source frame that owns it, the
   * largest frame whose exact boundary time is at or before it; film-owned
   * state at that second exists only when the edit realizes that source frame
   * of the shot exactly once, so an absent or repeated occurrence answers
   * `null` rather than choosing one occurrence. A negative or unrepresentable
   * time also answers `null`, while an inconsistent clock throws
   * `AutoMovieEngineFilmEffectRuntimeError` with `film-effect-input-invalid`.
   * The answer depends only on the compiled timeline, never on whether a render
   * has prepared any other runtime.
   */
  export function productionFilmFrameForShotTime(
    props: IAutoMovieProductionFilmFrameForShotTime.IProps,
  ): number | null {
    const frameRate: IAutoMovieProductionFrameRate =
      productionFilmEffectTimelineFrameRate(props.timeline);
    if (props.time < 0) return null;
    const sourceFrame: number | null = lastFrameAtOrBefore(
      props.time,
      frameRate,
    );
    if (sourceFrame === null) return null;
    const candidates: IAutoMovieFilmTimelineSegment[] =
      props.timeline.segments.filter(
        (segment: IAutoMovieFilmTimelineSegment): boolean =>
          segment.shot === props.shot &&
          sourceFrame >= segment.sourceInFrame &&
          sourceFrame < segment.sourceOutFrame,
      );
    if (candidates.length !== 1) return null;
    const segment: IAutoMovieFilmTimelineSegment = candidates[0]!;
    return segment.startFrame + sourceFrame - segment.sourceInFrame;
  }

  /**
   * Project every shot-owned effect occurrence onto the film's half-open frame
   * clock.
   *
   * A shot cue owns the source frames whose exact boundary time satisfies
   * `start <= time < end`, the same comparison the engine sampler performs, so
   * the projection is decided by the rational frame boundary rather than by a
   * rounded `seconds * fps` product. Each film occurrence of the shot is
   * trimmed to its segment and dropped when nothing remains, and a shot the
   * compiled set does not contain contributes no interval because the builder's
   * shot-availability diagnostics own that refusal. Intervals come out in
   * segment order, then in the shot's effect order. A cue with a negative
   * start, an end not after its start, or an unrepresentable bound throws
   * `AutoMovieEngineFilmEffectRuntimeError` with `film-effect-input-invalid`,
   * as does an inconsistent clock.
   */
  export function projectProductionShotEffectFilmIntervals(
    props: IAutoMovieProjectProductionShotEffectFilmIntervals.IProps,
  ): IAutoMovieShotEffectFilmInterval[] {
    const frameRate: IAutoMovieProductionFrameRate =
      productionFilmEffectTimelineFrameRate(props.timeline);
    return props.timeline.segments.flatMap(
      (
        segment: IAutoMovieFilmTimelineSegment,
      ): IAutoMovieShotEffectFilmInterval[] => {
        const shot: IProjectProductionShotEffectFilmIntervalsShot | undefined =
          props.shots.find(
            (candidate: IProjectProductionShotEffectFilmIntervalsShot): boolean =>
              candidate.id === segment.shot,
          );
        if (shot === undefined) return [];
        const intervals: ISourceInterval[] = shot.effects.map(
          (effect: IAutoMovieShotEffect): ISourceInterval =>
            sourceInterval(effect, segment.shot, frameRate),
        );
        return intervals.flatMap(
          (interval: ISourceInterval): IAutoMovieShotEffectFilmInterval[] => {
            const start: number = Math.max(
              segment.sourceInFrame,
              interval.startFrame,
            );
            const end: number = Math.min(
              segment.sourceOutFrame,
              interval.endFrame,
            );
            return end <= start
              ? []
              : [
                  {
                    cue: interval.effect.id,
                    shot: segment.shot,
                    zone: interval.effect.zone,
                    startFrame:
                      segment.startFrame + start - segment.sourceInFrame,
                    endFrame: segment.startFrame + end - segment.sourceInFrame,
                  },
                ];
          },
        );
      },
    );
  }

  /**
   * Sample film-owned effects at one builder-owned full-rate timeline frame.
   *
   * Returns one sample per runtime in input order, each taken at the frame's
   * exact boundary second on that runtime's rate, with `cameraDistance` in
   * metres passed to the engine sampler (zero when omitted). Every call
   * re-validates each persisted runtime and compares it with `identity`; all
   * refusals throw `AutoMovieEngineFilmEffectRuntimeError`:
   * `film-effect-input-invalid` for a malformed identity, a frame that is not a
   * nonnegative safe integer or a negative distance,
   * `film-effect-runtime-invalid` for a runtime that is not what the
   * materializer writes, and `film-effect-runtime-stale` for one written under
   * a different production, film, compile or edit identity.
   */
  export function sampleProductionFilmEffects(
    props: IAutoMovieSampleProductionFilmEffects.IProps,
  ): IAutoMovieProductionFilmEffectSample[] {
    validateProductionFilmEffectIdentity(props.identity);
    if (props.timelineFrame < 0)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Film effect timeline frame ${props.timelineFrame} must be a nonnegative safe integer.`,
      );
    if (props.cameraDistance !== undefined && props.cameraDistance < 0)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Film effect camera distance ${props.cameraDistance} must be nonnegative.`,
      );
    return props.effects.map(
      (
        runtime: IAutoMovieCompiledFilmEffect,
      ): IAutoMovieProductionFilmEffectSample => {
        validateProductionFilmEffectRuntime(runtime);
        if (
          runtime.production !== props.identity.production ||
          runtime.film !== props.identity.film ||
          runtime.compileFingerprint !== props.identity.compileFingerprint ||
          runtime.editFingerprint !== props.identity.editFingerprint
        )
          throw new AutoMovieEngineFilmEffectRuntimeError(
            "film-effect-runtime-stale",
            `Film effect runtime "${runtime.effect.id}" differs from the current production, film, compile, or edit identity.`,
          );
        return {
          runtime: structuredClone(runtime),
          sample: sample(
            runtime.effect,
            AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
              frame: props.timelineFrame,
              frameRate: runtime.frameRate,
            }),
            props.cameraDistance,
          ),
        };
      },
    );
  }

  /**
   * Order film effect cues by start frame, then by code-unit cue id.
   *
   * This is the one order a runtime population is written in and verified
   * against. The materializer and the population verifier both read it here, so
   * the order a builder persists cannot drift from the order a consumer checks.
   * Integer frames and code units decide it, so neither host sort nor locale
   * can reorder a runtime. The input array is left untouched; a new array is
   * returned.
   */
  export function sortProductionFilmEffectCues(
    cues: IAutoMovieFilmTimeline["tracks"]["effects"],
  ): IAutoMovieFilmTimeline["tracks"]["effects"] {
    return [...cues].sort(
      (left: FilmEffectCue, right: FilmEffectCue): number =>
        left.startFrame - right.startFrame ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    );
  }

  /**
   * Refuse a current film-effect identity that cannot address a runtime.
   *
   * Both builder identities must be exact lowercase SHA-256 content digests.
   * The writer checks this before it stamps a runtime and the sampler before it
   * compares one, so a malformed identity is refused as
   * `film-effect-input-invalid` rather than read as a stale match.
   */
  export function validateProductionFilmEffectIdentity(
    identity: IAutoMovieFilmEffectCurrentIdentity,
  ): void {
    if (
      AutoMovieEngineSha256DigestPattern.test(identity.compileFingerprint) ===
        false ||
      AutoMovieEngineSha256DigestPattern.test(identity.editFingerprint) === false
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        "Film effect compile and edit identities must be SHA-256 content digests.",
      );
  }

  /**
   * Check semantic integrity of a structurally admitted persisted film-effect
   * runtime.
   *
   * Version, owner, clock, half-open safe-integer interval, reduced frame rate,
   * inner effect id, zone and constant intensity in [0,1], both content
   * digests, and the exact frame clock of the inner stream must match.
   * Production's persisted JSON parser owns schema admission first; direct
   * typed callers must supply populated outer/effect/intensity records and
   * string identities. Under that premise the explicit refusals use
   * film-effect-runtime-invalid, including canonical-JSON failures. Malformed
   * host shapes and unexpected accessors can throw outside that named boundary.
   * Identity currentness is checked separately against independently
   * established facts.
   *
   * Both digests are recomputed with the engine's canonical JSON and pure
   * SHA-256, which produce the same bytes and digest as the Node builder path,
   * so a browser and the builder accept or refuse the same persisted runtime.
   */
  export function validateProductionFilmEffectRuntime(
    runtime: IAutoMovieCompiledFilmEffect,
  ): void {
    if (
      runtime.version !== 1 ||
      runtime.owner !== "film" ||
      runtime.clock !== "timeline-frame" ||
      runtime.startFrame < 0 ||
      runtime.endFrame <= runtime.startFrame
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime "${runtime.effect.id}" has an unsupported version, owner, clock, or interval.`,
      );
    const frameRate: IAutoMovieProductionFrameRate =
      productionFilmEffectFrameRate(
        runtime.frameRate,
        "film-effect-runtime-invalid",
      );
    if (
      runtime.frameRate.numerator !== frameRate.numerator ||
      runtime.frameRate.denominator !== frameRate.denominator ||
      runtime.effect.version !== 1 ||
      runtime.effect.intensity.from !== runtime.effect.intensity.to ||
      runtime.effect.intensity.from < 0 ||
      runtime.effect.intensity.from > 1
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime "${runtime.effect.id}" has a noncanonical frame rate or malformed inner film effect.`,
      );
    const expectedEffectDigest: string = recomputedDigest(runtime, {
      ...runtime.effect,
      digest: undefined,
    });
    const expectedRuntimeDigest: string = recomputedDigest(runtime, {
      ...runtime,
      digest: undefined,
    });
    if (
      runtime.effect.digest !== expectedEffectDigest ||
      runtime.digest !== expectedRuntimeDigest ||
      runtime.effect.start !==
        AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
          frame: runtime.startFrame,
          frameRate,
        }) ||
      runtime.effect.end !==
        AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
          frame: runtime.endFrame,
          frameRate,
        }) ||
      runtime.effect.fixedStepDuration !==
        frameRate.denominator / frameRate.numerator
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime "${runtime.effect.id}" differs from its content digest or exact frame clock.`,
      );
  }

  /**
   * Prove that one persisted runtime population is the exact executable
   * projection of the current timeline's effect track.
   *
   * Per-entry identity checks cannot see an entry that is absent, so an empty
   * or truncated runtime array would otherwise read as current. The population
   * must match the canonically ordered cue set one to one, every entry must
   * pass `validateProductionFilmEffectRuntime`, and every entry must carry the
   * timeline's film id, `inputFingerprint`, edit fingerprint and reduced frame
   * rate together with its cue's id, zone, frame interval and intensity. The
   * timeline does not name its production, so the `production` field is left to
   * the sampler's identity comparison. An inconsistent timeline clock throws
   * `film-effect-input-invalid`; every population mismatch throws
   * `film-effect-runtime-invalid`.
   */
  export function verifyProductionFilmEffectPopulation(
    props: IAutoMovieVerifyProductionFilmEffectPopulation.IProps,
  ): void {
    const frameRate: IAutoMovieProductionFrameRate =
      productionFilmEffectTimelineFrameRate(props.timeline);
    const editFingerprint: string = productionFilmEffectEditFingerprint(
      props.timeline,
    );
    const cues: FilmEffectCue[] = sortProductionFilmEffectCues(
      props.timeline.tracks.effects,
    );
    if (props.effects.length !== cues.length)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime population has ${props.effects.length} entries; the current timeline requires ${cues.length}.`,
      );
    for (let index: number = 0; index < props.effects.length; index++) {
      const runtime: IAutoMovieCompiledFilmEffect | undefined =
        props.effects[index];
      if (runtime === undefined)
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-runtime-invalid",
          `Film effect runtime entry ${index} is absent from the current timeline population.`,
        );
      const cue: FilmEffectCue = cues[index]!;
      validateProductionFilmEffectRuntime(runtime);
      if (
        runtime.film !== props.timeline.id ||
        runtime.compileFingerprint !== props.timeline.inputFingerprint ||
        runtime.editFingerprint !== editFingerprint ||
        runtime.frameRate.numerator !== frameRate.numerator ||
        runtime.frameRate.denominator !== frameRate.denominator ||
        runtime.effect.id !== cue.id ||
        runtime.effect.zone !== cue.zone ||
        runtime.startFrame !== cue.startFrame ||
        runtime.endFrame !== cue.startFrame + cue.durationFrames ||
        runtime.effect.intensity.from !== cue.intensity ||
        runtime.effect.intensity.to !== cue.intensity
      )
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-runtime-invalid",
          `Film effect runtime entry ${index} differs from current timeline cue "${cue.id}" in identity, clock, zone, interval, or intensity.`,
        );
    }
  }

  /*
   * Preserve the compiled-effect v1 stream while the public multi-part sampler
   * serves new domains. The effect digest does not carry a sampler version, so
   * changing this fold would make identical compiled bytes replay differently.
   */
  function effectValue(seed: number, index: number, domain: number): number {
    let state: number = AutoMovieEngineMath.mixSeed(seed, domain);
    state = AutoMovieEngineMath.mixSeed(index, state);
    state = (state + 0x6d2b79f5) >>> 0;
    let output: number = state;
    output = Math.imul(output ^ (output >>> 15), output | 1);
    output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
    return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
  }

  type FilmEffectCue = IAutoMovieFilmTimeline["tracks"]["effects"][number];

  function validateCue(cue: FilmEffectCue): void {
    if (
      cue.recipe !== "world-zone" ||
      cue.startFrame < 0 ||
      cue.durationFrames <= 0 ||
      // The end frame is a frame index, so it must stay an exact integer.
      cue.startFrame + cue.durationFrames > Number.MAX_SAFE_INTEGER ||
      cue.intensity < 0 ||
      cue.intensity > 1
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Film effect cue "${cue.id}" has an invalid recipe, frame interval, or intensity.`,
      );
  }

  /*
   * Validate every shot interval and group them by zone in input order.
   */
  function admitShotIntervals(
    intervals: readonly IAutoMovieShotEffectFilmInterval[],
  ): readonly IAutoMovieShotEffectFilmInterval[] {
    for (const interval of intervals) {
      if (interval.startFrame < 0 || interval.endFrame <= interval.startFrame)
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-input-invalid",
          `Shot effect cue "${interval.cue}" has an invalid film-frame interval.`,
        );
    }
    return intervals;
  }

  function admitUnique<T>(
    values: readonly T[],
    kind: string,
    key: (value: T) => string,
  ): void {
    for (const [place, value] of values.entries()) {
      const id: string = key(value);
      if (
        values.some(
          (earlier: T, index: number): boolean =>
            index < place && key(earlier) === id,
        )
      )
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-input-invalid",
          `Film effect world ${kind} id "${id}" must be unique.`,
        );
    }
  }

  /*
   * The largest frame whose exact boundary time is at or before a nonnegative
   * finite `seconds`, or `null` when no safe-integer frame can own it.
   */
  function lastFrameAtOrBefore(
    time: number,
    frameRate: IAutoMovieProductionFrameRate,
  ): number | null {
    let frame: number | null = estimateProductionFilmFrame(
      time,
      frameRate,
      Math.floor,
    );
    if (frame === null) return null;
    while (
      frame > 0 &&
      AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame, frameRate }) > time
    )
      frame -= 1;
    while (
      AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame: frame + 1, frameRate }) <= time
    )
      frame += 1;
    return frame;
  }

  /*
   * One shot effect with the half-open source-frame interval it owns.
   */
  interface ISourceInterval {
    effect: IAutoMovieShotEffect;
    startFrame: number;
    endFrame: number;
  }

  /*
   * Convert one effect's second interval to the source frames it owns.
   */
  function sourceInterval(
    effect: IAutoMovieShotEffect,
    shot: string,
    frameRate: IAutoMovieProductionFrameRate,
  ): ISourceInterval {
    const startFrame: number | null =
      effect.start >= 0 ? firstFrameAtOrAfter(effect.start, frameRate) : null;
    const endFrame: number | null =
      effect.end > effect.start
        ? firstFrameAtOrAfter(effect.end, frameRate)
        : null;
    if (startFrame === null || endFrame === null)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Shot effect cue "${effect.id}" on shot "${shot}" has an invalid or unrepresentable second interval ${effect.start}..${effect.end}.`,
      );
    return { effect, startFrame, endFrame };
  }

  /*
   * The smallest frame whose exact boundary time is at or after `seconds`, or
   * `null` when no safe-integer frame can represent that boundary.
   *
   * The float product only estimates the frame; the answer is settled by the same
   * boundary comparison the sampler performs, so a product that lands one ulp on
   * the wrong side of an integer cannot move ownership by a frame.
   */
  function firstFrameAtOrAfter(
    time: number,
    frameRate: IAutoMovieProductionFrameRate,
  ): number | null {
    let frame: number | null = estimateProductionFilmFrame(
      time,
      frameRate,
      Math.ceil,
    );
    if (frame === null) return null;
    while (
      frame > 0 &&
      AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame: frame - 1, frameRate }) >= time
    )
      frame -= 1;
    while (AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame, frameRate }) < time)
      frame += 1;
    return frame;
  }

  interface IProjectProductionShotEffectFilmIntervalsShot {
    id: string;
    effects: readonly IAutoMovieShotEffect[];
  }

  /*
   * Digest one record, refusing a value canonical JSON cannot encode.
   */
  function recomputedDigest(
    runtime: IAutoMovieCompiledFilmEffect,
    value: object,
  ): string {
    try {
      return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(value),
      );
    } catch (error) {
      if (error instanceof AutoMovieEngineCanonicalJsonError)
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-runtime-invalid",
          `Film effect runtime "${runtime.effect.id}" holds a value canonical JSON cannot encode: ${error.message}`,
        );
      throw error;
    }
  }
}
