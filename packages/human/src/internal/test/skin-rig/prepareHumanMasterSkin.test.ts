import {
  AutoMovieCompiler,
  type IAutoMovieCompilerGenerator,
} from "@automovie/compiler";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "./bindHumanTube";
import { createHumanTestMasterGenerator } from "./createHumanTestMasterGenerator";
import { createHumanTubeConstruction } from "./createHumanTubeConstruction";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";
import { prepareHumanMasterPackedSurface } from "./prepareHumanMasterPackedSurface";
import { prepareHumanMasterSkin } from "./prepareHumanMasterSkin";
import { restoreHumanMasterSkin } from "./restoreHumanMasterSkin";

/** Stop when the compiler selects the real builder, before constructing a whole person. */
function checkDefaultMiss(shared: ReturnType<typeof AutoMovieCompiler.createSharedStore>): void {
  const cold = new Error("Cold master surface");
  for (const generator of [undefined, HUMAN_TEST_MASTER_GENERATOR]) {
    assert.throws(() => prepareHumanMasterPackedSurface(HUMAN_TEST_PEOPLE.averageWoman, {
      shared, generator,
      observe({ name, type }) {
        if (name === "human.test.masterSurface" && type === "execute") throw cold;
      },
    }), (error: unknown) => error === cold, "A tube must not answer a default surface request");
  }
}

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
    const buildSurface = () => ({
      success: true as const,
      value: {
        ...baseConstruction,
        mesh: {
          positions: Float64Array.from(baseConstruction.mesh.positions),
          indices: Uint32Array.from(baseConstruction.mesh.indices),
          coordinates: Float64Array.from(baseConstruction.mesh.coordinates),
          owners: [...baseConstruction.mesh.owners],
        },
      },
    });
    const tube = () => createHumanTestMasterGenerator({
      version: "target-tube",
      buildSurface,
      bindSkin: () => structuredClone(templateWithTarget),
    });

    // A registered answer is already detached. Its nested buffers must
    // remain the ones that the compiler handed the reader.
    for (const generator of [undefined, HUMAN_TEST_MASTER_GENERATOR]) {
      const returned = restoreHumanMasterSkin(templateWithTarget, generator);
      assert.equal(returned.bodyMesh, templateWithTarget.bodyMesh);
      assert.equal(returned.coordinates, templateWithTarget.coordinates);
    }
    const rawBacking = structuredClone(templateWithTarget);
    let reads: number = 0;
    const coordinates = rawBacking.coordinates;
    Object.defineProperty(rawBacking, "coordinates", {
      enumerable: true,
      get() {
        ++reads;
        return coordinates;
      },
    });
    const rawCustomGenerator: IAutoMovieCompilerGenerator = {
      products: {
        humanTestMaster: ["skin"],
      } as unknown as IAutoMovieCompilerGenerator["products"],
      install: () => () => ({
        product: (() => ({ success: true, value: rawBacking })) as never,
      }),
    };

    try {
      assert.notEqual(tube().version, HUMAN_TEST_MASTER_GENERATOR.version);
      prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared,
        generator: tube(),
      });
      checkDefaultMiss(shared);

      // The packed input is identical. A builder that omits the extra
      // target still needs its own binding, even with no version supplied.
      for (const version of ["plain-tube", undefined]) {
        const work: string[] = [];
        const generator = createHumanTestMasterGenerator({
          version,
          buildSurface,
          bindSkin: () => ({ ...structuredClone(baseData), stages: [] }),
        });
        const skin = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
          generator, shared,
          observe({ name, type }) {
            if (type === "execute") work.push(name);
          },
        });
        assert.deepEqual(work, ["human.test.masterSurface", "human.test.masterSkin"]);
        assert.deepEqual(skin.bodyMesh, baseData.bodyMesh);
      }

      const originalPos0: number = templateWithTarget.bodyMesh.positions[0]!;
      const originalCoord0: number = templateWithTarget.coordinates[0]!;
      const originalWeight0: number = templateWithTarget.bodyMesh.skin!.weights[0]!;
      const targetIndex: number = templateWithTarget.bodyMesh.targets.length - 1;
      const originalTargetPos0: number =
        templateWithTarget.bodyMesh.targets[targetIndex]!.positions[0]!;

      // Read the registered answer directly so a custom reader's defensive
      // copy cannot mask shared storage escaping the compiler.
      const read = (restoreWith?: IAutoMovieCompilerGenerator) => {
        const work: string[] = [];
        const compiler = new AutoMovieCompiler({
          shared, generators: [tube()],
          observe({ type, name }) {
            if (name.startsWith("human.test.master") && (type === "execute" || type === "reuse"))
              work.push(`${type} ${name}`);
          },
        });
        try {
          const result = compiler.model.product({
            type: "humanTestMaster", id: "master", params: HUMAN_TEST_PEOPLE.averageWoman.params,
          } as never, { type: "skin" });
          assert.ok(result.success);
          assert.deepEqual(work, ["reuse human.test.masterSurface", "reuse human.test.masterSkin"]);
          const data = result.value as unknown as Parameters<typeof restoreHumanMasterSkin>[0];
          const restored = restoreHumanMasterSkin(data, restoreWith);
          assert.equal(restored.bodyMesh, data.bodyMesh);
          assert.equal(restored.coordinates, data.coordinates);
          return restored;
        } finally {
          compiler.close();
        }
      };
      const firstDefault = read();
      const explicitDefault = read(HUMAN_TEST_MASTER_GENERATOR);

      // Mutate typed buffers, typed charts, nested target deltas, and nested arrays.
      firstDefault.bodyMesh.positions[0] = 777;
      firstDefault.coordinates[0] = 888;
      firstDefault.bodyMesh.skin!.weights[0] = 0.12345;
      firstDefault.bodyMesh.targets![targetIndex]!.positions[0] = -555;
      (firstDefault.owners as string[])[0] = "mutated.owner";
      firstDefault.model.parts[0]!.name = "mutated.part";

      // Next session reading from the same shared store after session close
      // stays completely uncorrupted with restored closures.
      const afterDefaultMutation = read();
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
      const fromCustom = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        generator: rawCustomGenerator,
      });

      assert.equal(reads, 1);
      assert.notEqual(fromCustom.coordinates, coordinates);
      assert.notEqual(fromCustom.bodyMesh, rawBacking.bodyMesh);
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
      shared.close();
    }
  });

  test("keeps the person it holds when a full store takes no other, apart from every reader, and reads cold after close", (): void => {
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
    const shiftedTube = () => createHumanTestMasterGenerator({
      version: "shifted-tube",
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

    const seeder = shiftedTube();
    // Measure exact charged bytes for one person so the bounded store fits one person
    // and has no room for a second one.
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
      checkDefaultMiss(bounded);

      const originalPos0: number = firstWoman.bodyMesh.positions[0]!;
      const originalCoord0: number = firstWoman.coordinates[0]!;
      const targetIndex: number = firstWoman.bodyMesh.targets!.length - 1;
      const originalTargetPos0: number =
        firstWoman.bodyMesh.targets![targetIndex]!.positions[0]!;

      // Mutate returned skin buffers and nested target arrays.
      firstWoman.bodyMesh.positions[0] = 4321;
      firstWoman.coordinates[0] = 8765;
      firstWoman.bodyMesh.targets![targetIndex]!.positions[0] = -321;
      (firstWoman.owners as string[])[0] = "mutated.owner";

      // averageMan is built, but his skin does not fit beside that of averageWoman.
      prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageMan, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 2);
      assert.equal(skinBuilds, 2);
      assert.ok(bounded.bytes > 0 && bounded.bytes <= bounded.capacity);

      // averageWoman is read back without a build and without what the first reader wrote.
      const reloadedWoman = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 2);
      assert.equal(skinBuilds, 2);
      assert.equal(reloadedWoman.bodyMesh.positions[0], originalPos0);
      assert.equal(reloadedWoman.coordinates[0], originalCoord0);
      assert.equal(
        reloadedWoman.bodyMesh.targets![targetIndex]!.positions[0],
        originalTargetPos0,
      );
      assert.equal(reloadedWoman.owners[0], templateWithTarget.owners[0]);

      // An independently installed copy of this fixture reuses both entries.
      const kept = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: bounded,
        generator: shiftedTube(),
      });
      assert.equal(surfaceBuilds, 2);
      assert.equal(skinBuilds, 2);
      assert.equal(kept.bodyMesh.positions[0], originalPos0);
      assert.equal(
        kept.bodyMesh.targets![targetIndex]!.positions[0],
        originalTargetPos0,
      );

      // Explicit close clears all entries and leaves subsequent reads cold and isolated.
      bounded.close();
      assert.equal(bounded.size, 0);
      assert.equal(bounded.bytes, 0);
      const afterClose = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
        shared: bounded,
        generator: seeder,
      });
      assert.equal(surfaceBuilds, 3);
      assert.equal(skinBuilds, 3);
      assert.equal(afterClose.bodyMesh.positions[0], originalPos0);
    } finally {
      bounded.close();
    }
  });
});
