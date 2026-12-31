import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieFilmLayer,
  IAutoMovieProductionSoundEvent,
  IAutoMovieWorkObserver,
  IAutoMovieRigidTransform,
  IAutoMovieSequenceShot,
  IAutoMovieShot,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieFilmCamera,
  AutoMovieFilmOperations,
  AutoMovieFilmPresentation,
  AutoMovieFilmSound,
} from "../index";
import { picturePoint } from "../internal/camera/picturePoint";
import { masterMixedSound } from "../internal/sound-limiting/masterMixedSound";
import { mixProductionSound } from "../internal/sound-rendering/mixProductionSound";
import { createInteriorAcousticTestInputs } from "../internal/test/engine/audio/createInteriorAcousticTestInputs";
import { recordFilmWork } from "../internal/test/recordFilmWork";
import { createLineReceipt } from "../internal/test/engine/audio/createLineReceipt";
import { HORSE_SITES, horseMotion } from "../internal/test/staged/horseMotion";
import { pairMotion } from "../internal/test/staged/pairMotion";
import { postMotion } from "../internal/test/staged/postMotion";

function makeFilm(
  members: readonly object[],
  motions: ReadonlyMap<string, IAutoMovieStagedMotion>,
  services: Map<string, unknown> = new Map(),
  options?: {
    readonly environment?: IAutoMovieCompilerEnvironment;
    readonly frame?: (value: unknown) => unknown;
    readonly work?: IAutoMovieCompilerRequest["work"];
  },
): IAutoMovieCompilerFilm {
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => {
        const result = definition.execute(context, key);
        return definition.name === "film.frame" && options?.frame
          ? options.frame(result.value) as typeof result
          : result;
      };
    },
  };
  const bind = AutoMovieFilmOperations.install(registry);
  const context: IAutoMovieCompilerQueryContext = {
    ...(options?.work && { work: options.work }),
    digest: (): string => "sha256:0",
    size: (): number => 0,
    index: (): readonly never[] => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
      const found = scope.length
        ? undefined
        : members.find((item) => {
            const record = item as Record<string, unknown>;
            return record.type === target && record.id === id;
          });
      return found
        ? ({
            id,
            field: (name: string) => ({
              value: (found as Record<string, unknown>)[name],
            }),
          } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
        : undefined;
    },
    service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output {
      services.set(name, fn);
      return fn(input);
    },
  };
  const request: IAutoMovieCompilerRequest = {
    ...(options?.work && { work: options.work }),
    model: {
      product: () => ({ success: false, value: null, errors: [] }),
    } as unknown as IAutoMovieCompilerModel,
    environment: options?.environment ?? {
      compile: () => ({ success: false, value: null, errors: [] }),
    } as unknown as IAutoMovieCompilerEnvironment,
    motion: {} as IAutoMovieCompilerMotion,
    staging: {
      compile: ({ staging }: { readonly staging: { readonly id: string } }) => {
        const motion = motions.get(staging.id);
        return motion
          ? { success: true, value: { motion, diagnostics: [] } }
          : { success: false, value: null, errors: [] };
      },
    } as unknown as IAutoMovieCompilerRequest["staging"],
    with: (): IAutoMovieCompilerRequest => request,
    run: (_site, evaluate) => evaluate(context) as never,
  };
  return bind(request);
}

function makeShot(
  id: string,
  sceneId: string,
  bodyId: string,
  sites: readonly string[],
  bearing: { readonly x: number; readonly y: number; readonly z: number },
): IAutoMovieShot {
  return {
    type: "shot",
    id,
    name: null,
    scene: { type: "reference", target: "scene", id: sceneId },
    source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
    lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
    focus: { type: "distance", metres: 4 },
    exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.2 },
    solve: { type: "continuous" },
    subjects: [
      {
        id: "focus",
        frames: sites.map((site) => ({ type: "body" as const, body: bodyId, frame: site })),
        hard: null,
        dead: null,
      },
    ],
    placement: {
      type: "single",
      region: "focus",
      bearing,
      top: 0.2,
      bottom: 0.8,
      point: { x: 0.5, y: 0.5 },
      up: { x: 0, y: 1, z: 0 },
    },
  } as unknown as IAutoMovieShot;
}

