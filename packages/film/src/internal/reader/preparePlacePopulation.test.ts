import { qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePlacePopulation } from "./preparePlacePopulation";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { ridingPathId } from "./ridingPathId";

type Path = IAutoMovieEnvironmentAnchor["path"];

const LEVEL: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER: IAutoMovieRigidTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

/** A deck that rides on a hull at x = 10, beside a quay that rides on nothing. */
const HARBOUR = {
  type: "environment",
  id: "harbour",
  entries: [],
  space: {
    type: "space",
    id: "root",
    places: [{
      name: "hull",
      use: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 1, height: 1, depth: 1 },
            weight: { type: "measured", kg: 100 },
            color: "#808080",
            roughness: 0.5,
          },
          ports: {},
        },
      },
      frame: { xyz: [10, 0, 0], xyzw: [0, 0, 0, 1] },
    }],
    children: [{
      name: "deck",
      frame: { xyz: [12, 0, 0], xyzw: [0, 0, 0, 1] },
      ride: { part: ["hull"] },
      space: { type: "space", id: "deck", places: [] },
    }],
  },
} as unknown as IAutoMovieEnvironmentDeclaration;

const STAGE: IAutoMovieCompiledEnvironment = { id: "harbour", key: "harbour", placements: [], spaces: [] };

/** The riding places at rest and after the hull has turned by a quarter and gone away. */
function tables(): Record<"rest" | "gone", prepareRidingPlaces.IPosedTable> {
  const riding: prepareRidingPlaces.IPrepared | null = prepareRidingPlaces(HARBOUR, STAGE);
  assert.ok(riding);
  assert.deepEqual(riding.findings, []);
  return {
    rest: riding.poseTableAt([]),
    gone: riding.poseTableAt([{
      placement: { path: ["hull"], iterations: [] },
      root: { position: { x: 50, y: 3, z: 20 }, rotation: QUARTER },
      carried: () => null,
    }]),
  };
}

/** Where that hull takes a point: a quarter turn about +Y turns x to -z and z to x. */
function gone({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: 50 + z, y: 3 + y, z: 20 - (x - 10) };
}

const SITES: readonly Path[] = [0, 1, 2, 3].flatMap((i): Path[] => [["quay", `q${i}`], ["deck", `d${i}`]]);

/** Seats stand four metres up, one metre apart along x. */
const RESTS: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map(SITES.map((path, i) => [
  ridingPathId(path), { position: { x: i, y: 4, z: i % 3 }, rotation: LEVEL },
]));

function rest(path: Path): IAutoMovieRigidTransform | null {
  return RESTS.get(ridingPathId(path)) ?? null;
}

function design(
  binding: Omit<IAutoMoviePopulationDesign.IPlaceBinding, "environment">,
  heroes: IAutoMoviePopulationDesign.IHero[] = [],
): IAutoMoviePopulationDesign {
  return {
    id: "crew", model: "sailor", count: 1, seed: 11, anchor: { x: 0, y: 0, z: 0 }, facingDeg: 0,
    layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
    prototypes: [{ id: "officer", model: "officer", weight: 1 }],
    variation: { scale: { min: 0.8, max: 1.2 }, palette: ["#203040", "#806040"], traits: [] },
    place: { environment: "harbour", ...binding },
    heroes,
  };
}

