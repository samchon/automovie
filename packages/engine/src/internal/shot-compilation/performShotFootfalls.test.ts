import type { IAutoMoviePerformedShotSuccess } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { performShotFootfalls } from "./performShotFootfalls";

const plant = (foot: string, start: number, touchdown?: object): object => ({
  foot,
  start,
  position: { x: start, y: 0, z: 0 },
  touchdown,
});

describe("performShotFootfalls", (): void => {
  test("each plant with a touchdown is one footfall, ordered by time then id", (): void => {
    const down = { x: 0, y: -1, z: 0 };
    const plants = [
      { node: "bo", plants: [plant("left", 0.5, down)] },
      { node: "ada", plants: [plant("right", 0.5, down), plant("left", 0.25, down), plant("left", 1)] },
    ] as unknown as IAutoMoviePerformedShotSuccess["plants"];
    const footfalls = performShotFootfalls(plants);
    assert.deepEqual(footfalls, [
      { id: "footfall:ada:left:0.250000", node: "ada", foot: "left", time: 0.25, point: { x: 0.25, y: 0, z: 0 }, velocity: down },
      { id: "footfall:ada:right:0.500000", node: "ada", foot: "right", time: 0.5, point: { x: 0.5, y: 0, z: 0 }, velocity: down },
      { id: "footfall:bo:left:0.500000", node: "bo", foot: "left", time: 0.5, point: { x: 0.5, y: 0, z: 0 }, velocity: down },
    ]);
    assert.notEqual(footfalls[0]!.velocity, down);
  });

  test("no plants make no footfalls", (): void => {
    assert.deepEqual(performShotFootfalls([]), []);
  });
});
