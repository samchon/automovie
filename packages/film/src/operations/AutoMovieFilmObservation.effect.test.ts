import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieCompiledEffect, IAutoMovieCompiledShotSource, IAutoMovieEffectRecipe, IAutoMovieEffectSample, IAutoMovieGeometryQuery, IAutoMovieProductionDesign, IAutoMovieQuaternion, IAutoMovieSceneNode } from "@automovie/interface";
import { AutoMovieKinematicsSequence } from "@automovie/kinematics";
import { describe, test } from "vitest";

import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { isMeasurementRefusal } from "../internal/test/engine/geometry/isMeasurementRefusal";
import { createModel } from "../internal/test/engine/createModel";
import { AutoMovieFilmObservation } from "./AutoMovieFilmObservation";

describe("AutoMovieFilmObservation effect queries", (): void => {
  const RECIPE: IAutoMovieEffectRecipe = {
    id: "fog",
    kind: "fog",
    seed: 1,
    emission: { rate: 10, burst: 5, duration: 2 },
    particle: {
      lifetime: { min: 1, max: 3 },
      size: { min: 0.1, max: 0.2 },
      color: "#ffffff",
      opacity: { min: 0.2, max: 0.6 },
    },
    motion: { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence: 0 },
    budget: { maxParticles: 100, lodDistance: 1_000 },
    blend: "alpha",
  };

  /** A ten-metre cube of fog centred on the origin, active from 1 s to 3 s. */
  function effect(
    id: string,
    start: number,
    end: number,
  ): IAutoMovieCompiledEffect {
    return {
      version: 1,
      id,
      zone: "haze",
      kind: "fog",
      bounds: { min: { x: -5, y: -5, z: -5 }, max: { x: 5, y: 5, z: 5 } },
      seed: 7,
      recipe: RECIPE,
      start,
      end,
      intensity: { from: 1, to: 1 },
      fixedStepDuration: 0.25,
      digest: `sha256:${"e".repeat(64)}`,
    };
  }

  const FACING_NEGATIVE_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  /** Turned 45 degrees clockwise seen from above, so it looks toward +x and -z. */
  const TURNED_AWAY: IAutoMovieQuaternion = {
    x: 0,
    y: Math.sin(-Math.PI / 8),
    z: 0,
    w: Math.cos(Math.PI / 8),
  };

  function subject(
    id: string,
    x: number,
    y: number,
    z: number,
  ): IAutoMovieSceneNode {
    return {
      id,
      model: "prop",
      transform: {
        translation: { x, y, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      motion: null,
      pose: null,
    };
  }

  /** One subject inside the cube, and one just past each of its six faces. */
  const SUBJECTS: IAutoMovieSceneNode[] = [
    subject("inside", 0, 0, 0),
    subject("west", -6, 0, 0),
    subject("east", 6, 0, 0),
    subject("below", 0, -6, 0),
    subject("above", 0, 6, 0),
    subject("back", 0, 0, -6),
    subject("fore", 0, 0, 6),
  ];

  function storm(
    props: {
      effects?: IAutoMovieCompiledEffect[];
      camera?: { x: number; y: number; z: number };
      rotation?: IAutoMovieQuaternion;
      far?: number;
      cameraId?: string;
    } = {},
  ): IAutoMovieCompiledShotSource {
    return {
      eventSamples: [],
      scene: {
        id: "storm-scene",
        name: null,
        nodes: SUBJECTS,
        cameras: [
          {
            id: "cam",
            transform: {
              translation: props.camera ?? { x: 0, y: 0, z: 10 },
              rotation: props.rotation ?? FACING_NEGATIVE_Z,
              scale: { x: 1, y: 1, z: 1 },
            },
            fovY: 60,
            near: 0.1,
            far: props.far ?? 100,
            depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
          },
        ],
        lights: [],
      },
      motions: [],
      shot: {
        id: "storm",
        name: null,
        scene: "storm-scene",
        camera: props.cameraId ?? "cam",
        cameraMotion: null,
        performances: [],
        interactions: [],
        objectMotions: [],
        duration: 4,
      },
      models: [{ ...createModel(null), id: "prop" }],
      formations: [],
      instanceSets: [],
      formationMotions: [],
      formationSlotMotions: [],
      effects: props.effects ?? [effect("gust", 1, 3)],
    };
  }

  const PRODUCTION: Pick<IAutoMovieProductionDesign, "frameFormat"> = {
    frameFormat: { width: 200, height: 100, fps: 24, colorSpace: "srgb" },
  };

  function query(
    request: Partial<Extract<IAutoMovieGeometryQuery, { query: "effect" }>>,
    shot: IAutoMovieCompiledShotSource = storm(),
    production: typeof PRODUCTION | null = PRODUCTION,
  ): ReturnType<typeof AutoMovieFilmObservation.measure> {
    return AutoMovieFilmObservation.measure({
      request: {
        query: "effect",
        zone: "haze",
        shot: "storm",
        time: 2,
        ...request,
      },
      design: {
        production,
        world: null,
        formations: new Map(),
        shots: new Map(),
      },
      compiled: new Map([["storm", shot]]),
    });
  }

  function measure(...args: Parameters<typeof query>): Record<string, number | string | boolean> {
    const result: ReturnType<typeof query> = query(...args);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.equal(result.value.kind, "measurement");
    return result.value.values;
  }

  test("the density of a cloud does not depend on the camera or on how many particles are drawn", (): void => {
    const thinned = (budget: IAutoMovieEffectRecipe["budget"]): ReturnType<typeof measure> =>
      measure({}, storm({ effects: [{ ...effect("gust", 1, 3), recipe: { ...RECIPE, budget } }] }));
    const whole: ReturnType<typeof measure> = measure({});
    const count: number = whole.liveParticleCount as number;
    assert.equal(whole.particleCount, count);
    assert.equal(whole.density, count / 1_000);
    // The camera stands ten metres away, beyond the thinning distance of one.
    for (const [budget, most] of [
      [{ maxParticles: 100, lodDistance: 1 }, count - 1],
      [{ maxParticles: 2, lodDistance: 1_000 }, 2],
    ] as const) {
      const few: ReturnType<typeof measure> = thinned(budget);
      assert.ok((few.particleCount as number) <= most);
      assert.equal(few.liveParticleCount, count);
      assert.equal(few.density, whole.density);
    }
  });

  /**
   * An effect query samples its zone's compiled stream at the asked time and
   * reports density, subject-root inclusion, the length of the central camera ray
   * inside the zone and the light its particles let through.
   *
   * The stream's own sampler decides its particles; this query composes them.
   * Every composed value is hand arithmetic on the ten-metre cube: its volume is
   * 1,000 cubic metres, a camera ten metres out on +z looking down -Z passes
   * through ten metres of it and stands ten metres from its centre. What one
   * particle takes from one sight line is tested beside that measure; here the
   * answers are held to what follows from it.
   *
   * Scenarios:
   *
   * 1. At 2 s, inside the cue, the stream is active with the sampler's particles;
   *    density, opacity range, camera distance, crossing length and the
   *    representative frame follow by hand, and of seven subjects only the one
   *    inside the cube is counted, each of the other six lying past a different
   *    face. Each subject in the picture has its mean and its least share
   *    of light, and the risk is the largest mean share lost.
   * 2. Without subjects none are counted. At half a second, outside the cue, the
   *    zone's only stream is still the one measured, it is inactive, and all
   *    light passes.
   * 3. The crossing length stops at the camera's far plane, is zero for a camera
   *    beside the cube looking parallel to one of its faces, and zero for a
   *    camera looking away from it.
   * 4. A zone with no stream, a time between two streams of one zone, an invalid or
   *    late time, an absent shot, an absent camera, a missing production frame
   *    format, an absent subject and a repeated one each refuse.
   */
  test("an effect query samples its zone's compiled stream at the asked time and reports density, subject-root inclusion, the camera ray's crossing and the light that passes", (): void => {
    const reference: IAutoMovieEffectSample = AutoMovieKinematicsSequence.prepareEffectSample(effect("gust", 1, 3))(
      2,
      10,
    );
    const inside: ReturnType<typeof measure> = measure({
      subjects: SUBJECTS.map((node: IAutoMovieSceneNode): string => node.id),
    });
    const count: number = reference.particles.length;
    assert.deepEqual(namedFacts([
        [
          "sampledParticles",
          (): boolean =>
            count > 0 && inside.particleCount === count && inside.active === true,
        ],
        [
          "sampledTime",
          (): boolean =>
            nclose(inside.sampledTime as number, 2, 0) &&
            inside.representativeFrame === 48,
        ],
        [
          "cap",
          (): boolean =>
            inside.particleCap === 100 &&
            nclose(inside.intensity as number, 1, 0),
        ],
        [
          "density",
          (): boolean => nclose(inside.density as number, count / 1_000, 1e-15),
        ],
        [
          "opacity",
          (): boolean =>
            nclose(inside.minimumOpacity as number, 0.2, 1e-15) &&
            nclose(inside.maximumOpacity as number, 0.6, 1e-15),
        ],
        [
          "cameraDistance",
          (): boolean => nclose(inside.cameraDistance as number, 10, 0),
        ],
        [
          "crossing",
          (): boolean =>
            nclose(inside.cameraIntersectionLength as number, 10, 1e-12),
        ],
        [
          "risk",
          (): boolean => {
            const means: number[] = Object.keys(inside)
              .filter((key) => key.startsWith("transmittance:"))
              .map((key) => inside[key] as number);
            return (
              means.length > 0 &&
              means.every((mean) => mean > 0 && mean <= 1) &&
              (inside["leastTransmittance:inside"] as number) <=
                (inside["transmittance:inside"] as number) &&
              nclose(
                inside.visibilityRisk as number,
                1 - Math.min(...means),
                1e-12,
              )
            );
          },
        ],
        [
          "picture",
          (): boolean =>
            (inside.pictureTransmittance as number) < 1 &&
            (inside.pictureTransmittance as number) > 0.4 &&
            nclose(
              measure({}).visibilityRisk as number,
              1 - (inside.pictureTransmittance as number),
              1e-12,
            ),
        ],
        [
          "subjects",
          (): boolean => inside.subjectCount === 7 && inside.subjectsInside === 1,
        ],
        [
          "digest",
          (): boolean => inside.effectDigest === `sha256:${"e".repeat(64)}`,
        ],
      ]), {
        sampledParticles: true,
        sampledTime: true,
        cap: true,
        density: true,
        opacity: true,
        cameraDistance: true,
        crossing: true,
        risk: true,
        picture: true,
        subjects: true,
        digest: true,
      }, "an effect query composes the sampled stream with hand geometry");

    const early: ReturnType<typeof measure> = measure({ time: 0.5 });
    assert.deepEqual(namedFacts([
        [
          "noSubjects",
          (): boolean =>
            measure({}).subjectCount === 0 && measure({}).subjectsInside === 0,
        ],
        [
          "onlyStreamInactive",
          (): boolean =>
            early.active === false &&
            early.particleCount === 0 &&
            early.pictureTransmittance === 1 &&
            early.visibilityRisk === 0 &&
            early.representativeFrame === 12,
        ],
        [
          "farPlane",
          (): boolean =>
            nclose(
              measure({}, storm({ far: 12 })).cameraIntersectionLength as number,
              7,
              1e-12,
            ),
        ],
        [
          "besideAndParallel",
          (): boolean =>
            nclose(
              measure({}, storm({ camera: { x: 7, y: 0, z: 10 } }))
                .cameraIntersectionLength as number,
              0,
              0,
            ),
        ],
        [
          "endpointTouchHasNoLength",
          (): boolean =>
            nclose(
              measure({}, storm({ far: 5 })).cameraIntersectionLength as number,
              0,
              0,
            ),
        ],
        [
          "lookingAway",
          (): boolean =>
            nclose(
              measure(
                {},
                storm({ camera: { x: 7, y: 0, z: 10 }, rotation: TURNED_AWAY }),
              ).cameraIntersectionLength as number,
              0,
              0,
            ),
        ],
      ]), {
        noSubjects: true,
        onlyStreamInactive: true,
        farPlane: true,
        besideAndParallel: true,
        endpointTouchHasNoLength: true,
        lookingAway: true,
      }, "an effect query measures the only stream of its zone and clips the camera ray");

    assert.deepEqual(namedFacts([
        [
          "noStream",
          (): boolean =>
            isMeasurementRefusal(
              query({ zone: "calm" }),
              "$input.request.zone",
              'Shot "storm" has no compiled effect cue for zone "calm"',
            ),
        ],
        [
          "betweenStreams",
          (): boolean =>
            isMeasurementRefusal(
              query(
                { time: 0.5 },
                storm({
                  effects: [effect("gust", 1, 3), effect("squall", 3.5, 4)],
                }),
              ),
              "$input.request.zone",
              'Shot "storm" has no unambiguous effect cue for zone "haze" at 0.5s',
            ),
        ],
        [
          "negativeTime",
          (): boolean =>
            isMeasurementRefusal(
              query({ time: -1 }),
              "$input.request.time",
              "Effect sample time -1 is invalid",
            ),
        ],
        [
          "lateTime",
          (): boolean =>
            isMeasurementRefusal(
              query({ time: 5 }),
              "$input.request.time",
              'Effect sample time 5 exceeds shot "storm" duration 4',
            ),
        ],
        [
          "absentShot",
          (): boolean =>
            isMeasurementRefusal(
              query({ shot: "calm-shot" }),
              "$input.request.shot",
              'Shot "calm-shot" has no current compiled source',
            ),
        ],
        [
          "absentCamera",
          (): boolean =>
            isMeasurementRefusal(
              query({}, storm({ cameraId: "gone" })),
              "$input.request.shot",
              'Shot "storm" has no current compiled camera "gone"',
            ),
        ],
        [
          "noProduction",
          (): boolean =>
            isMeasurementRefusal(
              query({}, storm(), null),
              "$input.design.production",
              "Effect measurement requires current production frame format. Restore production design and compile.",
            ),
        ],
        [
          "absentSubject",
          (): boolean =>
            isMeasurementRefusal(
              query({ subjects: ["nobody"] }),
              "$input.actors[0]",
              'Actor "nobody" does not exist in shot "storm"',
            ),
        ],
        [
          "repeatedSubjects",
          (): boolean =>
            isMeasurementRefusal(
              query({ subjects: ["inside", "inside"] }),
              "$input.request.subjects",
              "must be unique compiled scene-node ids",
            ),
        ],
      ]), {
        noStream: true,
        betweenStreams: true,
        negativeTime: true,
        lateTime: true,
        absentShot: true,
        absentCamera: true,
        noProduction: true,
        absentSubject: true,
        repeatedSubjects: true,
      }, "an effect query refuses what it cannot measure");
  });
});
