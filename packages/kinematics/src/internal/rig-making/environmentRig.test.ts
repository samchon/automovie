import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { environmentRig } from "./environmentRig";

const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

function thing(id: string, geometry: IAutoMovieEnvironmentCollisionShape["geometry"], material: IAutoMovieEnvironmentCollisionShape["material"] = null): IAutoMovieEnvironmentCollisionShape {
  return {
    id, entryId: id, partId: null, anchored: true, material, geometry,
    frame: { ...still, position: { x: 4, y: 0.5, z: 0 } },
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
  };
}

function ground(
  rule: IAutoMovieEnvironmentGroundGeometry["rule"], holes: IAutoMovieEnvironmentGroundGeometry["holes"] = [],
): IAutoMovieEnvironmentCollisionShape {
  return thing("yard/lawn", {
    kind: "ground", spaceId: "yard", surfaceId: "lawn", key: "lawn", rule, holes,
    boundary: [{ x: 0, z: 0 }, { x: 6, z: 0 }, { x: 6, z: 2 }, { x: 0, z: 2 }],
  }, { id: "grass", friction: [{ against: "sole", static: 0.5, kinetic: 0.4, source: "a pull test" }] });
}

function read(anchored: readonly IAutoMovieEnvironmentCollisionShape[], movable: readonly IAutoMovieEnvironmentCollisionShape[] = []): Omit<IAutoMovieRig, "location"> {
  return environmentRig("yard", { key: "yard", anchored, movable }, [
    { path: ["bench", "seat"], frame: { ...still, position: { x: 1, y: 0.4, z: 1 } } },
    { path: ["ground"], frame: still },
  ]);
}

describe("The rig of an environment", (): void => {
  test("is one link with every fixed thing and every named place, and passes the admission", (): void => {
    const box = { kind: "box", halfExtents: { x: 0.5, y: 0.5, z: 0.5 } } as const;
    const rig = read([ground({ kind: "constant", value: 0.3 }), thing("wall", box)], [thing("cart", box)]);
    assert.equal(rig.links.length, 1);
    assert.equal(rig.links[0]!.mass, null);
    assert.deepEqual(rig.links[0]!.solids.map(({ id, kind, material }) => [id, kind, material]), [["yard/lawn", "terrain", "grass"], ["wall", "box", "unknown"]]);
    assert.deepEqual(rig.sites?.map((site) => site.id), ["yard/lawn", "yard/lawn#patch", "bench/seat", "ground#contact"]);
    assert.deepEqual(rig.materials, [
      { id: "grass", pairs: [{ with: "sole", friction: 0.5, sliding: 0.4 }] },
      { id: "unknown" },
    ]);
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  });

  test("the patch of a slope lies on it from corner to corner", (): void => {
    const rig = read([ground({ kind: "plane", originHeight: 1, slopeX: 0.5, slopeZ: -0.25 })]);
    const patch = rig.sites!.find((site) => site.id === "yard/lawn#patch")!;
    assert.ok(patch.on.type === "link" && patch.surface.type === "patch");
    const place = AutoMovieGeometryRigidTransform.preparePoint(patch.on.frame);
    const corners = patch.surface.outline.map(({ x, z }) => place({ x, y: 0, z }));
    for (const [index, [x, z]] of [[0, 0], [6, 0], [6, 2], [0, 2]].entries()) {
      const corner = corners[index]!;
      assert.ok(nclose(corner.x, x!, 0.001) && nclose(corner.z, z!, 0.001) && nclose(corner.y, 1 + 0.5 * x! - 0.25 * z!, 0.001));
    }
  });

  test("a ground with a hole is met by its rule alone", (): void => {
    const rig = read([ground({ kind: "constant", value: 0 }, [[{ x: 1, z: 1 }, { x: 2, z: 1 }, { x: 2, z: 1.5 }]])]);
    assert.ok(rig.sites!.every((site) => !site.id.endsWith("#patch")));
  });
});
