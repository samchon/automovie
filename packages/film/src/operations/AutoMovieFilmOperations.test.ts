import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieShot,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../index";
import { HORSE_SITES, horseMotion } from "../internal/test/staged/horseMotion";
import { postMotion } from "../internal/test/staged/postMotion";

function makeFilm(
  members: readonly object[],
  motions: ReadonlyMap<string, IAutoMovieStagedMotion>,
): IAutoMovieCompilerFilm {
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => definition.execute(context, key);
    },
  };
  const bind = AutoMovieFilmOperations.install(registry);
  const context: IAutoMovieCompilerQueryContext = {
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
    service<Input, Output>(_name: string, fn: (input: Input) => Output, input: Input): Output {
      return fn(input);
    },
  };
  const request: IAutoMovieCompilerRequest = {
    model: {
      product: () => ({ success: false, value: null, errors: [] }),
    } as unknown as IAutoMovieCompilerModel,
    environment: {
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
  test("compiles films over two unrelated rigs and layouts and explains shots without a value", (): void => {
    const tolerance = { distance: 0.001, angle: 0.1, time: 0.001 };
    const post = postMotion({ x: 0, y: 1, z: 0 }, { x: 0.5, y: 0, z: 0 });
    const horse = horseMotion([15, -15, -10, 10]);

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
    );

    const postView = film.view("postShot", 1);
    assert.ok(postView.success, JSON.stringify(postView));
    assert.ok(Number.isFinite(postView.value.camera.position.z));

    const horseView = film.view("horseShot", 1);
    assert.ok(horseView.success, JSON.stringify(horseView));
    assert.ok(Number.isFinite(horseView.value.camera.position.x));
    assert.notDeepEqual(postView.value.camera.position, horseView.value.camera.position);

    // Shot whose scene points to a missing staging has nothing to compile and states why.
    const broken = film.view("brokenShot", 0.5);
    assert.equal(broken.success, false);
    assert.equal(broken.value, null);
    assert.ok(broken.errors.length > 0);
  });
});
