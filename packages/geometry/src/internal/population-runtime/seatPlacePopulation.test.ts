import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import type { IPopulationFinding } from "./IPopulationFinding";
import { seatPlacePopulation } from "./seatPlacePopulation";

type Path = readonly [string, ...string[]];
type Binding = Omit<IAutoMoviePopulationDesign.IPlaceBinding, "environment">;

function frame(x: number, y: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/** Seat a crowd in one place, with what the seating tells. */
function seat(
  count: number,
  binding: Binding,
  place: IAutoMovieMaterializeCompiledPopulation.IPlaceContext,
  props: { heroes?: IAutoMoviePopulationDesign.IHero[]; second?: number } = {},
): seatPlacePopulation.IResult & { told: IPopulationFinding[] } {
  const told: IPopulationFinding[] = [];
  const result = seatPlacePopulation({
    population: {
      id: "crowd", model: "guest", count, seed: 3, anchor: { x: 0, y: 0, z: 0 }, facingDeg: 0,
      layout: { kind: "grid", rows: 1, columns: count, spacing: { x: 1, z: 1 } },
      ...(props.heroes !== undefined && { heroes: props.heroes }),
      place: { environment: "hall", ...binding },
    },
    place,
    prototypes: [{ id: "default", model: "guest", weight: 1 }],
    ...(props.second !== undefined && { second: props.second }),
    tell: (finding) => void told.push(finding),
  });
  return { ...result, told };
}

const keysOf = ({ members }: Pick<seatPlacePopulation.IResult, "members">): string[] => members.map(({ key }) => key);

describe("seatPlacePopulation", () => {
  const names: string[] = Array.from({ length: 10 }, (_, i) => `s${i}`);
  const row: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map(names.map((name, i) => [name, frame(i)]));
  const paths: Path[] = names.map((name) => [name]);

  test("takes the same seats for a share however they are listed, and all of them for the whole", () => {
    const half = seat(1, { sites: paths, share: 0.5 }, { sites: row });
    const back = seat(1, { sites: [...paths].reverse(), share: 0.5 }, { sites: row });
    assert.equal(half.members.length, 5);
    assert.deepEqual(keysOf(back), keysOf(half).reverse());
    // The slots follow the list, and the draw follows the seat.
    assert.deepEqual(half.members.map(({ slot }) => slot), [0, 1, 2, 3, 4]);
    assert.deepEqual(back.members.map(({ key, dress }) => [key, dress]).reverse(), half.members.map(({ key, dress }) => [key, dress]));
    // The count of the design does not limit a share.
    assert.deepEqual(keysOf(seat(1, { sites: paths, share: 1 }, { sites: row })), names);
    // A share rounds to the nearest count.
    assert.equal(seat(1, { sites: paths, share: 0.26 }, { sites: row }).members.length, 3);
  });

  test("keeps the seat of a hero empty until its end, and gives it to nobody else", () => {
    const at = (second: number) => seat(3, { sites: paths }, { sites: row }, { heroes: [{ slot: 1, actor: "lead", from: 2, to: 4 }], second });
    for (const second of [1.99, 4]) {
      assert.deepEqual(keysOf(at(second)), ["s0", "s1", "s2"]);
      assert.deepEqual(at(second).reservedHeroSlots, []);
    }
    for (const second of [2, 3.99]) {
      assert.deepEqual(keysOf(at(second)), ["s0", "s2"]);
      assert.deepEqual(at(second).reservedHeroSlots, [1]);
      assert.deepEqual(at(second).members.map(({ slot }) => slot), [0, 2]);
    }
  });

  test("tells names with a slash or a percent sign apart, and seats one member in a site", () => {
    const sites = new Map([["a%2Fb", frame(0)], ["a/b", frame(1)], ["a%252Fb", frame(2)]]);
    const { members, told } = seat(4, { sites: [["a/b"], ["a", "b"], ["a%2Fb"], ["a", "b"]] }, { sites });
    assert.deepEqual(members.map(({ key, frame: { position } }) => [key, position.x]), [["a%2Fb", 0], ["a/b", 1], ["a%252Fb", 2]]);
    assert.deepEqual(told.map(({ path, value }) => [path, value]), [["populations.crowd.place", 3]]);
  });

  test("clears an area with every site in it and no other", () => {
    const sites = new Map(["hall", "hall/1", "hallway/1", "stage/1"].map((key, i) => [key, frame(i)]));
    const { excluded, ...rest } = seat(
      2, { sites: [["hall"], ["hall", "1"], ["hallway", "1"], ["stage", "1"]], clearAreas: [["hall"]] }, { sites });
    assert.deepEqual(keysOf(rest), ["hallway/1", "stage/1"]);
    assert.deepEqual(excluded, ["hall", "hall/1"]);
    assert.deepEqual(rest.told, []);
  });

  test("chooses among the sites of a region where none is stated", () => {
    const sites = new Map(["hall/1", "stage/1", "hall/2", "hallway/1"].map((key, i) => [key, frame(i)]));
    assert.deepEqual(keysOf(seat(2, { region: ["hall"] }, { sites })), ["hall/1", "hall/2"]);
  });

  test("tells a density, which seats cannot follow", () => {
    const { members, told } = seat(2, { sites: paths, density: 1.5 }, { sites: row });
    assert.equal(members.length, 2);
    assert.deepEqual(told.map(({ path, value }) => [path, value]), [["populations.crowd.place.density", 1.5]]);
  });

  test("stands a seat on its own floor, or on the highest one when it lies below all", () => {
    const floor = (id: string, value: number): IAutoMovieWorldSurface => ({
      id, walkable: true, height: { kind: "constant", value },
      polygon: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
    });
    const sites = new Map([["under", frame(0, 0.5)], ["balcony", frame(1, 3.2)], ["pit", frame(2, -1)], ["outside", frame(9, 2)]]);
    const stated: Path[] = [...sites.keys()].map((key) => [key]);
    const surfaces = [floor("ground", 0), floor("deck", 3)];
    const heights = (binding: Binding): number[] =>
      seat(4, { sites: stated, ...binding }, { sites, surfaces }).members.map(({ frame: { position } }) => position.y);
    assert.deepEqual(heights({ ground: true }), [0, 3, 3, 2]);
    assert.deepEqual(heights({}), [0.5, 3.2, -1, 2]);
  });

  test("reads no site after the last one that the count needs", () => {
    for (const count of [3, 6]) {
      const read: string[] = [];
      const sites = {
        keys: () => row.keys(),
        get: (key: string) => {
          read.push(key);
          return row.get(key);
        },
      };
      // The second seat lies under an obstacle.
      const place = { sites, obstacles: [{ x: 1, z: 0, radius: 0.5 }] };
      const { excluded, ...rest } = seat(count, { sites: paths }, place);
      assert.deepEqual(keysOf(rest), names.filter((_, i) => i !== 1 && i <= count));
      assert.deepEqual(excluded, ["s1"]);
      assert.deepEqual(read, names.slice(0, count + 1));
      // A share chooses among all of them.
      read.length = 0;
      seat(count, { sites: paths, share: 0.3 }, place);
      assert.deepEqual(read, names);
    }
  });
});
