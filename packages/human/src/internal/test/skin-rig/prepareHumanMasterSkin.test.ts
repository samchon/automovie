import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "./bindHumanTube";
import { createHumanTestMasterGenerator } from "./createHumanTestMasterGenerator";
import { createHumanTubeConstruction } from "./createHumanTubeConstruction";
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
});
