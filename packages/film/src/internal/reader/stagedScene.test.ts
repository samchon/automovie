import { vclose } from "@automovie/config";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmView,
  IAutoMovieSequence,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import type { filmQueries } from "../binding/filmQueries";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { ISceneReader } from "./ISceneReader";
import { prepareProduction } from "./prepareProduction";
import { publishView } from "./publishView";
import { stagedScene } from "./stagedScene";

test("a site of a placement that a body stands for is read on the link that carries it", (): void => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(
    postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }),
    { replaces: new Map([["post", { path: ["post"], iterations: [] }]]), placements: [{ id: "post", path: ["post"], iterations: [], frame }] },
  );
  assert.ok(scene.success);
  const [post] = stagedScene(scene.value).read(1)!.moved;
  // The flag is one metre out on the arm, which stands 30 degrees about the up axis.
  assert.ok(vclose(post!.carried({ id: "flag" })!.position, { x: -2 + Math.sqrt(3) / 2, y: 0, z: -0.5 }, 1e-12));
  assert.ok(vclose(post!.carried({ id: "arm" })!.position, { x: -2, y: 0, z: 0 }, 1e-12));
  assert.equal(post!.carried({ id: "handle" }), null);
});

test("a view of a staged scene has its bodies where they are at that second", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(motion);
  assert.ok(scene.success);
  const reader: ISceneReader = stagedScene(scene.value);
  const read: ISceneReader.ISample | null = reader.read(1);
  assert.ok(read);
  const shown: IAutoMovieFilmView = publishView({ shotId: "shot", shotSecond: 1, ...read.view() } as unknown as IAutoMovieFilmView);
  // The post has gone from -4 m to -2 m.
  const [post] = shown.staged!.sample.bodies;
  assert.ok(post?.type === "present");
  assert.ok(vclose(AutoMovieKinematicsStagedSampling.linkFrame(post, 0).position, { x: -2, y: 0, z: 0 }, 1e-12));
  assert.equal(shown.staged!.motion, motion);
  assert.equal(reader.read(4.1), null);
});

test("shows every declared plant once", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  const playA = {
    type: "play",
    id: "play-a",
    shot: { type: "reference", target: "shot", id: "shot-a" },
    trim: { type: "seconds", start: 0, duration: 1 },
    playbackRate: 1,
    transition: null,
  } as const;
  const playB = {
    type: "play",
    id: "play-b",
    shot: { type: "reference", target: "shot", id: "shot-b" },
    trim: { type: "seconds", start: 1, duration: 1 },
    playbackRate: 1,
    transition: null,
  } as const;
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "d1-plants-seq",
    name: null,
    type: "sequence",
    rate: { numerator: 24, denominator: 1 },
    entries: [playA, playB],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(4), events: [] };
  const edit = layoutEdit(sequence, new Map([["play-a", source], ["play-b", source]]));
  assert.ok(edit.success);

  const tenPlantsSet: IAutoMovieCompilerEnvironment.IInstances = {
    path: ["land", "plantings", "grove"],
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    prototypes: [{ id: "oak", model: { key: "pub:oak" } as IAutoMovieCompilerEnvironment.IPrototype["model"] }],
    transforms: Array.from({ length: 10 }, (_, i) => ({
      id: `oak-${i}`,
      prototype: "oak",
      translation: { x: 4 + i * 5, y: 0, z: 8 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    })),
  };

  const makeBinding = (shotId: string): IBinding =>
    ({
      scene: { target: "scene", id: "park-scene", scope: [] },
      environment: { target: "environment", id: "park", scope: [] },
      range: source,
      shot: {
        id: shotId,
        subjects: [],
        events: [],
        flames: [],
        surfaces: [],
        graphics: [],
        lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        focus: { type: "distance", metres: 10 },
        clearance: { type: "refuse", radius: 0 },
        placement: {
          type: "fixed",
          frame: { position: { x: 25, y: 5, z: 30 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        solve: { type: "track" },
        lightSet: null,
      },
      staging: {
        selection: { target: "staging", id: "park-stage" },
        tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 },
        replaces: new Map(),
        grounds: new Set(),
        asked: { staging: { target: "staging", id: "park-stage" } },
        compiled: { motion, report: { statements: [] } },
      },
    }) as unknown as IBinding;

  let instanceReads: number = 0;
  const request: IAutoMovieCompilerRequest = {
    environment: {
      compile: () => ({
        success: true,
        value: {
          id: "park",
          layout: {
            placements: tenPlantsSet.transforms.map((t) => ({
              id: `land/plantings/grove/${t.id}`,
              path: ["land", "plantings", "grove", t.id],
              iterations: [],
              frame: { position: t.translation, rotation: t.rotation },
              bounds: null,
            })),
            anchors: [],
            ways: [],
            waters: [],
            rooms: [],
          },
        },
      }),
      display: () => ({ success: true, value: [] }),
      instances: () => {
        ++instanceReads;
        return { success: true, value: [tenPlantsSet] };
      },
      lights: () => ({ success: true, value: null }),
    },
  } as unknown as IAutoMovieCompilerRequest;

  const queries: ReturnType<typeof filmQueries> = {
    projection: (_req: unknown, l: Parameters<typeof projection>[0]) => ({ success: true, value: projection(l) }),
    exposure: (_req: unknown, inp: Parameters<typeof exposure>[0]) => ({ success: true, value: exposure(inp) }),
    placement: (_req: unknown, key: Parameters<typeof placeCamera>[0]) => ({ success: true, value: placeCamera(key) }),
  } as unknown as ReturnType<typeof filmQueries>;

  const prepared = prepareProduction(request, queries, {
    edit: edit.value,
    sequence,
    bindings: new Map([["play-a", makeBinding("shot-a")], ["play-b", makeBinding("shot-b")]]),
  });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  assert.equal(instanceReads, 1);

  const frameA = prepared.value.read(0.5);
  const frameB = prepared.value.read(1.5);
  assert.ok(frameA.success && frameB.success);
  if (frameA.value.picture.type !== "play" || frameB.value.picture.type !== "play")
    throw new Error("expected play pictures");

  const addressesA: readonly string[] = (frameA.value.picture.view.instances ?? []).flatMap((s) =>
    s.transforms.map((t) => `${s.path.join("/")}/${t.id}`),
  );
  assert.equal(addressesA.length, 10);
  assert.equal(new Set(addressesA).size, 10);
  assert.strictEqual(frameA.value.picture.view.instances, frameB.value.picture.view.instances);
});
