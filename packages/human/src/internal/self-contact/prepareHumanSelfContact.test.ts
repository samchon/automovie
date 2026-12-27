import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { attachRegisteredSkinTopology } from "../skin-rig/attachRegisteredSkinTopology";
import { restoreHumanSkin } from "../skin-rig/restoreHumanSkin";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import type { IHumanSelfContact } from "./IHumanSelfContact";
import { prepareHumanSelfContact } from "./prepareHumanSelfContact";

test("contact preserves distinct touching rows and explicit cross-part aliases through refits", (): void => {
  const template: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  const centre = template.restBones.find((bone) => bone.bone === "rightEye")!.worldPosition;
  const body: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const eye: number[] = [0, 0, 0, 0.25, 0.25, 1, 0.5, 0.25, 1];
  const crossing: number[] = [...body, 0, 0, 0, 0.25, 0.25, -1, 0.5, 0.25, 1];
  function mesh(positions: number[]): IAutoMovieMesh {
    return { positions, indices: [0, 1, 2], normals: null, uvs: null, skin: null };
  }
  function part(domain: string): IAutoMovieMeshPhysicalVertices {
    return { sources: [{ domain, id: 7 }], vertices: [0, null, null] };
  }
  for (const mode of ["indexed", "published", "separate", "shared", "reserved"]) {
    const bodyMesh: IAutoMovieMesh = mesh(body);
    bodyMesh.skin = {
      method: "linear", joints: ["head"], boneIndices: new Array<number>(12).fill(0),
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    };
    const origin: number[] = [centre.x, centre.y, centre.z];
    const globe: IAutoMovieMesh = mesh(eye.map((x, i) => x - origin[i % 3]!));
    if (mode === "reserved") {
      globe.physicalVertices = part(`human.skin.row.${template.revision}.body`);
      globe.physicalVertices.sources[0]!.id = 0;
    }
    let reads: number = 0;
    if (mode === "shared" || mode === "separate") {
      bodyMesh.physicalVertices = part("host");
      const rows: IAutoMovieMeshPhysicalVertices = part(mode === "shared" ? "host" : "piece");
      Object.defineProperty(globe, "physicalVertices", {
        get(): IAutoMovieMeshPhysicalVertices {
          ++reads;
          return rows;
        },
      });
    }
    const prepared: IAutoMovieHumanPreparedSkin = restoreHumanSkin({
      ...template, bodyMesh, coordinates: new Float64Array(9), owners: ["head.mass"],
      eyeMeshes: [{ bone: "rightEye", name: "eye.globe", mesh: globe }], mouthMeshes: [],
    });
    const shown: IAutoMovieHumanPreparedSkin = mode === "published" ? attachRegisteredSkinTopology(prepared) : prepared;
    if (mode === "published") {
      assert.ok(shown.bodyMesh.physicalVertices);
      assert.equal(prepared.bodyMesh.physicalVertices, undefined);
    }
    const query: IHumanSelfContact = prepareHumanSelfContact(shown);
    const before: number = reads;
    if (mode === "shared" || mode === "separate") assert.ok(before > 0);
    for (const positions of [crossing, [...body, ...eye], crossing]) {
      const pairs = query.measure(positions).pairs;
      if (positions === crossing)
        assert.equal(pairs[0]?.crossings ?? 0, mode === "shared" ? 0 : 1, mode);
    }
    assert.equal(reads, before);
  }
});