describe("preparePlacePopulation on riding places", (): void => {
  test("fills a share of the seats and keeps the same ones wherever the deck has gone", (): void => {
    const posed = tables();
    const read = (ridingTable: prepareRidingPlaces.IPosedTable | null) => {
      const asked: string[] = [];
      const probes: IAutoMovieVector3[] = [];
      const result = preparePlacePopulation({
        design: design({ sites: SITES, share: 0.75, ground: true }),
        second: 0,
        resolveAnchor: (path) => {
          asked.push(ridingPathId(path));
          return rest(path);
        },
        // The ground at rest climbs half a metre for each metre along x.
        sampleGround: (point) => {
          probes.push(point);
          return { height: point.x / 2, normal: { x: -1 / Math.sqrt(5), y: 2 / Math.sqrt(5), z: 0 } };
        },
        ridingTable,
      });
      assert.deepEqual([result.findings, result.excludedSites], [[], []]);
      // A share weighs every seat once. Only a member that is placed asks for its ground.
      assert.deepEqual(asked, SITES.map(ridingPathId));
      assert.deepEqual([result.members.length, probes.length], [6, 6]);
      for (const [i, { key }] of result.members.entries()) {
        const { position } = RESTS.get(key)!;
        assert.ok(vclose(probes[i]!, position, 1e-12), `${key} asks for the ground of its rest`);
      }
      return result.members;
    };
    const still = read(posed.rest);
    const moved = read(posed.gone);
    assert.deepEqual(still, read(null));
    // Six of eight seats leave at least two on either side.
    assert.ok(still.filter(({ path }) => path[0] === "deck").length >= 2);
    assert.ok(still.filter(({ path }) => path[0] === "quay").length >= 2);

    for (const [i, member] of moved.entries()) {
      const { position, rotation, groundNormal, ...drawn } = member;
      const { position: place, rotation: turn, groundNormal: normal, ...same } = still[i]!;
      assert.deepEqual(drawn, same);
      const { x, z } = RESTS.get(member.key)!.position;
      assert.ok(vclose(place, { x, y: x / 2, z }, 1e-12), member.key);
      assert.deepEqual(turn, LEVEL);
      if (member.path[0] === "quay") {
        assert.deepEqual([position, rotation, groundNormal], [place, turn, normal]);
        continue;
      }
      assert.ok(vclose(position, gone({ x, y: x / 2, z }), 1e-12), `${member.key} ${JSON.stringify(position)}`);
      assert.ok(qclose(rotation, QUARTER, 1e-12), member.key);
      assert.ok(vclose(groundNormal, { x: 0, y: 2 / Math.sqrt(5), z: 1 / Math.sqrt(5) }, 1e-12), member.key);
    }
  });

  test("clears the seats that the deck brings into a box and not those that stood there", (): void => {
    const posed = tables();
    const sites: Path[] = [["deck", "d0"], ["deck", "d1"]];
    const { x, y, z } = gone(rest(sites[0]!)!.position);
    const clearBoxes = [{ min: { x: x - 0.1, y: y - 0.1, z: z - 0.1 }, max: { x: x + 0.1, y: y + 0.1, z: z + 0.1 } }];
    const read = (ridingTable: prepareRidingPlaces.IPosedTable) => preparePlacePopulation({
      design: design({ sites, share: 1 }), second: 0, resolveAnchor: rest, clearBoxes, ridingTable,
    });
    const still = read(posed.rest);
    assert.deepEqual([still.members.map(({ key }) => key), still.excludedSites, still.findings], [["deck/d0", "deck/d1"], [], []]);
    const moved = read(posed.gone);
    assert.deepEqual([moved.members.map(({ key }) => key), moved.excludedSites], [["deck/d1"], ["deck/d0"]]);
    // The share still asks for both seats.
    assert.equal(moved.findings.length, 1);
  });

  test("leaves the riding seat of a hero empty for its time and moves nobody else", (): void => {
    const { gone: ridingTable } = tables();
    const read = (second: number) => preparePlacePopulation({
      design: design({ sites: SITES, share: 0.75 }, [{ slot: 1, actor: "captain", from: 1, to: 3 }]),
      second, resolveAnchor: rest, ridingTable,
    });
    const all = read(0.5);
    assert.deepEqual([all.members.map(({ slot }) => slot), all.omittedHeroes], [[0, 1, 2, 3, 4, 5], []]);
    for (const second of [1, 2.9]) {
      const { members, omittedHeroes } = read(second);
      assert.deepEqual(members, all.members.filter(({ slot }) => slot !== 1));
      assert.deepEqual(omittedHeroes, [{ slot: 1, actor: "captain" }]);
    }
    assert.deepEqual(read(3), all);
  });

  test("keeps a seat at its own height where no ground answers", (): void => {
    const posed = tables();
    for (const ridingTable of [null, posed.rest, posed.gone]) {
      const [member] = preparePlacePopulation({
        design: design({ sites: [["deck", "d1"]], ground: true }), second: 0, resolveAnchor: rest,
        sampleGround: () => null, ridingTable,
      }).members;
      const { position } = rest(["deck", "d1"])!;
      assert.ok(vclose(member!.position, ridingTable === posed.gone ? gone(position) : position, 1e-12));
      assert.deepEqual(member!.groundNormal, { x: 0, y: 1, z: 0 });
    }
  });

  test("seats nobody without a site and leaves out one that the place does not know", (): void => {
    const nobody = preparePlacePopulation({
      design: design({ share: 1 }), second: 0, resolveAnchor: () => assert.fail("read an anchor"),
    });
    assert.deepEqual(nobody, { members: [], omittedHeroes: [], excludedSites: [], findings: [] });
    const { members, excludedSites } = preparePlacePopulation({
      design: design({ sites: [["deck", "lost"], ["deck", "d1"]] }), second: 0, resolveAnchor: rest,
    });
    assert.deepEqual([members.map(({ key }) => key), excludedSites], [["deck/d1"], ["deck/lost"]]);
  });
});
