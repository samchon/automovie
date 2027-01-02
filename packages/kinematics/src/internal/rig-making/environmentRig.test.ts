import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieFrameBody,
  IAutoMovieRig,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceReading } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { turnBy } from "../test/trial/turnBy";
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
  const lawn: IAutoMovieFrameBody = { type: "body", body: "yard", frame: "yard/lawn" };
  const literal = { ...lawn, frame: "yard/lawn#patch" };
  const seat = { x: 12, y: 4, z: 7 };
  const declare = (
    frames: readonly IAutoMovieFrameBody[], riding: boolean, hole: boolean, anchor: boolean, solid = "yard/lawn",
  ) => {
    const shape = ground({ kind: "constant", value: 0.25 }, hole ? [[
      { x: 1, z: 1 }, { x: 2, z: 1 }, { x: 2, z: 1.5 },
    ]] : []);
    const world = AutoMovieKinematicsRigMaking.environment("yard", {
      key: "yard", anchored: [{ ...shape, id: solid }], movable: [],
    }, anchor ? [{ path: ["yard", "lawn#patch"], frame: { ...still, position: seat } }] : [],
    [], riding ? [{ path: ["yard"], parentPath: null, restOffset: still }] : []);
    return readDeclaration({
      passes: bindPasses(), rig: () => ({ success: true, value: world }),
      staging: {
        ...TRIAL_SETTING, id: "places", end: atMoment("end"),
        bodies: [{ ...placeBody("yard", world, {}, true), rig: { type: "reference", target: "environment", id: "yard" } }],
        statements: [momentAt("end", 1), ...frames.map((frame, index) =>
          goalOnPlace("place" + index, atMoment("end"), frame, still.position))],
      },
    });
  };
  const places = (value: NonNullable<ReturnType<typeof declare>["value"]>) =>
    value.staging.statements.flatMap(({ frames, statement }) => {
      if (statement.type !== "goal") return [];
      const frame = frames.find((one) => one.type === "fixed" && one.body === 0);
      assert.ok(frame?.type === "fixed" && frame.site >= 0);
      return [{ site: frame.site, link: frame.link, position: frame.transform.position }];
    });

  test.each([false, true])("selects ground and patch in either order on a riding lawn %s", (riding) => {
    const centre = { x: 3, y: 0.25, z: 1 };
    const patch = { ...lawn, surface: "patch" } as const;
    const soil = { ...lawn, surface: "ground" } as const;
    for (const reverse of [false, true]) {
      const result = declare([
        ...(reverse ? [patch, soil] : [soil, patch]),
        { ...patch, at: { unit: "share", along: 0.5, across: -0.5 } },
        { ...patch, at: { unit: "metre", along: 0.5, across: -0.5 } },
        soil, patch,
      ], riding, false, false);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      const rows = places(result.value);
      assert.equal(rows.length, 6);
      const a = rows[reverse ? 1 : 0]!;
      const b = rows[reverse ? 0 : 1]!;
      assert.notEqual(a.site, b.site);
      assert.deepEqual([a.position, b.position], [riding ? centre : still.position, centre]);
      assert.deepEqual(rows.map(({ link }) => link), Array(6).fill(riding ? 1 : 0));
      assert.deepEqual(rows.slice(2), [
        { ...b, position: { x: 4.5, y: 0.25, z: 0.5 } },
        { ...b, position: { x: 3.5, y: 0.25, z: 0.5 } },
        a, b,
      ]);
    }
  });

  test.each([false, true])("publishes exact point names once for timed lookup on a riding lawn %s", (riding) => {
    const shape = ground({ kind: "constant", value: 0.25 }, [[
      { x: 1, z: 1 }, { x: 2, z: 1 }, { x: 2, z: 1.5 },
    ]]);
    const build = (literal: boolean) => AutoMovieKinematicsRigMaking.environment("yard", {
      key: "yard", anchored: [shape], movable: [],
    }, [
      { path: ["ground"], frame: still },
      ...(literal ? [{ path: ["ground#contact"] as const, frame: { ...still, position: seat } }] : []),
      { path: ["yard", "gate/a%"], frame: still },
      { path: ["__proto__"], frame: still },
    ], [], riding ? [{ path: ["yard"], parentPath: null, restOffset: still }] : []);
    const inspect = (literal: boolean) => {
      const rig = build(literal);
      const generated = literal ? "ground#contact#contact" : "ground#contact";
      const expected = {
        [generated]: "ground",
        ...(literal && { "ground#contact": "ground#contact" }),
        "yard/gate%2Fa%25": "yard/gate%2Fa%25",
        ["__proto__"]: "__proto__",
      };
      const site = rig.sites!.find(({ id }) => id === "yard/gate%2Fa%25");
      assert.ok(site?.on.type === "link");
      assert.equal(site.on.id, riding ? "yard" : "ground");
      const binding = "publishedPoints" in rig ? rig.publishedPoints : undefined;
      assert.deepEqual(binding, expected);
      assert.ok(Object.prototype.propertyIsEnumerable.call(rig, "publishedPoints"));
      return binding;
    };
    const first = inspect(true);
    inspect(false);
    assert.deepEqual(inspect(true), first);
  });

  test("a riding link edit reallocates only the colliding published point and undo restores it", () => {
    const build = (riding: boolean) => AutoMovieKinematicsRigMaking.environment("yard", {
      key: "yard", anchored: [], movable: [],
    }, [
      { path: ["yard"], frame: still },
      { path: ["yard#contact"], frame: still },
      { path: ["other"], frame: still },
    ], [], riding ? [{ path: ["yard"], parentPath: null, restOffset: still }] : []);
    const fixed = build(false);
    const moving = build(true);
    const empty = AutoMovieKinematicsRigMaking.environment("yard", {
      key: "yard", anchored: [], movable: [],
    }, [], [], []);
    assert.deepEqual(empty.publishedPoints, {});
    assert.deepEqual(fixed.publishedPoints, { yard: "yard", "yard#contact": "yard#contact", other: "other" });
    assert.deepEqual(moving.publishedPoints, {
      "yard#contact#contact": "yard", "yard#contact": "yard#contact", other: "other",
    });
    for (const rig of [fixed, moving]) {
      const points = rig.sites!.filter(({ surface }) => surface.type === "point");
      assert.deepEqual(points.map(({ id }) => id), Object.keys(rig.publishedPoints!));
      assert.ok(points.every(({ id }) => !rig.links.some((link) => link.id === id)));
    }
    assert.deepEqual(build(false).publishedPoints, fixed.publishedPoints);
  });

  test("selects ground and patch independently of the collision solid id", () => {
    const id = JSON.stringify(["yard/lawn", "yard", "lawn", "ground"]);
    const result = declare([{ ...lawn, surface: "ground" }, { ...lawn, surface: "patch" }], false, false, false, id);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const rows = places(result.value);
    assert.deepEqual(rows.map(({ position }) => position), [still.position, { x: 3, y: 0.25, z: 1 }]);
    assert.notEqual(rows[0]!.site, rows[1]!.site);
  });

  test("keeps a literal lawn#patch anchor separate from the selected patch", () => {
    const result = declare([literal, { ...lawn, surface: "patch" }, literal], false, false, true);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const rows = places(result.value);
    assert.deepEqual(rows.map(({ position }) => position), [seat, { x: 3, y: 0.25, z: 1 }, seat]);
    assert.notEqual(rows[0]!.site, rows[1]!.site);
    assert.deepEqual(rows[0], rows[2]);
  });

  test.each([false, true])("a missing patch never borrows the ground or literal anchor on a riding lawn %s", (riding) => {
    const patch = { ...lawn, surface: "patch" } as const;
    const result = declare([{ ...lawn, surface: "ground" }, patch, literal, patch], riding, true, true);
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ segments }) => segments.slice(0, 2)), [["statements", 2], ["statements", 4]]);
    const rows = places(result.value);
    assert.deepEqual(rows.map(({ position }) => position), [riding ? { x: 4, y: 0.5, z: 0 } : still.position, seat]);
  });

  test("a fixed solid keeps its world pose and uses a fallback only for unknown material", () => {
    const shape = thing("pier", { kind: "box", halfExtents: { x: 1, y: 0.1, z: 1 } });
    const first = AutoMovieKinematicsRigMaking.solid(shape, "wood");
    assert.deepEqual(first, { ...shape.geometry, transform: shape.frame, id: shape.id, material: "wood" });
    const lawn = ground({ kind: "constant", value: 0 });
    assert.deepEqual(AutoMovieKinematicsRigMaking.solid(lawn, "wood"), {
      kind: "terrain", id: lawn.id, material: "grass", ground: lawn.geometry,
    });
    assert.deepEqual(AutoMovieKinematicsRigMaking.solid(shape, "wood"), first);
  });

  test("retains moving collision around a hatch", () => {
    for (const spaceId of ["deck", "ship/deck"]) {
      const shape = ground({ kind: "constant", value: 0 }, [[
        { x: 2, z: 0.5 }, { x: 4, z: 0.5 }, { x: 4, z: 1.5 }, { x: 2, z: 1.5 },
      ]]);
      assert.ok(shape.geometry.kind === "ground");
      const rig = environmentRig("ship", {
        key: "ship", movable: [], anchored: [
          { ...shape, geometry: { ...shape.geometry, spaceId }, id: "hatch" },
          thing("pier", { kind: "box", halfExtents: { x: 1, y: 0.1, z: 1 } }),
        ],
      }, [], [], [{ path: ["deck"], parentPath: null, restOffset: still }]);
      assert.deepEqual(rig.links[0]!.solids.map(({ id }) => id), ["pier"]);
      const deck = rig.links[1]!;
      assert.deepEqual(deck.solids.map(({ id }) => id), ["hatch"]);
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
      if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
      const values = new Float64Array(admitted.value.coordinates.length);
      values[admitted.value.coordinates.findIndex(({ axis }) => axis === "rz")] = 5;
      const sweep = AutoMovieKinematicsTreeSweep.sweep({
        rig: admitted.value, pose: { body: 0, root: still, values, rates: null, velocity: null }, want: {},
      });
      if (!sweep.success) assert.fail(JSON.stringify(sweep.errors));
      assert.deepEqual([...sweep.value.frames.subarray(0, 7)], [0, 0, 0, 0, 0, 0, 1]);
      const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [
        { parent: -1, line: null, solids: deck.solids },
        { parent: -1, line: null, solids: [{
          kind: "sphere", radius: 0.05, material: "probe", id: "probe", transform: still,
        }] },
      ] });
      if (!bodies.success) assert.fail(JSON.stringify(bodies.errors));
      const places = new Float64Array(14);
      places.set(sweep.value.frames.subarray(7, 14));
      const angle = Math.PI / 36;
      for (const x of [1, 3]) for (const y of [-0.2, -0.01, 0.01, 0.2]) {
        places.set([x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), 1, 0, 0, 0, 1], 7);
        const read = AutoMoviePhysicsClearanceReading.read({
          bodies: bodies.value, places, pairs: [{ a: 0, b: 1, gap: 0, type: "apart" }],
        });
        if (!read.success) assert.fail(JSON.stringify(read.errors));
        assert.equal(read.value[0]!.distance < 0, x === 1 && Math.abs(y) < 0.05, JSON.stringify(read.value));
      }
    }
  });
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

  test("riding places build nested moving links, concave open-mesh ground, port offsets, and exact 5-degree heel sweep", (): void => {
    const box = { kind: "box", halfExtents: { x: 0.4, y: 0.2, z: 0.4 } } as const;
    const deckGround: IAutoMovieEnvironmentCollisionShape = {
      id: "deck/floor",
      entryId: "deck-floor",
      partId: null,
      anchored: true,
      material: null,
      frame: still,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 0, z: 4 } },
      geometry: {
        kind: "ground",
        spaceId: "deck",
        surfaceId: "floor",
        key: "deck-floor",
        rule: { kind: "constant", value: 1 },
        holes: [],
        // L-shaped concave deck outline
        boundary: [
          { x: 0, z: 0 },
          { x: 4, z: 0 },
          { x: 4, z: 2 },
          { x: 2, z: 2 },
          { x: 2, z: 4 },
          { x: 0, z: 4 },
        ],
      },
    };
    const holedDeckGround: IAutoMovieEnvironmentCollisionShape = {
      id: "deck/hatch",
      entryId: "deck-hatch",
      partId: null,
      anchored: true,
      material: null,
      frame: { ...still, position: { x: 1, y: 1, z: 1 } },
      bounds: { min: { x: 0, y: 1, z: 0 }, max: { x: 2, y: 1, z: 2 } },
      geometry: {
        kind: "ground",
        spaceId: "deck",
        surfaceId: "hatch",
        key: "deck-hatch",
        rule: { kind: "constant", value: 1 },
        holes: [[{ x: 0.5, z: 0.5 }, { x: 1, z: 0.5 }, { x: 1, z: 1 }]],
        boundary: [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }],
      },
    };
    const cabinTable: IAutoMovieEnvironmentCollisionShape = {
      ...thing("deck/cabin/table", box),
      entryId: "cabin-table",
      frame: { ...still, position: { x: 3, y: 1, z: 0 } },
    };
    const portRotation = turnBy("y", 90);
    const rig = environmentRig(
      "ship",
      { key: "ship", anchored: [deckGround, holedDeckGround, cabinTable], movable: [] },
      [
        { path: ["deck", "cabin", "seat"], frame: { ...still, position: { x: 3, y: 1, z: 0 } } },
        { path: ["pier"], frame: { ...still, position: { x: -5, y: 0, z: 0 } } },
      ],
      [
        { id: "deck-floor", path: ["deck", "floor"], iterations: [] },
        { id: "deck-hatch", path: ["deck", "hatch"], iterations: [] },
        { id: "cabin-table", path: ["deck", "cabin", "table"], iterations: [] },
      ],
      [
        { path: ["deck"], parentPath: null, restOffset: still },
        // Translated and rotated carrier port frame on deck
        {
          path: ["deck", "cabin"],
          parentPath: ["deck"],
          carrierWorldFrame: { position: { x: 2, y: 1, z: 0 }, rotation: portRotation },
          restOffset: { position: { x: 0, y: 0, z: 1 }, rotation: AutoMovieGeometryQuaternion.identity() },
        },
        // Cycle members must be skipped without dropping valid siblings
        { path: ["loopA"], parentPath: ["loopB"], restOffset: still },
        { path: ["loopB"], parentPath: ["loopA"], restOffset: still },
      ],
    );

    assert.deepEqual(rig.links.map(({ id }) => id), ["ground", "deck", "deck/cabin"]);
    const deckLink = rig.links[1]!;
    const cabinLink = rig.links[2]!;
    const floorSolid = deckLink.solids.find(({ id }) => id === "deck/floor");
    assert.ok(floorSolid && floorSolid.kind === "mesh");
    assert.equal(floorSolid.closed, false);
    // Zero-thickness open surface mesh: every vertex lies at local y = 0
    for (let i = 1; i < floorSolid.positions.length; i += 3) {
      assert.equal(floorSolid.positions[i], 0);
    }
    // Non-flat/holed riding ground stays on the riding link, never silently demoted to static ground
    const hatchSite = rig.sites!.find(({ id }) => id === "deck/hatch");
    assert.ok(hatchSite && hatchSite.on.type === "link" && hatchSite.on.id === "deck");
    // Cabin solid belongs to cabin link, with linkObstacles tracking per-link owners
    assert.deepEqual(cabinLink.solids.map(({ id }) => id), ["deck/cabin/table"]);
    assert.equal(rig.linkObstacles?.length, 3);
    assert.equal(rig.linkObstacles?.[2]?.[0]?.path.join("/"), "deck/cabin/table");

    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));

    // Apply 5-degree heel around +Z on deck (coordinates [0..5] = x,y,z,rx,ry,rz)
    const values = new Float64Array(admitted.value.coordinates.length);
    const rzIdx = admitted.value.coordinates.findIndex(
      ({ of: jointId, axis }) => jointId === "deck#ride" && axis === "rz",
    );
    assert.ok(rzIdx >= 0);
    values[rzIdx] = 5;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: admitted.value,
      pose: { body: 0, root: still, velocity: null, values, rates: null },
      want: {},
    });
    if (!swept.success) assert.fail(JSON.stringify(swept.errors));
    const seatSiteIdx = admitted.value.sites.findIndex(({ id }) => id === "deck/cabin/seat");
    assert.ok(seatSiteIdx >= 0);
    const seatLink = admitted.value.sites[seatSiteIdx]!.link;
    const base = 7 * seatLink;
    const linkWorld = {
      position: { x: swept.value.frames[base]!, y: swept.value.frames[base + 1]!, z: swept.value.frames[base + 2]! },
      rotation: { x: swept.value.frames[base + 3]!, y: swept.value.frames[base + 4]!, z: swept.value.frames[base + 5]!, w: swept.value.frames[base + 6]! },
    };
    const seatWorld = AutoMovieGeometryRigidTransform.prepareCompose(linkWorld)(
      (rig.sites![seatSiteIdx]!.on as { readonly frame: typeof still }).frame,
    );
    // 5-degree rotation of (3, 1, 0) about +Z -> (2.9014, 1.2577, 0)
    assert.ok(nclose(seatWorld.position.x, 2.9014, 2e-4), `got x=${seatWorld.position.x}`);
    assert.ok(nclose(seatWorld.position.y, 1.2577, 2e-4), `got y=${seatWorld.position.y}`);
    assert.ok(nclose(seatWorld.position.z, 0, 1e-6), `got z=${seatWorld.position.z}`);
  });
});
