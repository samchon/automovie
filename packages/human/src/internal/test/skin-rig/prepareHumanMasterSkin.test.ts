import {
  AutoMovieCompiler,
  type IAutoMovieCompilerGenerator,
} from "@automovie/compiler";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "./bindHumanTube";
import { createHumanTestMasterGenerator } from "./createHumanTestMasterGenerator";
import { createHumanTubeConstruction } from "./createHumanTubeConstruction";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";
import { prepareHumanMasterPackedSurface } from "./prepareHumanMasterPackedSurface";
import { prepareHumanMasterSkin } from "./prepareHumanMasterSkin";

describe("prepareHumanMasterSkin cross-session shared reuse", (): void => {
  test("executes 5 surfaces and 5 skins across 14 reads of 5 people, +1 on new input, detaches mutations and keeps unleased reads cold", (): void => {
    const baseConstruction: IRegisteredHumanConstruction = createHumanTubeConstruction(1, {
      contact: false,
    });
    const template = bindHumanTube(false).skin;
    const {
      coordinate: _coordinate,
      locate: _locate,
      instantiate: _instantiate,
      stages: _stages,
      ...baseData
    } = template;
    const queryExecutions: Record<string, number> = {};
    let surfaceBuilds: number = 0;
    let skinBuilds: number = 0;

    const generator = createHumanTestMasterGenerator({
      buildSurface: (params: IAutoMovieHumanParameters) => {
        ++surfaceBuilds;
        const shift: number = (params.body.anatomy.stature ?? 1700) / 10_000;
        const positions: Float64Array = Float64Array.from(
          baseConstruction.mesh.positions,
          (value: number, index: number): number =>
            index === 0 ? value + shift : value,
        );
        const packed: IRegisteredHumanConstruction.IPacked = {
          ...baseConstruction,
          mesh: {
            positions,
            indices: Uint32Array.from(baseConstruction.mesh.indices),
            coordinates: Float64Array.from(baseConstruction.mesh.coordinates),
            owners: [...baseConstruction.mesh.owners],
          },
        };
        return { success: true, value: packed };
      },
      bindSkin: (surface: IRegisteredHumanConstruction.IPacked) => {
        ++skinBuilds;
        const cloned = structuredClone(baseData);
        return {
          ...cloned,
          bodyMesh: {
            ...cloned.bodyMesh,
            positions: Array.from(surface.mesh.positions),
          },
          stages: [],
        };
      },
    });
    const observe = (event: { readonly type: string; readonly name: string }): void => {
      if (event.type === "execute")
        queryExecutions[event.name] = (queryExecutions[event.name] ?? 0) + 1;
    };

    const { averageWoman, averageMan, smallWoman, largeWoman, unequalWoman } =
      HUMAN_TEST_PEOPLE;
    const fourteenReads = [
      averageWoman,
      averageWoman,
      averageWoman,
      averageWoman,
      averageWoman,
      averageWoman,
      averageWoman,
      averageWoman,
      averageMan,
      averageMan,
      averageMan,
      smallWoman,
      largeWoman,
      unequalWoman,
    ] as const;

    humanTestSharedStore.close();
    try {
      // Simulate 14 separate test suites sequentially acquiring and releasing leases
      // in the same worker run: the bounded store remains warm across leases.
      const skins = fourteenReads.map((person) => {
        humanTestSharedStore.acquire();
        try {
          return prepareHumanMasterSkin(person, { generator, observe });
        } finally {
          humanTestSharedStore.release();
        }
      });

      assert.equal(surfaceBuilds, 5);
      assert.equal(skinBuilds, 5);
      assert.equal(queryExecutions["human.test.masterSurface"], 5);
      assert.equal(queryExecutions["human.test.masterSkin"], 5);

      // A packed surface read for an already-prepared person hits without rebuilding.
      humanTestSharedStore.acquire();
      let packedFirst: IRegisteredHumanConstruction.IPacked;
      try {
        packedFirst = prepareHumanMasterPackedSurface(averageWoman, {
          generator,
          observe,
        });
      } finally {
        humanTestSharedStore.release();
      }
      assert.equal(surfaceBuilds, 5);
      assert.equal(skinBuilds, 5);

      // Detached mutation isolation: mutating returned data and buffers never corrupts the store.
      const originalX: number = skins[0]!.bodyMesh.positions[0]!;
      skins[0]!.bodyMesh.positions[0] = 999;
      skins[0]!.coordinates[0] = 999;
      packedFirst.mesh.positions[0] = -999;
      humanTestSharedStore.acquire();
      try {
        const freshSkin = prepareHumanMasterSkin(averageWoman, {
          generator,
          observe,
        });
        const freshPacked = prepareHumanMasterPackedSurface(averageWoman, {
          generator,
          observe,
        });
        assert.equal(freshSkin.bodyMesh.positions[0], originalX);
        assert.equal(freshPacked.mesh.positions[0], originalX);
        assert.equal(freshSkin.coordinates[0], template.coordinates[0]);
        assert.equal(typeof freshSkin.coordinate, "function");
        assert.equal(typeof freshSkin.locate, "function");
        assert.equal(typeof freshSkin.instantiate, "function");
        assert.equal(freshSkin.coordinate(0).owner, template.coordinate(0).owner);
      } finally {
        humanTestSharedStore.release();
      }
      assert.equal(surfaceBuilds, 5);
      assert.equal(skinBuilds, 5);

      // One new input executes exactly +1 surface and +1 skin.
      const edited: IAutoMovieHumanParameters = {
        ...averageWoman.params,
        body: {
          ...averageWoman.params.body,
          anatomy: {
            ...averageWoman.params.body.anatomy,
            stature: (averageWoman.params.body.anatomy.stature ?? 1640) + 15,
          },
        },
      };
      humanTestSharedStore.acquire();
      try {
        const editedSkin = prepareHumanMasterSkin(
          { params: edited },
          { generator, observe },
        );
        assert.notEqual(editedSkin.bodyMesh.positions[0], originalX);
      } finally {
        humanTestSharedStore.release();
      }
      assert.equal(surfaceBuilds, 6);
      assert.equal(skinBuilds, 6);
      assert.equal(queryExecutions["human.test.masterSurface"], 6);
      assert.equal(queryExecutions["human.test.masterSkin"], 6);

      // Unleased cold reads stay completely cold (current() === undefined outside a lease).
      assert.equal(humanTestSharedStore.current(), undefined);
      prepareHumanMasterSkin(averageWoman, { generator, observe });
      assert.equal(surfaceBuilds, 7);
      assert.equal(skinBuilds, 7);
    } finally {
      humanTestSharedStore.close();
    }
  });

  test("skips redundant top-level structuredClone only for the default master generator while isolating sessions, typed buffers, nested targets, and custom generators", (): void => {
    const baseConstruction: IRegisteredHumanConstruction = createHumanTubeConstruction(1, {
      contact: false,
    });
    const template = bindHumanTube(false).skin;
    const {
      coordinate: _coordinate,
      locate: _locate,
      instantiate: _instantiate,
      stages: _stages,
      ...baseData
    } = template;
    const syntheticTarget = {
      name: "synthetic_target",
      indices: Uint32Array.of(0, 1),
      positions: Float32Array.of(0.001, -0.002, 0.003, -0.001, 0.002, -0.003),
      normals: Float32Array.of(0, 0, 0, 0, 0, 0),
    };
    const templateWithTarget = {
      ...baseData,
      stages: [],
      bodyMesh: {
        ...baseData.bodyMesh,
        targets: [...(baseData.bodyMesh.targets ?? []), syntheticTarget],
      },
    };
    const shared = AutoMovieCompiler.createSharedStore({
      version: "master-clone-guard-v1",
    });
    const fastSeeder = createHumanTestMasterGenerator({
      buildSurface: () => ({
        success: true,
        value: {
          ...baseConstruction,
          mesh: {
            positions: Float64Array.from(baseConstruction.mesh.positions),
            indices: Uint32Array.from(baseConstruction.mesh.indices),
            coordinates: Float64Array.from(baseConstruction.mesh.coordinates),
            owners: [...baseConstruction.mesh.owners],
          },
        },
      }),
      bindSkin: () => structuredClone(templateWithTarget),
    });

    const rawBacking = structuredClone(templateWithTarget);
    const rawCustomGenerator: IAutoMovieCompilerGenerator = {
      products: {
        humanTestMaster: ["skin"],
      } as unknown as IAutoMovieCompilerGenerator["products"],
      install: () => () => ({
        product: (() => ({ success: true, value: rawBacking })) as never,
      }),
    };

    try {
      // Seed the shared store with exact `human.test.masterSurface` / `human.test.masterSkin` entries.
      prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared,
        generator: fastSeeder,
      });

      const originalPos0: number = templateWithTarget.bodyMesh.positions[0]!;
      const originalCoord0: number = templateWithTarget.coordinates[0]!;
      const originalWeight0: number = templateWithTarget.bodyMesh.skin!.weights[0]!;
      const targetIndex: number = templateWithTarget.bodyMesh.targets.length - 1;
      const originalTargetPos0: number =
        templateWithTarget.bodyMesh.targets[targetIndex]!.positions[0]!;

      const isSkinObject = (arg: unknown): boolean =>
        typeof arg === "object" &&
        arg !== null &&
        "bodyMesh" in arg &&
        "coordinates" in arg;
      const isSkinResultEnvelope = (arg: unknown): boolean =>
        typeof arg === "object" &&
        arg !== null &&
        "success" in arg &&
        "value" in arg &&
        isSkinObject((arg as { readonly value?: unknown }).value);
      let directSkinClones: number = 0;
      let envelopeSkinClones: number = 0;
      const cloneSpy = vi
        .spyOn(globalThis, "structuredClone")
        .mockImplementation(((value: unknown, options?: StructuredSerializeOptions) => {
          if (isSkinObject(value)) ++directSkinClones;
          if (isSkinResultEnvelope(value)) ++envelopeSkinClones;
          return originalStructuredClone(value, options);
        }) as typeof structuredClone);

      try {
        // Default generator (omitted and explicit): exactly 1 outbound compiler
        // clone of the skin payload envelope and 0 redundant 2nd copies.
        directSkinClones = 0;
        envelopeSkinClones = 0;
        const firstDefault = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, { shared });
        assert.equal(envelopeSkinClones, 1);
        assert.equal(directSkinClones, 0);

        directSkinClones = 0;
        envelopeSkinClones = 0;
        const explicitDefault = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
          shared,
          generator: HUMAN_TEST_MASTER_GENERATOR,
        });
        assert.equal(envelopeSkinClones, 1);
        assert.equal(directSkinClones, 0);

        // Mutate typed buffers, typed charts, nested target deltas, and nested arrays.
        firstDefault.bodyMesh.positions[0] = 777;
        firstDefault.coordinates[0] = 888;
        firstDefault.bodyMesh.skin!.weights[0] = 0.12345;
        firstDefault.bodyMesh.targets![targetIndex]!.positions[0] = -555;
        (firstDefault.owners as string[])[0] = "mutated.owner";
        firstDefault.model.parts[0]!.name = "mutated.part";

        // Next session reading from the same shared store after session close
        // stays completely uncorrupted with restored closures.
        const afterDefaultMutation = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
          shared,
        });
        assert.equal(explicitDefault.bodyMesh.positions[0], originalPos0);
        assert.equal(afterDefaultMutation.bodyMesh.positions[0], originalPos0);
        assert.equal(afterDefaultMutation.coordinates[0], originalCoord0);
        assert.equal(afterDefaultMutation.bodyMesh.skin!.weights[0], originalWeight0);
        assert.equal(
          afterDefaultMutation.bodyMesh.targets![targetIndex]!.positions[0],
          originalTargetPos0,
        );
        assert.equal(afterDefaultMutation.owners[0], templateWithTarget.owners[0]);
        assert.equal(
          afterDefaultMutation.model.parts[0]!.name,
          templateWithTarget.model.parts[0]!.name,
        );
        assert.equal(typeof afterDefaultMutation.coordinate, "function");
        assert.equal(typeof afterDefaultMutation.locate, "function");
        assert.equal(typeof afterDefaultMutation.instantiate, "function");
        assert.equal(
          afterDefaultMutation.coordinate(0).owner,
          template.coordinate(0).owner,
        );

        // Injected custom aliasing generator (bypassing registry.register):
        // defensive top-level structuredClone still runs so caller mutations stay isolated.
        directSkinClones = 0;
        const fromCustom = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
          generator: rawCustomGenerator,
        });
        assert.equal(directSkinClones, 1);

        // Mutating the custom-generator return value never mutates the generator's backing object.
        fromCustom.bodyMesh.positions[0] = -999;
        fromCustom.coordinates[0] = -888;
        fromCustom.bodyMesh.skin!.weights[0] = 0.54321;
        fromCustom.bodyMesh.targets![targetIndex]!.positions[0] = 444;
        assert.equal(rawBacking.bodyMesh.positions[0], originalPos0);
        assert.equal(rawBacking.coordinates[0], originalCoord0);
        assert.equal(rawBacking.bodyMesh.skin!.weights[0], originalWeight0);
        assert.equal(
          rawBacking.bodyMesh.targets[targetIndex]!.positions[0],
          originalTargetPos0,
        );
      } finally {
        cloneSpy.mockRestore();
      }
    } finally {
      shared.close();
    }
  });

  test("enforces forced SIEVE eviction, post-eviction isolation, and post-close cold reads", (): void => {
    const baseConstruction: IRegisteredHumanConstruction = createHumanTubeConstruction(1, {
      contact: false,
    });
    const template = bindHumanTube(false).skin;
    const {
      coordinate: _coordinate,
      locate: _locate,
      instantiate: _instantiate,
      stages: _stages,
      ...baseData
    } = template;
    const syntheticTarget = {
      name: "eviction_target",
      indices: Uint32Array.of(0, 1),
      positions: Float32Array.of(0.002, -0.001, 0.004, -0.002, 0.001, -0.004),
      normals: Float32Array.of(0, 0, 0, 0, 0, 0),
    };
    const templateWithTarget = {
      ...baseData,
      stages: [],
      bodyMesh: {
        ...baseData.bodyMesh,
        targets: [...(baseData.bodyMesh.targets ?? []), syntheticTarget],
      },
    };
    let surfaceBuilds: number = 0;
    let skinBuilds: number = 0;
    const seeder = createHumanTestMasterGenerator({
      buildSurface: (params: IAutoMovieHumanParameters) => {
        ++surfaceBuilds;
        const shift: number = (params.body.anatomy.stature ?? 1700) / 10_000;
        return {
          success: true,
          value: {
            ...baseConstruction,
            mesh: {
              positions: Float64Array.from(
                baseConstruction.mesh.positions,
                (value: number, index: number): number =>
                  index === 0 ? value + shift : value,
              ),
              indices: Uint32Array.from(baseConstruction.mesh.indices),
              coordinates: Float64Array.from(baseConstruction.mesh.coordinates),
              owners: [...baseConstruction.mesh.owners],
            },
          },
        };
      },
      bindSkin: (surface: IRegisteredHumanConstruction.IPacked) => {
        ++skinBuilds;
        const cloned = structuredClone(templateWithTarget);
        return {
          ...cloned,
          bodyMesh: {
            ...cloned.bodyMesh,
            positions: Array.from(surface.mesh.positions),
          },
        };
      },
    });

    // Measure exact charged bytes for one person so the bounded store fits one person
    // and is forced to SIEVE-evict it when a second person is cached.
    const probe = AutoMovieCompiler.createSharedStore({
      version: "master-evict-probe-v1",
    });
    let onePersonBytes: number = 0;
    try {
      prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: probe,
        generator: seeder,
      });
      onePersonBytes = probe.bytes;
    } finally {
      probe.close();
    }
    assert.ok(onePersonBytes > 0);
    surfaceBuilds = 0;
    skinBuilds = 0;

    const bounded = AutoMovieCompiler.createSharedStore({
      capacity: Math.floor(onePersonBytes * 1.4),
      version: "master-evict-guard-v1",
    });
    try {
      const firstWoman = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 1);
      assert.equal(skinBuilds, 1);
      assert.ok(bounded.bytes > 0 && bounded.bytes <= bounded.capacity);

      const originalPos0: number = firstWoman.bodyMesh.positions[0]!;
      const originalCoord0: number = firstWoman.coordinates[0]!;
      const targetIndex: number = firstWoman.bodyMesh.targets!.length - 1;
      const originalTargetPos0: number =
        firstWoman.bodyMesh.targets![targetIndex]!.positions[0]!;

      // Mutate returned pre-eviction skin buffers and nested target arrays.
      firstWoman.bodyMesh.positions[0] = 4321;
      firstWoman.coordinates[0] = 8765;
      firstWoman.bodyMesh.targets![targetIndex]!.positions[0] = -321;
      (firstWoman.owners as string[])[0] = "evicted.mutated.owner";

      // Loading averageMan exceeds 1.4x capacity and forces SIEVE eviction of averageWoman.
      prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageMan, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 2);
      assert.equal(skinBuilds, 2);
      assert.ok(bounded.bytes > 0 && bounded.bytes <= bounded.capacity);

      // Re-reading averageWoman must miss and re-execute (+1 surface & skin) cleanly without mutation bleed.
      const reloadedWoman = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 3);
      assert.equal(skinBuilds, 3);
      assert.equal(reloadedWoman.bodyMesh.positions[0], originalPos0);
      assert.equal(reloadedWoman.coordinates[0], originalCoord0);
      assert.equal(
        reloadedWoman.bodyMesh.targets![targetIndex]!.positions[0],
        originalTargetPos0,
      );
      assert.equal(reloadedWoman.owners[0], templateWithTarget.owners[0]);

      // Default HUMAN_TEST_MASTER_GENERATOR reading the newly re-cached entry still performs
      // 1 outbound compiler clone and 0 redundant direct clones, with full isolation.
      const isSkinObject = (arg: unknown): boolean =>
        typeof arg === "object" &&
        arg !== null &&
        "bodyMesh" in arg &&
        "coordinates" in arg;
      const isSkinResultEnvelope = (arg: unknown): boolean =>
        typeof arg === "object" &&
        arg !== null &&
        "success" in arg &&
        "value" in arg &&
        isSkinObject((arg as { readonly value?: unknown }).value);
      let directSkinClones: number = 0;
      let envelopeSkinClones: number = 0;
      const cloneSpy = vi
        .spyOn(globalThis, "structuredClone")
        .mockImplementation(((value: unknown, options?: StructuredSerializeOptions) => {
          if (isSkinObject(value)) ++directSkinClones;
          if (isSkinResultEnvelope(value)) ++envelopeSkinClones;
          return originalStructuredClone(value, options);
        }) as typeof structuredClone);
      try {
        const defaultAfterEvict = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
          shared: bounded,
        });
        assert.equal(envelopeSkinClones, 1);
        assert.equal(directSkinClones, 0);
        assert.equal(defaultAfterEvict.bodyMesh.positions[0], originalPos0);
        assert.equal(
          defaultAfterEvict.bodyMesh.targets![targetIndex]!.positions[0],
          originalTargetPos0,
        );
      } finally {
        cloneSpy.mockRestore();
      }

      // Explicit close clears all entries and leaves subsequent reads cold and isolated.
      bounded.close();
      assert.equal(bounded.size, 0);
      assert.equal(bounded.bytes, 0);
      const afterClose = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 4);
      assert.equal(skinBuilds, 4);
      assert.equal(afterClose.bodyMesh.positions[0], originalPos0);
    } finally {
      bounded.close();
    }
  });
});

const originalStructuredClone: typeof structuredClone = globalThis.structuredClone;