describe("AutoMovieFilmOperations.install", (): void => {
  test("a retained reader selects the current trial for new sound work only", (): void => {
    let active: IAutoMovieWorkObserver | undefined;
    const film = makeFilm([{
      type: "sequence", id: "sound", name: null, rate: { numerator: 24, denominator: 1 },
      entries: [{ type: "gap", id: "a", frames: 1, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }],
    }], new Map(), new Map(), { work: () => active });
    const prepared = film.prepare("sound");
    assert.ok(prepared.success);
    const first = recordFilmWork();
    active = first.observer;
    const events = film.sound(prepared.value);
    assert.deepEqual(events, { success: true, value: { events: [] } });
    assert.equal(first.counts.operations, 1);
    const later = recordFilmWork();
    active = later.observer;
    assert.deepEqual(film.sound(prepared.value), events);
    assert.equal(later.counts.operations, 0);
    const event: IAutoMovieProductionSoundEvent = {
      ...createInteriorAcousticTestInputs().soundPlan().events[0]!,
      sound: { source: {
        type: "graph", seconds: 4 / 48_000,
        node: { type: "filter", pass: "low", hz: 1_000, input: { type: "oscillator", hz: 12_000 } },
      } },
    };
    const input: AutoMovieFilmSound.IMixFilmProps = {
      production: prepared.value, events: { events: [event] },
      frameRate: { numerator: 24, denominator: 1 }, totalFrames: 1,
      sound: { speakers: [], lines: [], cues: [] },
      recordings: { lines: new Map(), assets: new Map() },
    };
    const mixed = AutoMovieFilmSound.mixFilm(input);
    assert.ok(mixed.value.pcm.some((sample) => sample !== 0));
    active = undefined;
    assert.deepEqual(mixed, AutoMovieFilmSound.mixFilm(input));
    // Four oscillator outputs, one coefficient set, four biquad steps
    // and four stereo accumulation steps.
    const mixing = recordFilmWork();
    const mix = mixProductionSound(
      { plan: mixed.value.plan }, undefined, undefined, undefined, mixing.observer,
    );
    assert.equal(mixing.counts.dependencies, 2);
    assert.equal(mixing.counts.operations, 65);
    assert.equal(mixing.counts.traversed, 256);
    // The current trial also pays for the master, and for nothing else.
    const mastering = recordFilmWork();
    masterMixedSound(mixed.value.plan, mix.value.pcm, mix.value.loudness, mastering.observer);
    assert.ok(mastering.counts.operations > 0);
    for (const resource of ["dependencies", "operations", "traversed", "attempts"] as const)
      assert.equal(later.counts[resource], mixing.counts[resource] + mastering.counts[resource], resource);
    assert.equal(later.counts.live, 0);
    assert.equal(first.counts.operations, 1);
  });

  /** Count the input placement reads of a full motion sample, excluding preparation. */
  function production(
    continuity: readonly IAutoMovieSequenceShot.IContinuity[],
    blend: boolean,
    actor: "post" | "horse",
    failRead?: number,
  ) {
    const motion = actor === "post"
      ? postMotion({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 })
      : horseMotion([15, -15, -10, 10]);
    let placements = 0;
    const bodies = motion.bodies.map((body) => ({
      ...body,
      get placements() {
        if (++placements === failRead) throw new Error("Interrupted pose read");
        return body.placements;
      },
    }));
    const entries = ["first", "second"].map((id, i) => ({
      type: "play", id, shot: { type: "reference", target: "shot", id },
      trim: { type: "seconds", start: blend ? 1 : i, duration: blend ? 1.25 : 1 },
      playbackRate: 1,
      transition: blend && i === 0 ? { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.25 } : null,
      continuity: i === 0 ? [] : continuity,
    }));
    const film = makeFilm([
      { type: "staging", id: "stage", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        bodies: [{ id: actor, rig: { type: "rig", id: actor } }] },
      { type: "scene", id: "yard", name: null, environment: null, staging: { type: "reference", target: "staging", id: "stage" } },
      ...entries.map(({ id }, i) => ({
        ...makeShot(id, "yard", actor, [], { x: 0, y: 0, z: 1 }),
        source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 4 } },
        subjects: [], lightSet: null,
        placement: { type: "fixed", frame: { position: { x: i, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      })),
      { type: "sequence", id: "edit", name: null, rate: { numerator: 24, denominator: 1 }, entries },
    ], new Map([["stage", { ...motion, bodies }]]));
    if (failRead !== undefined) assert.throws(() => film.prepare("edit"), /Interrupted pose read/u);
    const prepared = film.prepare("edit");
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    return { reader: prepared.value, findings: prepared.warnings ?? [], reads: () => placements };
  }

  for (const [node, link] of [["post", "arm"], ["horse", "hindRight"]] as const) {
    test(`a hard cut after an interrupted read gets a fresh pair for ${node}`, (): void => {
      const requirements = [
        { node: "absent", component: "translation", tolerance: 0 },
        { node, component: "rotation", link, tolerance: 0.01 },
        { node, component: "translation", link, tolerance: 0 },
      ] as const;
      const empty = production([], false, node);
      const fresh = production(requirements, false, node);
      assert.equal(fresh.reads() - empty.reads(), 2);
      for (const side of [1, 2]) {
        const interrupted: number = empty.reads() + side;
        const next = production(requirements, false, node, interrupted);
        assert.equal(next.reads() - interrupted, fresh.reads());
        assert.deepEqual(next.findings, fresh.findings);
        assert.deepEqual(next.reader.cuts, fresh.reader.cuts);
        assert.deepEqual(next.reader.continuity, fresh.reader.continuity);
      }
    });

    test(`hard cut shares two pose reads across continuity requirements for ${node}`, (): void => {
      const requirements = [
        { node, component: "translation", tolerance: 0 },
        { node, component: "rotation", link, tolerance: 0.01 },
        { node, component: "translation", link, tolerance: 0 },
      ] as const;
      const empty = production([], false, node);
      const one = production([requirements[0]], false, node);
      const all = production(requirements, false, node);
      const reversed = production([...requirements].reverse(), false, node);
      assert.deepEqual(all.findings, []);
      assert.deepEqual(all.reader.cuts, empty.reader.cuts);
      assert.deepEqual(all.reader.continuity, [...reversed.reader.continuity].reverse());
      assert.deepEqual(all.reader.continuity.map(({ entryId, component, compared, part }) =>
        [entryId, component, compared, part]), [
        ["second", "translation", "links", node === "post" ? "post" : "trunk"],
        ["second", "rotation", "links", link],
        ["second", "translation", "links", link],
      ]);
      for (const item of all.reader.continuity) assert.ok(item.change <= item.tolerance);
      const absent = production([
        { node, component: "weights", link, tolerance: 0 },
        { node: "absent", component: "translation", tolerance: 0 },
      ], false, node);
      assert.deepEqual(absent.findings.map(({ segments }) => segments), [
        ["entries", 1, "continuity", 0], ["entries", 1, "continuity", 1],
      ]);
      const work = [absent, one, all, reversed].map((run) => run.reads() - empty.reads());
      assert.deepEqual(work, [0, 2, 2, 2]);
    });

    test(`transition clocks match both full views without materializing the poses for ${node}`, (): void => {
      const { reader, reads, findings } = production([], true, node);
      assert.deepEqual(findings, []);
      const start = reads();
      const plan = reader.plan(1.25);
      const planned = reads() - start;
      const picture = reader.read(1.25);
      const full = reads() - start - planned;
      assert.ok(plan.success && picture.success);
      assert.equal(plan.value.shown, "second");
      assert.equal(plan.value.live, "second");
      assert.deepEqual(plan.warnings, picture.warnings);
      assert.ok(picture.value.picture.type === "blend" && plan.value.picture.type === "blend");
      assert.deepEqual(plan.value.picture.weights, [0.5, 0.5]);
      for (const [which, second] of [["outgoing", 2.25], ["incoming", 1]] as const) {
        const layer: IAutoMovieFilmLayer = picture.value.picture[which];
        const entryId: string = layer.entryId;
        assert.equal(layer.view.shotSecond, second);
        assert.equal(layer.view.staged.sample.second, second);
        assert.deepEqual(plan.value.picture[which], {
          type: "play", entryId, view: { shotId: entryId, shotSecond: second },
        });
        assert.deepEqual(reader.layer(entryId, 1.25).value, layer);
        assert.equal(reader.layerTime(entryId, 1.25).value, second);
      }
      assert.deepEqual([planned, full], [0, 2]);
    });
  }

  for (const keyed of [false, true])
    for (const mode of ["success", "warning", "partial", "no anchor", "no camera"] as const)
      test(`shot findings follow ${keyed ? "keyed" : "fixed"} placement with ${mode}`, (): void => {
        const rotation = { x: 0, y: 0, z: 0, w: 1 };
        const station = (x: number) => ({
          type: "fixed", anchor: ["rail", String(x)],
          frame: { rotation, position: { x, y: 0, z: 4 } },
        } as const);
        const shot = {
          ...makeShot("s", "yard", "post", ["top", "base"], { x: 0, y: 0, z: 1 }),
          lightSet: null,
          placement: keyed
            ? { type: "keys", keys: [0, 2].map((seconds) => ({ seconds, placement: station(seconds) })) }
            : station(0),
        };
        const expected: IAutoMovieCompilerFinding[] = [];
        const visits: string[] = [];
        function reply(producer: string, value: unknown, unavailable: boolean) {
          visits.push(producer);
          if (mode === "success") return { success: true, value };
          const error = mode === "partial" || unavailable;
          const cause = {
            domain: "compiler", producer, kind: producer === "film.frame" ? "service" : "stale",
            severity: error ? "error" : "warning", segments: ["placement"], value: null,
            expected: "A resolved transform", reason: producer + " reported a change", fix: "Refresh the binding.",
            path: "", sources: [], iterations: [],
          } as const;
          expected.push(cause);
          return error
            ? { success: false, value: unavailable ? null : value, errors: [cause] }
            : { success: true, value, warnings: [cause] };
        }
        const environment = {
          compile: () => ({ success: true, value: { placements: [] } }),
          collisionWorld: () => ({ success: true, value: { anchored: [], movable: [] } }),
          display: () => ({ success: true, value: [] }),
          lights: () => ({ success: true, value: { lights: [] } }),
          anchor: ({ path }: { path: readonly string[] }) =>
            reply("anchor-" + path[1], { path, frame: { rotation, position: { x: 8, y: 0, z: 0 } } }, mode === "no anchor"),
        } as unknown as IAutoMovieCompilerEnvironment;
        const motion = postMotion({ x: 0, y: 1, z: 0 }, { x: 0.5, y: 0, z: 0 });
        const film = makeFilm([
          { type: "staging", id: "stage", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
            bodies: [{ id: "post", rig: { type: "rig", id: "post" } }] },
          { type: "scene", id: "yard", name: null, environment: { type: "reference", target: "environment", id: "deck" },
            staging: { type: "reference", target: "staging", id: "stage" } },
          { type: "environment", id: "deck" }, shot,
        ], new Map([["stage", motion]]), new Map(), {
          environment,
          frame: (value) => reply("film.frame", value, mode === "no camera"),
        });
        const reader = film.display("s");
        assert.deepEqual(visits, keyed ? ["anchor-0", "anchor-2", "film.frame"] : ["anchor-0", "film.frame"]);
        assert.equal(reader.success, keyed || mode !== "no camera");
        if (reader.success) {
          const views = reader.value.batch([1, 0.5, 1]);
          assert.deepEqual(views[0], views[2]);
          for (const [index, view] of views.entries()) {
            assert.ok(view.success);
            const second = index === 1 ? 0.5 : 1;
            assert.equal(view.value.shotSecond, second);
            assert.deepEqual(view.value.camera, {
              rotation, position: { x: (mode === "no anchor" ? 0 : 8) + (keyed ? second : 0), y: 0, z: 4 },
            });
            assert.equal(view.value.staged.sample.second, second);
            assert.deepEqual(view.warnings ?? [], []);
          }
        }
        const findings = [...(reader.success ? [] : reader.errors), ...(reader.warnings ?? [])];
        const reported = findings.filter((one) => one.producer === "film.frame" || one.causes?.length);
        const ordered = [...expected.filter(({ severity }) => severity === "error"),
          ...expected.filter(({ severity }) => severity === "warning")];
        assert.deepEqual(reported.map((one) => one.causes?.[0] ?? one), ordered);
        assert.deepEqual(reported.map(({ segments }) => segments[0]), ordered.map(() => "placement"));
        assert.equal(visits.length, keyed ? 3 : 2);
      });

  for (const actor of ["post", "horse"] as const)
    for (const mode of ["warning", "partial", "missing"] as const)
      test(`single framing retains the ${mode} reason while following ${actor}`, (): void => {
        const moving = actor === "post";
        const motion = moving
          ? postMotion({ x: 0, y: 1, z: 0 }, { x: 0.5, y: 0, z: 0 })
          : horseMotion([15, -15, -10, 10]);
        const members = [
          { type: "staging", id: "stage", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
            bodies: [{ id: actor, rig: { type: "rig", id: actor } }] },
          { type: "scene", id: "yard", name: null, environment: null,
            staging: { type: "reference", target: "staging", id: "stage" } },
          { ...makeShot("s", "yard", actor, moving ? ["top", "base", "flag"] : HORSE_SITES,
            moving ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 }), lightSet: null },
        ];
        const motions = new Map([["stage", motion]]);
        const reason: IAutoMovieCompilerFinding = {
          domain: "compiler", kind: "service", producer: "film.frame", value: null,
          path: "", segments: [], sources: [], iterations: [],
          severity: mode === "warning" ? "warning" : "error",
          expected: "A resolved camera", reason: "The gate changed.", fix: "Refresh the gate.",
        };
        let calls = 0;
        function draw(film: IAutoMovieCompilerFilm) {
          const prepared = film.display("s");
          assert.ok(prepared.success);
          const frames = prepared.value.batch([1, 0.5, 1]).map((answer) => {
            assert.ok(answer.success);
            assert.deepEqual(answer.warnings ?? [], []);
            const { camera, staged, shotSecond } = answer.value;
            return { camera, sample: staged.sample, shotSecond };
          });
          return { frames, findings: prepared.warnings ?? [] };
        }
        const control = draw(makeFilm(members, motions));
        const actual = draw(makeFilm(members, motions, new Map(), {
          frame(value) {
            ++calls;
            return mode === "warning"
              ? { success: true, value, warnings: [reason] }
              : { success: false, value: mode === "missing" ? null : value, errors: [reason] };
          },
        }));
        assert.equal(calls, 1);
        assert.deepEqual(control.findings, []);
        assert.deepEqual(actual.frames, control.frames);
        assert.deepEqual(actual.frames.map(({ shotSecond }) => shotSecond), [1, 0.5, 1]);
        const retained = actual.findings.filter((one) => one.producer === "film.frame" || one.causes?.length);
        assert.deepEqual(retained.map((one) => one.causes?.[0] ?? one), [reason]);
        assert.deepEqual(retained.map(({ segments }) => segments), [["placement"]]);
      });

  for (const [actor, sites, depth] of [
    ["post", ["top", "base"], 0.5],
    ["horse", ["dock", "poll"], 0.925],
  ] as const)
    for (const solve of [{ type: "hold", seconds: 0.5 }, { type: "track" }] as const)
      for (const clipped of [false, true])
        test(`group framing reports ${clipped ? "clipped" : "visible"} ${actor} through ${solve.type} shots`, (): void => {
          // A square gate of width twice its focal length covers twice
          // its depth in each axis. The post spans 1 m in Y and the
          // trunk marks span 1.85 m in X. Both pairs lie on z = 0.
          const motion = actor === "post"
            ? postMotion({ x: 0, y: 1, z: 0 }, { x: 0.5, y: 0, z: 0 })
            : horseMotion([15, -15, -10, 10]);
          const ranges = clipped
            ? [[0.125, depth / 2], [depth * 2, 4]]
            : [[0.125, 4], [0.125, depth], [depth, 4]];
          const diagnostics = [];
          for (const [near, far] of ranges) {
            const film = makeFilm([
              { type: "staging", id: "stage", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
                bodies: [{ id: actor, rig: { type: "rig", id: actor } }] },
              { type: "scene", id: "yard", name: null, environment: null,
                staging: { type: "reference", target: "staging", id: "stage" } },
              {
                ...makeShot("s", "yard", actor, sites, { x: 0, y: 0, z: 1 }),
                solve, lightSet: null,
                lens: { near, far, focalLength: 16, sensorWidth: 32, sensorHeight: 32, shiftX: 0, shiftY: 0 },
                placement: { type: "group", regions: ["focus"], orientation: { x: 0, y: 0, z: 0, w: 1 } },
              },
            ], new Map([["stage", motion]]));
            const shot = film.display("s");
            assert.equal(shot.success, !clipped || solve.type === "track");
            const findings = shot.success ? shot.warnings ?? [] : shot.errors;
            assert.deepEqual(findings.map(({ severity, kind, producer, segments }) =>
              [severity, kind, producer, segments]), clipped ? [["error", "framing", "film.prepare", ["placement"]]] : []);
            if (clipped) diagnostics.push(findings[0]!.reason);
            if (!shot.success) {
              assert.equal(shot.value, null);
              continue;
            }
            for (const view of shot.value.batch([1, 0.5, 1])) {
              if (clipped) {
                assert.ok(!view.success);
                assert.equal(view.value, null);
                assert.deepEqual(view.errors.map(({ kind, segments }) => [kind, segments]), [["framing", ["placement"]]]);
                diagnostics.push(view.errors[0]!.reason);
              } else {
                assert.ok(view.success);
                assert.deepEqual(view.warnings ?? [], []);
                assert.ok(Math.abs(view.value.camera.position.z - depth) <= Number.EPSILON);
                assert.equal(view.value.projection.near, near);
                assert.equal(view.value.projection.far, far);
              }
            }
          }
          for (const reason of diagnostics) assert.match(reason, /clip/iu);
        });

  test("compiles films over two unrelated rigs and layouts and explains shots without a value", (): void => {
    const tolerance = { distance: 0.001, angle: 0.1, time: 0.001 };
    const post = postMotion({ x: 0, y: 1, z: 0 }, { x: 0.5, y: 0, z: 0 });
    const horse = horseMotion([15, -15, -10, 10]);

    const services = new Map<string, unknown>();
    const film = makeFilm(
      [
        { type: "staging", id: "postStaging", tolerance, bodies: [{ id: "post", rig: { type: "rig", id: "post" } }] },
        { type: "staging", id: "horseStaging", tolerance, bodies: [{ id: "horse", rig: { type: "rig", id: "horse" } }] },
        { type: "scene", id: "postScene", name: null, environment: null, staging: { type: "reference", target: "staging", id: "postStaging" } },
        { type: "scene", id: "horseScene", name: null, environment: null, staging: { type: "reference", target: "staging", id: "horseStaging" } },
        { type: "scene", id: "missingStagingScene", name: null, environment: null, staging: { type: "reference", target: "staging", id: "absent" } },
        makeShot("postShot", "postScene", "post", ["top", "base", "flag"], { x: 0, y: 0, z: 1 }),
        makeShot("horseShot", "horseScene", "horse", HORSE_SITES, { x: 1, y: 0, z: 0 }),
        makeShot("brokenShot", "missingStagingScene", "post", ["top"], { x: 0, y: 0, z: 1 }),
      ],
      new Map([
        ["postStaging", post],
        ["horseStaging", horse],
      ]),
      services,
    );

    const postView = film.view("postShot", 1);
    assert.ok(postView.success, JSON.stringify(postView));
    // A metre on z = 0 fills 60% of the 24 mm gate at 50 mm focal length.
    assert.ok(Math.abs(postView.value.camera.position.z - 125 / 36) < 1e-12);

    const horseView = film.view("horseShot", 1);
    assert.ok(horseView.success, JSON.stringify(horseView));
    // Looking down -X, both the poll at 1.1 m and the dock at -0.75 m
    // must lie between the 0.1 m and 100 m clipping planes.
    const x = horseView.value.camera.position.x;
    assert.ok(x >= 1.2 && x <= 99.25);
    assert.notDeepEqual(postView.value.camera.position, horseView.value.camera.position);

    const renamed = makeFilm(
      [
        makeShot("cameraZ", "roomY", "targetX", ["top", "base", "flag"], { x: 0, y: 0, z: 1 }),
        { type: "scene", id: "roomY", name: null, environment: null, staging: { type: "reference", target: "staging", id: "movementW" } },
        { type: "staging", id: "movementW", tolerance, bodies: [{ id: "targetX", rig: { type: "rig", id: "post" } }] },
      ],
      new Map([["movementW", { ...post, bodies: post.bodies.map((body) => ({ ...body, id: "targetX" })) }]]),
    ).view("cameraZ", 1);
    assert.ok(renamed.success, JSON.stringify(renamed));
    assert.deepEqual(renamed.value.camera, postView.value.camera);
    assert.deepEqual(renamed.value.projection, postView.value.projection);
    assert.equal(renamed.value.exposure, postView.value.exposure);

    // Shot whose scene points to a missing staging has nothing to compile and states why.
    const broken = film.view("brokenShot", 0.5);
    assert.equal(broken.success, false);
    assert.equal(broken.value, null);
    assert.ok(broken.errors.length > 0);

    // The registered functions themselves must be the public service units.
    assert.deepEqual([...services.keys()].sort((a, b) => a < b ? -1 : a > b ? 1 : 0),
      ["film.exposure", "film.frame", "film.projection"]);
    assert.ok(AutoMovieFilmCamera && AutoMovieFilmCamera.projection(postView.value.lens));
    for (const member of ["projection", "exposure", "frame"] as const)
      assert.equal(services.get(`film.${member}`), AutoMovieFilmCamera[member]);
  });

  test("the film of a session offers each operation of the transport, the loudness meter and the lip-sync limits among them", (): void => {
    const film: IAutoMovieCompilerFilm = makeFilm([], new Map());
    // The clock of a session is the public service, and all else is the same function or value.
    const { clock, ...shared } = AutoMovieFilmOperations.transport();
    assert.ok(Object.keys(shared).length >= 8);
    for (const [name, member] of Object.entries(shared))
      assert.deepEqual(film[name as keyof typeof shared], member, name);
    const rate = { numerator: 24, denominator: 1 };
    assert.deepEqual(film.clock.seconds(36, rate), clock.seconds(36, rate));

    assert.deepEqual(film.lipSyncLimits, { leadMilliseconds: -45, lagMilliseconds: 125 });
    // EBU Tech 3341 case 1: a tone of 1 kHz with peaks at -23 dBFS on two channels reads -23 LUFS.
    const meter = film.createLoudnessMeter(2, 48_000);
    meter.push(Float32Array.from({ length: 96_000 }, (_, index) =>
      0.0707945784 * Math.sin(2 * Math.PI * 1_000 * Math.floor(index / 2) / 48_000)));
    assert.ok(Math.abs(meter.measure().integratedLufs! + 23) <= 0.1);
  });

  test("transport provides stateless clock, playback and audioStarts across unrelated rates without a session", (): void => {
    const ops = AutoMovieFilmOperations.transport();
    const ntsc = ops.clock.seconds(30, { numerator: 30000, denominator: 1001 });
    assert.ok(ntsc.success);
    assert.ok(Math.abs(ntsc.value - 1.001) < 1e-12);
    const film24 = ops.clock.frameCount(1, { numerator: 24, denominator: 1 }, "floor");
    assert.ok(film24.success);
    assert.equal(film24.value, 24);
    const step = ops.playback(
      {
        clock: "film",
        interval: [0, 4],
        second: 1,
        grid: null,
        rate: 1,
        mode: "once",
        playing: true,
      },
      0.5,
    );
    assert.ok(step.success);
    assert.equal(step.value.second, 1.5);
    const starts = ops.audioStarts(
      step.value.next,
      [
        {
          id: "cue",
          asset: "tone",
          digest: "d1",
          clock: "film",
          start: 1,
          offset: 0,
          duration: null,
          rate: 1,
          gain: 1,
          pan: 0,
        },
      ],
      [{ asset: "tone", digest: "d1", duration: 3 }],
    );
    assert.ok(starts.success);
    assert.equal(starts.value.length, 1);
    const [first] = starts.value;
    assert.ok(first !== undefined && first.success && first.value !== null);
    assert.equal(first.value.offset, 0.5);
    assert.equal(first.value.duration, 2.5);
    const refused = ops.playback(
      {
        clock: "film",
        interval: [4, 2],
        second: 2,
        grid: null,
        rate: 1,
        mode: "once",
        playing: true,
      },
      0,
    );
    assert.equal(refused.success, false);
    assert.equal(refused.value, null);
  });

  test("playback reports loop wrap separately from once-mode completion and in-interval advance", (): void => {
    const ops = AutoMovieFilmOperations.transport();
    const ntsc24 = { numerator: 24000, denominator: 1001 };

    // Advancing strictly inside the interval does not wrap.
    const inside = ops.playback(
      {
        clock: "film",
        interval: [1, 5],
        second: 2,
        grid: null,
        rate: 1,
        mode: "loop",
        playing: true,
      },
      0.5,
    );
    assert.ok(inside.success);
    assert.equal(inside.value.wrapped, false);
    assert.equal(inside.value.second, 2.5);

    // Reaching or passing interval end in loop mode wraps and reports wrapped = true.
    const looped = ops.playback(
      {
        clock: "film",
        interval: [1, 5],
        second: 4.5,
        grid: { rate: ntsc24, origin: 1 },
        rate: 2,
        mode: "loop",
        playing: true,
      },
      0.5,
    );
    assert.ok(looped.success);
    assert.equal(looped.value.wrapped, true);
    assert.equal(looped.value.next.playing, true);
    assert.equal(looped.value.next.second, 1.5);

    // Reaching interval end in once mode pauses at the left limit with wrapped = false.
    const ended = ops.playback(
      {
        clock: "film",
        interval: [1, 5],
        second: 4.5,
        grid: null,
        rate: 1,
        mode: "once",
        playing: true,
      },
      1,
    );
    assert.ok(ended.success);
    assert.equal(ended.value.wrapped, false);
    assert.equal(ended.value.next.playing, false);
    assert.equal(ended.value.second, 5);
    assert.equal(ended.value.side, "left");

    // A paused clock sitting at the end reports wrapped = false.
    const pausedAtEnd = ops.playback(
      {
        clock: "film",
        interval: [1, 5],
        second: 5,
        grid: null,
        rate: 1,
        mode: "loop",
        playing: false,
      },
      1,
    );
    assert.ok(pausedAtEnd.success);
    assert.equal(pausedAtEnd.value.wrapped, false);
    assert.equal(pausedAtEnd.value.second, 5);
  });

  test("stateless exposes pure inspection, render and retained-production schedule/events/sound without a session", (): void => {
    const pure = AutoMovieFilmOperations.stateless();
    const { reader } = production([], false, "post");
    const film: IAutoMovieCompilerFilm = makeFilm([], new Map());
    for (const key of [
      "crop",
      "pinhole",
      "keypoints",
      "occlusion",
      "boundary",
      "lighting",
      "buildup",
      "attention",
      "sound",
    ] as const)
      assert.equal(pure[key], film[key], key);

    assert.deepEqual(pure.schedule(reader), film.schedule(reader));
    assert.deepEqual(pure.events(reader), film.events(reader));
    assert.deepEqual(pure.sound(reader), film.sound(reader));
    assert.equal(pure.crop().success, true);

    // Positive control: unrecognized production reader is refused as stale/coverage.
    const foreign = {
      type: "production",
      sequenceId: "foreign",
    } as unknown as typeof reader;
    const badSchedule = pure.schedule(foreign);
    assert.equal(badSchedule.success, false);
    assert.equal(badSchedule.errors[0]?.kind, "stale");
    const badEvents = pure.events(foreign);
    assert.equal(badEvents.success, false);
    assert.equal(badEvents.errors[0]?.kind, "stale");
    const badSound = pure.sound(foreign);
    assert.equal(badSound.success, false);
    assert.equal(badSound.errors[0]?.kind, "coverage");
  });

  test("wardrobe to forest prerequisite cut controls: parallax vs locked layer, cut continuity, #8813 held opening and continuous voice (#8834)", (): void => {
    const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;
    const lens = {
      focalLength: 20,
      sensorWidth: 40,
      sensorHeight: 20,
      shiftX: 0,
      shiftY: 0,
      near: 0.1,
      far: 100,
    };
    const pineNear: IAutoMovieVector3 = { x: 0, y: 0, z: -4 };
    const pineFar: IAutoMovieVector3 = { x: 0, y: 0, z: -10 };
    const speakerPos: IAutoMovieVector3 = { x: 2, y: 0, z: -6 };
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const motion: IAutoMovieStagedMotion = pairMotion(
      postMotion(pineNear, zero),
      postMotion(speakerPos, zero),
      "speaker",
    );

    const shotApproach = {
      ...makeShot("wardrobe-approach", "wardrobe-scene", "post", ["top", "base"], { x: 0, y: 0, z: 1 }),
      source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
      lens,
      lightSet: null,
      solve: { type: "track" as const },
      placement: {
        type: "keys" as const,
        keys: [
          {
            seconds: 0,
            placement: {
              type: "fixed" as const,
              frame: { position: { x: 0, y: 0, z: 2 }, rotation: IDENTITY_ROT },
            },
          },
          {
            seconds: 0.5,
            placement: {
              type: "fixed" as const,
              frame: { position: { x: 1.2, y: 0, z: 2 }, rotation: IDENTITY_ROT },
            },
          },
          {
            seconds: 1,
            placement: {
              type: "fixed" as const,
              frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: IDENTITY_ROT },
            },
          },
        ],
      },
    };
    const shotForest = {
      ...makeShot("forest-exit", "wardrobe-scene", "post", ["top", "base"], { x: 0, y: 0, z: 1 }),
      source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
      lens,
      lightSet: null,
      solve: { type: "track" as const },
      placement: {
        type: "fixed" as const,
        frame: { position: { x: 0, y: 0, z: -0.5 }, rotation: IDENTITY_ROT },
      },
    };
    const film: IAutoMovieCompilerFilm = makeFilm(
      [
        {
          type: "staging",
          id: "wardrobe-stage",
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          bodies: [
            { id: "post", rig: { type: "rig", id: "post" } },
            { id: "speaker", rig: { type: "rig", id: "speaker" } },
          ],
        },
        {
          type: "scene",
          id: "wardrobe-scene",
          name: null,
          environment: null,
          staging: { type: "reference", target: "staging", id: "wardrobe-stage" },
        },
        shotApproach,
        shotForest,
        {
          type: "sequence",
          id: "wardrobe-seq",
          name: null,
          rate: { numerator: 24, denominator: 1 },
          entries: [
            {
              type: "play",
              id: "p0",
              shot: { type: "reference", target: "shot", id: "wardrobe-approach" },
              trim: { type: "seconds", start: 0, duration: 1 },
              playbackRate: 1,
              transition: null,
              continuity: [],
            },
            {
              type: "play",
              id: "p1",
              shot: { type: "reference", target: "shot", id: "forest-exit" },
              trim: { type: "seconds", start: 0, duration: 1 },
              playbackRate: 1,
              transition: null,
              continuity: [],
            },
          ],
        },
      ],
      new Map([["wardrobe-stage", motion]]),
    );

    const prepared = film.prepare("wardrobe-seq");
    assert.ok(prepared.success && prepared.value !== null);
    const prod = prepared.value;

    // 1) Initial sight line at t=0: pineNear (z=-4) and pineFar (z=-10) coincide on screen.
    const cam0 = prod.layerCamera("p0", 0);
    assert.ok(cam0.success && cam0.value !== null);
    const pNear0 = picturePoint(cam0.value, pineNear);
    const pFar0 = picturePoint(cam0.value, pineFar);
    assert.ok(pNear0 !== null && pFar0 !== null);
    assert.ok(Math.abs(pNear0.x - 0.5) < 1e-12);
    assert.ok(Math.abs(pFar0.x - 0.5) < 1e-12);

    // 2) Translate eye parallel to the jamb (+1.2 m along X at t=0.5):
    //    staged continuation separates pineNear (u=0.4) and pineFar (u=0.45) by 0.05 parallax;
    //    a locked flat layer at the jamb plane (z=0) fuses both onto one texel with zero parallax.
    const camShift = prod.layerCamera("p0", 0.5);
    assert.ok(camShift.success && camShift.value !== null);
    const pNearShift = picturePoint(camShift.value, pineNear);
    const pFarShift = picturePoint(camShift.value, pineFar);
    assert.ok(pNearShift !== null && pFarShift !== null);
    assert.ok(Math.abs(pNearShift.x - 0.4) < 1e-12);
    assert.ok(Math.abs(pFarShift.x - 0.45) < 1e-12);
    assert.ok(Math.abs(pFarShift.x - pNearShift.x - 0.05) < 1e-12);
    const lockedPlaneTexel: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const pLockedNear = picturePoint(camShift.value, lockedPlaneTexel);
    const pLockedFar = picturePoint(camShift.value, lockedPlaneTexel);
    assert.ok(pLockedNear !== null && pLockedFar !== null);
    assert.equal(pLockedFar.x - pLockedNear.x, 0);

    // 3) Cut boundary at t=1.0: both sides resolve cleanly and keep pineNear centered across the jamb.
    const beforeCut = prod.layer("p0", 1.0);
    const afterCut = prod.layer("p1", 1.0);
    assert.ok(beforeCut.success && afterCut.success);
    assert.ok(Math.abs(picturePoint(beforeCut.value.view, pineNear)!.x - 0.5) < 1e-12);
    assert.ok(Math.abs(picturePoint(afterCut.value.view, pineNear)!.x - 0.5) < 1e-12);

    // 4) Held opening route control under #8813 via public AutoMovieFilmPresentation.prepareCrossingRoute.
    const makeOnePortalGraph = (
      spaceId: string,
      portalId: string,
      kind: "opening" | "landing",
      pos: IAutoMovieVector3,
    ): IAutoMovieEnvironmentRouteGraph => ({
      portals: [
        {
          id: portalId,
          spaceId,
          kind,
          frame: { position: pos, rotation: IDENTITY_ROT },
          width: 1.2,
          height: 2.1,
        },
      ],
      links: [],
    });
    const wardrobeCrossing = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [
        {
          occurrenceId: "wardrobe",
          graph: makeOnePortalGraph("wardrobe", "back-jamb", "opening", { x: 0, y: 0, z: 0 }),
        },
        {
          occurrenceId: "forest",
          graph: makeOnePortalGraph("forest", "clearing-entry", "landing", { x: 0, y: 0, z: -0.2 }),
        },
      ],
      links: [
        {
          id: "wardrobe-opening",
          fromOccurrence: "wardrobe",
          fromPortal: "back-jamb",
          toOccurrence: "forest",
          toPortal: "clearing-entry",
          reach: 0.5,
          control: { name: "wardrobe-door", min: 0.8, max: 1.0 },
        },
      ],
    });
    const heldOpen = wardrobeCrossing.cross({
      from: "wardrobe/back-jamb",
      to: "forest/clearing-entry",
      interval: { start: 0.6, end: 1.4 },
      stepSeconds: 0.4,
      state: {
        portFrame: (occ): IAutoMovieRigidTransform => ({
          position: occ === "wardrobe" ? { x: 0, y: 0, z: 0 } : { x: 0, y: 0, z: -0.2 },
          rotation: IDENTITY_ROT,
        }),
        controlValue: () => 1.0,
        continuousVerdict: () => ({ verdict: "open" }),
      },
    });
    assert.equal(heldOpen.admitted, true);
    assert.equal(heldOpen.verdict, "open");
    assert.equal(heldOpen.continuousCertified, true);

    const doorClosed = wardrobeCrossing.cross({
      from: "wardrobe/back-jamb",
      to: "forest/clearing-entry",
      interval: { start: 0.6, end: 1.4 },
      stepSeconds: 0.4,
      state: {
        portFrame: (occ): IAutoMovieRigidTransform => ({
          position: occ === "wardrobe" ? { x: 0, y: 0, z: 0 } : { x: 0, y: 0, z: -0.2 },
          rotation: IDENTITY_ROT,
        }),
        controlValue: () => 0.0,
      },
    });
    assert.equal(doorClosed.admitted, false);
    assert.equal(doorClosed.verdict, "refused");
    assert.equal(doorClosed.refusals[0]?.kind, "control");

    // 5) Continuous far voice and room tail across the t=1.0 cut (frame 24 at 24 fps).
    const speech = Float32Array.from(
      { length: 24_000 },
      (_: unknown, i: number): number =>
        0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 500 * i) / 48_000),
    );
    const spoken = { receipt: createLineReceipt("forest-voice", speech), samples: speech };
    const voiceMix = AutoMovieFilmSound.mixFilm({
      production: prod,
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 48,
      sound: {
        lines: [
          {
            id: "forest-voice",
            text: "follow the pines",
            language: "en",
            startFrame: 18,
            pcm: "voice.wav",
            receipt: "voice.json",
            source: { type: "body", path: ["speaker"] },
            room: "forest-room",
          },
        ],
        cues: [],
        speakers: [],
        rooms: [
          {
            id: "forest-room",
            size: { volumeCubicMeters: 120, surfaceSquareMeters: 150 },
            reverberationTimeSeconds: 0.6,
            faces: [
              {
                id: "f0",
                outline: [
                  { x: -10, y: -5, z: -12 },
                  { x: 10, y: -5, z: -12 },
                  { x: 10, y: 10, z: -12 },
                  { x: -10, y: 10, z: -12 },
                ],
                absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
              },
            ],
          },
        ],
      },
      recordings: {
        lines: new Map([["forest-voice", { success: true, value: spoken }]]),
        assets: new Map(),
      },
    });
    assert.ok(voiceMix.success);
    assert.equal(voiceMix.value.plan.dialogue.length, 1);
    let preL = 0;
    let preR = 0;
    let postL = 0;
    let postR = 0;
    let tailEnergy = 0;
    for (let f: number = 38_000; f < 46_000; ++f) {
      const l = voiceMix.value.pcm[f * 2]!;
      const r = voiceMix.value.pcm[f * 2 + 1]!;
      preL += l * l;
      preR += r * r;
    }
    for (let f: number = 50_000; f < 58_000; ++f) {
      const l = voiceMix.value.pcm[f * 2]!;
      const r = voiceMix.value.pcm[f * 2 + 1]!;
      postL += l * l;
      postR += r * r;
    }
    for (let f: number = 64_000; f < 76_000; ++f) {
      const l = voiceMix.value.pcm[f * 2]!;
      const r = voiceMix.value.pcm[f * 2 + 1]!;
      tailEnergy += l * l + r * r;
    }
    assert.ok(preR > preL, "far voice at +X pans right before cut");
    assert.ok(postR > postL, "far voice at +X stays panned right after cut");
    assert.ok(tailEnergy > 0, "continuous room tail persists after line ends");
  });

  test("corridor end to start prerequisite cut controls: physical continuation, simultaneous backward sight line, directed #8813 link and non-doubled voice (#8834)", (): void => {
    const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;
    const BACK_ROT = { x: 0, y: 1, z: 0, w: 0 } as const;
    const lens = {
      focalLength: 20,
      sensorWidth: 40,
      sensorHeight: 20,
      shiftX: 0,
      shiftY: 0,
      near: 0.1,
      far: 100,
    };
    // Occurrence 0 (z in [0, -10]) has mark0 at (0.6, 0, -2); staged continuation occurrence 1
    // (z in [-10, -20]) has matching mark1 at (0.6, 0, -12).
    const mark0: IAutoMovieVector3 = { x: 0.6, y: 0, z: -2 };
    const mark1: IAutoMovieVector3 = { x: 0.6, y: 0, z: -12 };
    const speakerPos: IAutoMovieVector3 = { x: 1, y: 0, z: -11 };
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const motion: IAutoMovieStagedMotion = pairMotion(
      postMotion(mark1, zero),
      postMotion(speakerPos, zero),
      "speaker",
    );

    function prepareCorridor(postCutEye: IAutoMovieVector3) {
      const film: IAutoMovieCompilerFilm = makeFilm(
        [
          {
            type: "staging",
            id: "corridor-stage",
            tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
            bodies: [
              { id: "post", rig: { type: "rig", id: "post" } },
              { id: "speaker", rig: { type: "rig", id: "speaker" } },
            ],
          },
          {
            type: "scene",
            id: "corridor-scene",
            name: null,
            environment: null,
            staging: { type: "reference", target: "staging", id: "corridor-stage" },
          },
          {
            ...makeShot("corridor-end", "corridor-scene", "post", ["top", "base"], { x: 0, y: 0, z: 1 }),
            source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
            lens,
            lightSet: null,
            solve: { type: "track" as const },
            placement: {
              type: "fixed" as const,
              frame: { position: { x: 0, y: 0, z: -8 }, rotation: IDENTITY_ROT },
            },
          },
          {
            ...makeShot("corridor-end-back", "corridor-scene", "post", ["top", "base"], { x: 0, y: 0, z: 1 }),
            source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
            lens,
            lightSet: null,
            solve: { type: "track" as const },
            placement: {
              type: "fixed" as const,
              frame: { position: { x: 0, y: 0, z: -8 }, rotation: BACK_ROT },
            },
          },
          {
            ...makeShot("corridor-start", "corridor-scene", "post", ["top", "base"], { x: 0, y: 0, z: 1 }),
            source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
            lens,
            lightSet: null,
            solve: { type: "track" as const },
            placement: {
              type: "fixed" as const,
              frame: { position: postCutEye, rotation: IDENTITY_ROT },
            },
          },
          {
            type: "sequence",
            id: "corridor-seq",
            name: null,
            rate: { numerator: 24, denominator: 1 },
            entries: [
              {
                type: "play",
                id: "p0",
                shot: { type: "reference", target: "shot", id: "corridor-end" },
                trim: { type: "seconds", start: 0, duration: 1 },
                playbackRate: 1,
                transition: null,
                continuity: [],
              },
              {
                type: "play",
                id: "p1",
                shot: { type: "reference", target: "shot", id: "corridor-start" },
                trim: { type: "seconds", start: 0, duration: 1 },
                playbackRate: 1,
                transition: null,
                continuity: [],
              },
            ],
          },
        ],
        new Map([["corridor-stage", motion]]),
      );
      const prod = film.prepare("corridor-seq");
      assert.ok(prod.success && prod.value !== null);
      const backDisp = film.display("corridor-end-back");
      assert.ok(backDisp.success && backDisp.value !== null);
      return { prod: prod.value, backDisp: backDisp.value };
    }

    // 1) Physical continuation cut at t=1.0: identical eye pose relative to jamb matches mark1 (pre-cut) to mark0 (post-cut).
    const matched = prepareCorridor({ x: 0, y: 0, z: 2 });
    const preCut = matched.prod.layer("p0", 1.0);
    const postCut = matched.prod.layer("p1", 1.0);
    assert.ok(preCut.success && postCut.success);
    const preMark1 = picturePoint(preCut.value.view, mark1);
    const postMark0 = picturePoint(postCut.value.view, mark0);
    assert.ok(preMark1 !== null && postMark0 !== null);
    assert.ok(Math.abs(preMark1.x - 0.575) < 1e-12);
    assert.ok(Math.abs(postMark0.x - 0.575) < 1e-12);
    assert.ok(Math.abs(preMark1.y - postMark0.y) < 1e-12);

    // 2) Simultaneous forward and backward sight lines before the cut (t=0.5):
    //    forward ray sees mark1 (occurrence 1) only; backward ray sees mark0 (occurrence 0) only;
    //    changing the post-cut shot at t=1.0 leaves BOTH pre-cut rays bit-for-bit identical.
    const fwd05 = matched.prod.layerCamera("p0", 0.5);
    const back05 = matched.backDisp.read(0.5);
    assert.ok(fwd05.success && back05.success);
    const fwdMark1 = picturePoint(fwd05.value, mark1);
    const backMark0 = picturePoint(back05.value, mark0);
    assert.ok(fwdMark1 !== null && backMark0 !== null);
    assert.equal(picturePoint(fwd05.value, mark0), null);
    assert.equal(picturePoint(back05.value, mark1), null);
    assert.ok(Math.abs(backMark0.x - 0.45) < 1e-12);

    const alteredCut = prepareCorridor({ x: 5, y: 0, z: 2 });
    const fwdAlt = alteredCut.prod.layerCamera("p0", 0.5);
    const backAlt = alteredCut.backDisp.read(0.5);
    assert.ok(fwdAlt.success && backAlt.success);
    assert.ok(Object.is(picturePoint(fwdAlt.value, mark1)?.x, fwdMark1.x));
    assert.ok(Object.is(picturePoint(backAlt.value, mark0)?.x, backMark0.x));

    // 3) Directed #8813 link between distinct corridor occurrences with continuous duration.
    const makeCorridorGraph = (
      spaceId: string,
      zStart: number,
      zEnd: number,
    ): IAutoMovieEnvironmentRouteGraph => ({
      portals: [
        {
          id: "start-jamb",
          spaceId,
          kind: "opening",
          frame: { position: { x: 0, y: 0, z: zStart }, rotation: IDENTITY_ROT },
          width: 1.5,
          height: 2.4,
        },
        {
          id: "end-jamb",
          spaceId,
          kind: "opening",
          frame: { position: { x: 0, y: 0, z: zEnd }, rotation: IDENTITY_ROT },
          width: 1.5,
          height: 2.4,
        },
      ],
      links: [
        {
          connectorId: `${spaceId}-hall`,
          from: "start-jamb",
          to: "end-jamb",
          length: Math.abs(zEnd - zStart),
          fixtureId: null,
          sections: [
            {
              kind: "level",
              spaceId,
              surfaceId: null,
              support: "floor",
              width: 1.5,
              height: 2.4,
              availableStart: null,
              points: [
                { x: 0, y: 0, z: zStart },
                { x: 0, y: 0, z: zEnd },
              ],
            },
          ],
        },
      ],
    });
    const corridorRoute = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [
        { occurrenceId: "corridor-0", graph: makeCorridorGraph("corridor-0", 0, -10) },
        { occurrenceId: "corridor-1", graph: makeCorridorGraph("corridor-1", -10, -20) },
      ],
      links: [
        {
          id: "corridor-seam",
          fromOccurrence: "corridor-0",
          fromPortal: "end-jamb",
          toOccurrence: "corridor-1",
          toPortal: "start-jamb",
          reach: 0.5,
          direction: "from-to",
        },
      ],
    });
    const seamState = {
      portFrame: (): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 0, z: -10 },
        rotation: IDENTITY_ROT,
      }),
      continuousVerdict: () => ({ verdict: "open" as const }),
    };
    const forwardWalk = corridorRoute.cross({
      from: "corridor-0/start-jamb",
      to: "corridor-1/end-jamb",
      interval: { start: 0.5, end: 1.5 },
      stepSeconds: 0.5,
      state: seamState,
    });
    assert.equal(forwardWalk.admitted, true);
    assert.equal(forwardWalk.verdict, "open");
    assert.equal(forwardWalk.continuousCertified, true);

    const reverseWalk = corridorRoute.cross({
      from: "corridor-1/end-jamb",
      to: "corridor-0/start-jamb",
      interval: { start: 0.5, end: 1.5 },
      stepSeconds: 0.5,
      state: seamState,
    });
    assert.equal(reverseWalk.admitted, false);
    assert.equal(reverseWalk.verdict, "refused");
    assert.ok(reverseWalk.refusals.some((r) => r.kind === "one-way"));

    // 4) Single continuous voice across the corridor cut without duplicating the source.
    const speech = Float32Array.from(
      { length: 24_000 },
      (_: unknown, i: number): number =>
        0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 500 * i) / 48_000),
    );
    const spokenA = { receipt: createLineReceipt("hall-voice", speech), samples: speech };
    const spokenB = { receipt: createLineReceipt("hall-voice-dup", speech), samples: speech };
    const corridorRooms = [
      {
        id: "corridor-room",
        size: { volumeCubicMeters: 80, surfaceSquareMeters: 120 },
        reverberationTimeSeconds: 0.6,
        faces: [
          {
            id: "w0",
            outline: [
              { x: -2, y: 0, z: -20 },
              { x: 2, y: 0, z: -20 },
              { x: 2, y: 3, z: -20 },
              { x: -2, y: 3, z: -20 },
            ],
            absorption: { bands: [{ hz: 1000, absorption: 0.15 }] },
          },
        ],
      },
    ];
    const singleVoice = AutoMovieFilmSound.mixFilm({
      production: matched.prod,
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 48,
      sound: {
        lines: [
          {
            id: "hall-voice",
            text: "echo down the hall",
            language: "en",
            startFrame: 18,
            pcm: "hall.wav",
            receipt: "hall.json",
            source: { type: "body", path: ["speaker"] },
            room: "corridor-room",
          },
        ],
        cues: [],
        speakers: [],
        rooms: corridorRooms,
      },
      recordings: {
        lines: new Map([["hall-voice", { success: true, value: spokenA }]]),
        assets: new Map(),
      },
    });
    const doubledControl = AutoMovieFilmSound.mixFilm({
      production: matched.prod,
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 48,
      sound: {
        lines: [
          {
            id: "hall-voice",
            text: "echo down the hall",
            language: "en",
            startFrame: 18,
            pcm: "hall.wav",
            receipt: "hall.json",
            source: { type: "body", path: ["speaker"] },
            room: "corridor-room",
          },
          {
            id: "hall-voice-dup",
            text: "echo down the hall",
            language: "en",
            startFrame: 18,
            pcm: "hall.wav",
            receipt: "hall.json",
            source: { type: "body", path: ["speaker"] },
            room: "corridor-room",
          },
        ],
        cues: [],
        speakers: [],
        rooms: corridorRooms,
      },
      recordings: {
        lines: new Map([
          ["hall-voice", { success: true, value: spokenA }],
          ["hall-voice-dup", { success: true, value: spokenB }],
        ]),
        assets: new Map(),
      },
    });
    assert.ok(singleVoice.success && doubledControl.success);
    assert.equal(singleVoice.value.plan.dialogue.length, 1);
    assert.equal(singleVoice.value.loudness.lines.length, 1);
    assert.equal(doubledControl.value.loudness.lines.length, 2);
    assert.ok(
      singleVoice.value.loudness.master !== undefined &&
        doubledControl.value.loudness.master !== undefined,
    );
    // Single non-duplicated source stays ~6 dB quieter pre-master than a doubled source,
    // so master.gainDb is strictly higher than the doubled control.
    assert.ok(
      singleVoice.value.loudness.master.gainDb >
        doubledControl.value.loudness.master.gainDb + 3,
    );
  });
});
