import { qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryPopulationRuntime, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieEnvironmentAnchor,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
  IAutoMovieWorldSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ridingPathId } from "../reader/ridingPathId";
import type { readPopulationPlace } from "./readPopulationPlace";
import { seatScenePopulation } from "./seatScenePopulation";

const LEVEL: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER: IAutoMovieRigidTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function anchor(
  path: IAutoMovieEnvironmentAnchor["path"],
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieRigidTransform["rotation"] = LEVEL,
): IAutoMovieEnvironmentAnchor {
  return { path, frame: { position: { x, y, z }, rotation } };
}

function floor(id: string, from: number, height: IAutoMovieWorldSurface["height"]): IAutoMovieWorldSurface {
  return {
    id, height, walkable: true,
    polygon: [{ x: from, z: -20 }, { x: 20, z: -20 }, { x: 20, z: 20 }, { x: from, z: 20 }],
  };
}

function place(
  anchors: readonly IAutoMovieEnvironmentAnchor[],
  surfaces: readonly IAutoMovieWorldSurface[] = [],
): readPopulationPlace.IPlace {
  return {
    anchors: () => new Map(anchors.map((one) => [ridingPathId(one.path), one])),
    ground: () => ({ surfaces, pierced: [] }),
    ways: () => new Map(),
  };
}

/** A crowd whose own frame lies away from the world's and is turned. */
function design(
  binding: Omit<IAutoMoviePopulationDesign.IPlaceBinding, "environment">,
  more: Partial<IAutoMoviePopulationDesign> = {},
): IAutoMoviePopulationDesign {
  return {
    id: "crowd", model: "guest", count: 2, seed: 5, anchor: { x: 10, y: 2, z: -3 }, facingDeg: 70,
    layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
    place: { environment: "hall", ...binding },
    ...more,
  };
}

function compile(seated: IAutoMoviePopulationDesign): IAutoMovieCompiledPopulation {
  return AutoMovieGeometryPopulationRuntime.populationInventory({
    populations: [seated], projectionRadii: new Map([["guest", 0.5]]),
  }).value.crowd!;
}

describe("seatScenePopulation", (): void => {
  test("puts each member in the world where its anchor stands, whatever the frame of the crowd", (): void => {
    const seats = [anchor(["hall", "a"], 1, 0.5, 4, QUARTER), anchor(["hall", "b"], -6, 0, 0), anchor(["yard", "c"], 9, 0, 9)];
    const told: string[] = [];
    // The region alone chooses the anchors that lie in it.
    const result = seatScenePopulation(design({ region: ["hall"] }), place(seats), (reason) => void told.push(reason))!;
    assert.deepEqual(told, []);
    assert.deepEqual(result.seats, seats.slice(0, 2).map(({ path, frame }, slot) => ({ slot, path, frame })));
    const member = AutoMovieGeometryPopulationRuntime.preparePopulationSlot(compile(result.design));
    for (const { slot, frame } of result.seats) {
      assert.ok(vclose(member(slot).position, frame.position, 1e-12), JSON.stringify(member(slot).position));
      assert.ok(qclose(member(slot).rotation, frame.rotation, 1e-12), JSON.stringify(member(slot).rotation));
    }
  });

  test("stands seats on their own floors and leans them on a slope", (): void => {
    // The ground climbs 45 degrees to the right, below a level deck from x = 10 on.
    const surfaces = [
      floor("slope", -20, { kind: "plane", originHeight: 0, slopeX: 1, slopeZ: 0 }),
      floor("deck", 10, { kind: "constant", value: 30 }),
    ];
    const seats = [anchor(["low"], 4, 5, 0), anchor(["under"], 12, 13, 0), anchor(["deck"], 12, 31, 0)];
    const { design: seated } = seatScenePopulation(
      design({ sites: seats.map(({ path }) => path), ground: true }, { count: 3, lean: 1 }), place(seats, surfaces), (): void => {})!;
    const member = AutoMovieGeometryPopulationRuntime.preparePopulationSlot(compile(seated));
    for (const [slot, x, y, up] of [
      [0, 4, 4, { x: -Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }],
      [1, 12, 12, { x: -Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }],
      [2, 12, 30, { x: 0, y: 1, z: 0 }],
    ] as const) {
      const { position, rotation } = member(slot);
      assert.ok(vclose(position, { x, y, z: 0 }, 1e-12), JSON.stringify(position));
      assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }), up, 1e-12), `slot ${slot}`);
    }
  });

  test("keeps a hero on its own seat and tells too few seats", (): void => {
    const seats = [anchor(["a"], 0, 0, 0), anchor(["b"], 3, 0, 0)];
    const told: string[] = [];
    const heroes = [{ slot: 1, actor: "lead", from: 2 }];
    const { design: seated } = seatScenePopulation(
      design({ sites: [["a"], ["b"]] }, { count: 5, heroes }), place(seats), (reason) => void told.push(reason))!;
    assert.equal(told.length, 1);
    assert.equal(seated.count, 2);
    const [hero] = compile(seated).heroes;
    assert.deepEqual([hero!.slot, hero!.from], [1, 2]);
    assert.ok(vclose(hero!.transform.translation, { x: 3, y: 0, z: 0 }, 1e-12));
  });

  test("leaves a crowd that names no anchor in its own layout", (): void => {
    const unread = {
      anchors: () => assert.fail("read the anchors"), ground: () => assert.fail("read the ground"), ways: () => new Map(),
    };
    assert.equal(seatScenePopulation(design({ ground: true }), unread, (): void => {}), null);
  });
});
