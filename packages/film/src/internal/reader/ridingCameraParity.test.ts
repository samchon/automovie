import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { postMotion } from "../test/staged/postMotion";

test("riding camera parent maintains exact camera, probe, push and read parity at nonzero first seek and return to rest (#8811)", (): void => {
  // Moving carrier "car" starts at rest (2, 1, 3) at t = 0 and rises at +2 m/s along Y -> (2, 5, 3) at t = 2.
  const baseMotion = postMotion({ x: 2, y: 1, z: 3 }, { x: 0, y: 2, z: 0 });
  const envDecl = {
    type: "environment" as const,
    id: "shaft-env",
    entries: [],
    space: {
      type: "space" as const,
      id: "shaft-root",
      places: [
        {
          name: "car",
          use: {
            part: {
              type: "leaf" as const,
              element: {
                shape: { type: "box" as const, width: 2, height: 2, depth: 2 },
                weight: { type: "measured" as const, kg: 200 },
                color: "#808080",
                roughness: 0.5,
              },
              ports: {},
            },
          },
          frame: {
            xyz: [2, 1, 3] as [number, number, number],
            xyzw: [0, 0, 0, 1] as [number, number, number, number],
          },
        },
      ],
      children: [
        {
          name: "cabin",
          frame: {
            xyz: [2, 1, 3] as [number, number, number],
            xyzw: [0, 0, 0, 1] as [number, number, number, number],
          },
          ride: { part: ["car"] as [string, ...string[]] },
          space: { type: "space" as const, id: "cabin-space", places: [] },
        },
      ],
    },
  };
  const compiledEnv = {
    id: "shaft-env",
    key: "k-shaft-env",
    placements: [
      {
        id: "car",
        entryId: "car",
        path: ["car"] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
      {
        id: "cabin/lamp",
        entryId: "cabin",
        path: ["cabin", "lamp"] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: { x: 3, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
    ],
    spaces: [
      {
        id: "cabin",
        path: ["cabin"] as readonly [string, ...string[]],
        surfaces: [],
        frame: { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    ],
  };

  function runParityCase(withPush: boolean) {
    const shot = {
      type: "shot" as const,
      id: "lift-shot",
      name: null,
      scene: { type: "reference" as const, target: "scene" as const, id: "sc" },
      subjects: [],
      source: {
        start: { type: "second" as const, seconds: 0 },
        end: { type: "second" as const, seconds: 4 },
      },
      placement: {
        type: "fixed" as const,
        frame: { position: { x: 0, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        anchor: ["cabin", "cam"] as readonly [string, ...string[]],
      },
      solve: { type: "track" as const },
      lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
      focus: { type: "distance" as const, metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: withPush
        ? {
            type: "push" as const,
            radius: 0.1,
            safe: { type: "anchor" as const, anchor: ["cabin", "safe"] as readonly [string, ...string[]] },
          }
        : { type: "refuse" as const, radius: 0.1 },
      lightSet: null,
    };

    const members: Record<string, unknown>[] = [
      envDecl,
      {
        type: "staging",
        id: "st",
        bodies: [
          {
            id: "post",
            rig: { type: "rig" },
            replaces: { path: ["car"], iterations: [] },
          },
        ],
        tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
      },
      {
        type: "scene",
        id: "sc",
        name: null,
        staging: { type: "reference", target: "staging", id: "st" },
        environment: { type: "reference", target: "environment", id: "shaft-env" },
      },
      shot,
      {
        type: "sequence",
        id: "seq",
        name: "seq",
        rate: { numerator: 2, denominator: 1 },
        entries: [{ type: "play", id: "p0", shot: { type: "reference", target: "shot", id: "lift-shot" } }],
      },
    ];

    function makeMember(item: Record<string, unknown>) {
      return {
        type: item.type,
        id: item.id,
        location: { file: "test.ts", line: 1, column: 1 },
        field: (name: string) =>
          name in item
            ? {
                value: item[name],
                location: { file: "test.ts", line: 1, column: 1 },
                provenance: [],
              }
            : undefined,
      };
    }

    const registry: IAutoMovieCompilerRegistry = {
      register: ({
        execute,
      }: {
        execute: (ctx: unknown, key: unknown) => unknown;
      }) => (ctx: unknown, key: unknown) => execute(ctx, key),
    } as unknown as IAutoMovieCompilerRegistry;
    const factory = AutoMovieFilmOperations.install(registry);
    const request: IAutoMovieCompilerRequest = {
      run: (_site: unknown, op: (ctx: unknown) => unknown) =>
        op({
          service: (_name: string, fn: (input: unknown) => unknown, input: unknown) =>
            fn(input),
          member: (type: string, id: string) => {
            const found = members.find((m) => m.type === type && m.id === id);
            return found ? makeMember(found) : undefined;
          },
          index: (type: string) =>
            members.filter((m) => m.type === type).map((m) => ({ id: m.id as string, scope: [] })),
        }),
      with: (): IAutoMovieCompilerRequest => request,
      model: {
        compile: () => ({ success: true as const, value: null }),
        display: () => ({ success: true as const, value: null }),
      } as unknown as IAutoMovieCompilerRequest["model"],
      environment: {
        compile: () => ({ success: true as const, value: compiledEnv }),
        display: () => ({ success: true as const, value: [] }),
        instances: () => ({ success: true as const, value: [] }),
        lights: () => ({
          success: true as const,
          value: {
            id: "cabin-lights",
            image: null,
            lights: [
              {
                light: {
                  id: "cabin-lamp-light",
                  type: "point" as const,
                  color: { r: 1, g: 1, b: 1, a: 1, hex: null },
                  intensity: 50,
                  transform: {
                    translation: { x: 3, y: 2, z: 3 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                    scale: { x: 1, y: 1, z: 1 },
                  },
                  range: 8,
                  castShadow: false,
                },
                practical: {
                  entryId: "cabin/lamp",
                  partId: "bulb",
                  materialId: "emissive",
                  affordanceId: "bulb",
                  frame: {
                    position: { x: 0, y: 0, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
                channels: [],
              },
            ],
          },
        }),
        lightSets: () => ({ success: true as const, value: [] }),
        anchor: ({ path }: { readonly path: readonly string[] }) => {
          const key = path.join("/");
          if (key === "cabin/cam") {
            return {
              success: true as const,
              value: {
                id: "cabin/cam",
                path,
                frame: { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              },
            };
          }
          if (key === "cabin/safe") {
            return {
              success: true as const,
              value: {
                id: "cabin/safe",
                path,
                frame: { position: { x: 2, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              },
            };
          }
          return { success: false as const, value: null, errors: [] };
        },
        anchors: () => ({ success: true as const, value: [] }),
        collisionWorld: () => ({
          success: true as const,
          value: {
            id: "shaft-env",
            key: "k-shaft-env",
            anchored: [
              // Ceiling beam at y = 6, z = 4 (midway between moving safe z=3 and camera z=5 when t=2!).
              // At t=0 (y=2), beam at y=6 does NOT block; at t=2 (y=6), beam pushes camera back along z!
              {
                id: "beam",
                entryId: "beam",
                partId: "beam-solid",
                anchored: true,
                material: null,
                bounds: { min: { x: 0, y: 5.5, z: 3.8 }, max: { x: 4, y: 6.5, z: 4.2 } },
                frame: { position: { x: 2, y: 6, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                geometry: {
                  kind: "box" as const,
                  halfExtents: { x: 2, y: 0.5, z: 0.2 },
                },
              },
            ],
            movable: [],
          },
        }),
      } as unknown as IAutoMovieCompilerRequest["environment"],
      motion: {} as IAutoMovieCompilerRequest["motion"],
      staging: {
        compile: () => ({
          success: true as const,
          value: {
            motion: baseMotion,
            report: { type: "staging-report", statements: [] },
          },
        }),
        motion: () => ({ success: true as const, value: baseMotion }),
      },
    } as unknown as IAutoMovieCompilerRequest;

    const film = factory(request);
    const prepared = film.prepare("seq");
    assert.ok(prepared.success && prepared.value !== null);
    return prepared.value;
  }

  // 1. Without push: fresh first read at nonzero t = 2.0 (car moved +4 Y), then return to rest t = 0.0.
  const noPush = runParityCase(false);
  const lay2 = noPush.layer("p0", 2.0);
  const cam2 = noPush.layerCamera("p0", 2.0);
  const probe2 = noPush.layerTime("p0", 2.0);
  assert.ok(lay2.success && cam2.success && probe2.success);
  assert.deepEqual(lay2.value.view.camera.position, { x: 2, y: 6, z: 5 });
  assert.deepEqual(cam2.value.camera.position, lay2.value.view.camera.position);
  assert.deepEqual(lay2.value.view.ridingPlacementDeltas?.["cabin/lamp"]?.position, { x: 0, y: 4, z: 0 });
  assert.deepEqual(lay2.value.view.lighting?.lights[0]?.light.transform.translation, { x: 3, y: 6, z: 3 });
  assert.equal(probe2.value, 2.0);

  // Between-sample post (t = 1.25 between 2 fps grid samples 1.0 and 1.5 -> car at +2.5 Y):
  // exact parity across layer, layerCamera, lighting and probe!
  const layMid = noPush.layer("p0", 1.25);
  const camMid = noPush.layerCamera("p0", 1.25);
  const probeMid = noPush.layerTime("p0", 1.25);
  assert.ok(layMid.success && camMid.success && probeMid.success);
  assert.deepEqual(layMid.value.view.camera.position, { x: 2, y: 4.5, z: 5 });
  assert.deepEqual(camMid.value.camera.position, layMid.value.view.camera.position);
  assert.deepEqual(layMid.value.view.lighting?.lights[0]?.light.transform.translation, { x: 3, y: 4.5, z: 3 });
  assert.equal(probeMid.value, 1.25);

  // Return to rest at t = 0.0: exact parity, rest lighting & empty ridingPlacementDeltas!
  const lay0 = noPush.layer("p0", 0.0);
  const cam0 = noPush.layerCamera("p0", 0.0);
  assert.ok(lay0.success && cam0.success);
  assert.deepEqual(lay0.value.view.camera.position, { x: 2, y: 2, z: 5 });
  assert.deepEqual(cam0.value.camera.position, lay0.value.view.camera.position);
  assert.deepEqual(lay0.value.view.lighting?.lights[0]?.light.transform.translation, { x: 3, y: 2, z: 3 });
  assert.deepEqual(lay0.value.view.ridingPlacementDeltas, {});

  // 2. With push: at t = 2.0 beam at y=6, z=3.8..4.2 intercepts moving safe->camera ray, pushing z < 5 identically for layer & layerCamera;
  //    at t = 0.0 beam at y=6 does NOT block y=2 ray, so camera stays at unpushed (2, 2, 5)!
  const withPush = runParityCase(true);
  const pushLay2 = withPush.layer("p0", 2.0);
  const pushCam2 = withPush.layerCamera("p0", 2.0);
  const pushProbe2 = withPush.layerTime("p0", 2.0);
  assert.ok(pushLay2.success && pushCam2.success && pushProbe2.success);
  assert.ok(pushLay2.value.view.camera.position.z < 4.0, "moving camera is pushed clear of beam at y=6");
  assert.deepEqual(pushCam2.value.camera.position, pushLay2.value.view.camera.position);

  const pushLay0 = withPush.layer("p0", 0.0);
  const pushCam0 = withPush.layerCamera("p0", 0.0);
  assert.ok(pushLay0.success && pushCam0.success);
  assert.deepEqual(pushLay0.value.view.camera.position, { x: 2, y: 2, z: 5 });
  assert.deepEqual(pushCam0.value.camera.position, pushLay0.value.view.camera.position);
});
