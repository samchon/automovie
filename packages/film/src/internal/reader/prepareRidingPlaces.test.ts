import { vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISceneReader } from "./ISceneReader";
import { prepareRidingPlaces } from "./prepareRidingPlaces";

function at(x: number, y: number = 0, z: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const UNTURNED: readonly [number, number, number, number] = [0, 0, 0, 1];

/** A box of one metre, with a port one metre along x when `port` is set. */
function box(port: boolean) {
  return {
    part: {
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: 1, height: 1, depth: 1 },
        weight: { type: "measured" as const, kg: 100 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: port
        ? { mount: { frame: { xyz: [1, 0, 0] as const, xyzw: UNTURNED }, accepts: "both" as const } }
        : {},
    },
  };
}

/**
 * A crate that rides on a pallet of a deck, a deck that rides on an elevator of a ship,
 * and a ship that rides on the port of a hull.
 */
const VESSEL = {
  type: "environment",
  id: "vessel",
  entries: [],
  space: {
    type: "space",
    id: "root",
    places: [{ name: "hull", use: box(true), frame: { xyz: [10, 0, 0], xyzw: UNTURNED } }],
    children: [{
      name: "ship",
      frame: { xyz: [12, 0, 0], xyzw: UNTURNED },
      ride: { part: ["hull"], port: "mount" },
      space: {
        type: "space",
        id: "ship",
        places: [{ name: "elevator", use: box(false), frame: { xyz: [8, 0, 0], xyzw: UNTURNED } }],
        children: [{
          name: "deck",
          frame: { xyz: [9, 0, 0], xyzw: UNTURNED },
          ride: { part: ["elevator"] },
          space: {
            type: "space",
            id: "deck",
            places: [{ name: "pallet", use: box(false), frame: { xyz: [9, 0, 0], xyzw: UNTURNED } }],
            children: [{
              name: "crate",
              frame: { xyz: [9, 0, 0], xyzw: UNTURNED },
              ride: { part: ["pallet"] },
              space: { type: "space", id: "crate", places: [] },
            }],
          },
        }],
      },
    }],
  },
} as unknown as IAutoMovieEnvironmentDeclaration;

const STAGE: IAutoMovieCompiledEnvironment = { id: "vessel", key: "vessel", placements: [], spaces: [] };

const HULL: prepareRidingPlaces.ICarrier = { part: ["hull"], port: "mount" };
const ELEVATOR: prepareRidingPlaces.ICarrier = { part: ["ship", "elevator"], port: null };
const PALLET: prepareRidingPlaces.ICarrier = { part: ["ship", "deck", "pallet"], port: null };

describe("prepareRidingPlaces carriersForPath", (): void => {
  test("lists what can carry a path from its innermost riding place outwards", (): void => {
    const riding: prepareRidingPlaces.IPrepared | null = prepareRidingPlaces(VESSEL, STAGE);
    assert.ok(riding);
    assert.deepEqual(riding.findings, []);
    for (const [path, carriers] of [
      [["ship"], [HULL]],
      [["ship", "bench"], [HULL]],
      // The elevator stands in the ship, so what rides on it is no part of it.
      [["ship", "elevator"], [HULL]],
      [["ship", "deck", "bench", "seat"], [ELEVATOR, HULL]],
      [["ship", "deck", "crate", "seat"], [PALLET, ELEVATOR, HULL]],
      [["hull"], []],
      [["quay", "ship", "deck"], []],
      [["ship/deck"], []],
      [[], []],
    ] as readonly (readonly [readonly string[], readonly prepareRidingPlaces.ICarrier[]])[])
      assert.deepEqual(riding.carriersForPath(path), carriers, path.join(" > "));
  });

  test("lists nothing when the ride names a part that the place does not have", (): void => {
    const riding: prepareRidingPlaces.IPrepared | null = prepareRidingPlaces({
      type: "environment",
      id: "yard",
      entries: [],
      space: {
        type: "space",
        id: "root",
        places: [],
        children: [{
          name: "deck",
          frame: { xyz: [0, 0, 0], xyzw: UNTURNED },
          ride: { part: ["lift"] },
          space: { type: "space", id: "deck", places: [] },
        }],
      },
    } as unknown as IAutoMovieEnvironmentDeclaration, STAGE);
    assert.ok(riding);
    assert.ok(riding.findings.length > 0);
    assert.deepEqual(riding.carriersForPath(["deck", "seat"]), []);
  });

  // The straying of a seat is taken from the first listed part with a body. The poses
  // must therefore follow that part alone, whatever the others do.
  test("names first the part whose body alone poses the path", (): void => {
    const riding: prepareRidingPlaces.IPrepared | null = prepareRidingPlaces(VESSEL, STAGE);
    assert.ok(riding);
    const parts: readonly {
      readonly carrier: prepareRidingPlaces.ICarrier;
      readonly rest: number;
      readonly way: IAutoMovieVector3;
    }[] = [
      { carrier: HULL, rest: 10, way: { x: 5, y: 0, z: 0 } },
      { carrier: ELEVATOR, rest: 20, way: { x: 0, y: 4, z: 0 } },
      { carrier: PALLET, rest: 30, way: { x: 0, y: 0, z: 3 } },
    ];
    // Each part has no body, one at rest or one that has moved its own way.
    for (let state: number = 0; state < 27; ++state) {
      const shares: readonly (number | null)[] = parts.map((_, i): number | null =>
        [null, 0, 1][Math.trunc(state / 3 ** i) % 3]!);
      const moved: readonly ISceneReader.IMoved[] = parts.flatMap(({ carrier, rest, way }, i): readonly ISceneReader.IMoved[] => {
        const share: number | null = shares[i] ?? null;
        if (share === null) return [];
        const root: IAutoMovieRigidTransform = at(rest + share * way.x, share * way.y, share * way.z);
        return [{
          placement: { path: carrier.part, iterations: [] },
          root,
          carried: ({ id }): IAutoMovieRigidTransform | null => id === "mount"
            ? { ...root, position: { ...root.position, x: root.position.x + 1 } }
            : null,
        }];
      });
      const table: prepareRidingPlaces.IPosedTable = riding.poseTableAt(moved);
      for (const path of [["ship", "seat"], ["ship", "deck", "seat"], ["ship", "deck", "crate", "seat"]]) {
        const first: number = riding.carriersForPath(path)
          .map(({ part }) => parts.findIndex(({ carrier }) => carrier.part.join() === part.join()))
          .find((i) => shares[i] !== null) ?? -1;
        const share: number = first < 0 ? 0 : shares[first]!;
        const way: IAutoMovieVector3 = first < 0 ? { x: 0, y: 0, z: 0 } : parts[first]!.way;
        assert.ok(
          vclose(
            table.transformPoint(path, { x: 40, y: 1, z: 2 }),
            { x: 40 + share * way.x, y: 1 + share * way.y, z: 2 + share * way.z },
            1e-12,
          ),
          `${JSON.stringify(shares)} ${path.join(" > ")}`,
        );
      }
    }
  });
});

test("a moved riding space keeps its path after an earlier space disappears", () => {
  const quay = { id: "quay", path: ["quay"] as const, frame: at(0), surfaces: [] };
  const ship = { id: "ship", path: ["ship"] as const, frame: at(12), surfaces: [] };
  const dock = { id: "dock", path: ["dock"] as const, frame: at(40), surfaces: [] };
  const rest = { ...STAGE, spaces: [quay, ship, dock] };
  const riding = prepareRidingPlaces(VESSEL, rest);
  assert.ok(riding);
  const moved: ISceneReader.IMoved[] = [{
    placement: { path: HULL.part, iterations: [] }, root: at(15),
    carried: ({ id }) => id === "mount" ? at(16) : null,
  }];
  for (const spaces of [[ship, dock], [dock], rest.spaces, [ship, dock]]) {
    const posed = riding.poseAt(moved, { ...rest, spaces });
    assert.deepEqual(posed.stage?.spaces.map((s) => [s.id, s.frame?.position.x]),
      spaces.map((s) => [s.id, s === ship ? 17 : s.frame.position.x]));
  }
  assert.equal(ship.frame.position.x, 12);
});
