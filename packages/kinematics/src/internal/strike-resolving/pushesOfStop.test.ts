import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IStop } from "../joint-keeping/IStop";
import { nearAll } from "../test/trial/nearAll";
import { pushesOfStop } from "./pushesOfStop";

const AT: IAutoMovieVector3 = { x: 1, y: 2, z: -3 };

const stopWith = (impulse: IAutoMovieVector3, moment: IAutoMovieVector3): IStop => ({ statement: 4, body: 0, second: 1, coordinates: Int32Array.of(0), at: AT, impulse, moment });

/** The sum of the pushes, and their turning about the centre, worked out by hand from arm and force. */
const givenBy = (stop: IStop): readonly number[] => {
  const sums: number[] = [0, 0, 0, 0, 0, 0];
  for (const { impulse: { x, y, z }, at } of pushesOfStop(stop)) {
    const [a, b, c] = [at.x - AT.x, at.y - AT.y, at.z - AT.z];
    [x, y, z, b * z - c * y, c * x - a * z, a * y - b * x].forEach((value, index) => { sums[index] = sums[index]! + value; });
  }
  return sums;
};

describe("What a body gains where a coordinate stops, as pushes", (): void => {
  test("they give the impulse and the turning together, about any axis", (): void => {
    const impulse: IAutoMovieVector3 = { x: 3, y: -1, z: 0.5 };
    for (const moment of [{ x: 2, y: 0, z: 0 }, { x: 0, y: -5, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0.3, y: -0.7, z: 2 }, { x: 1, y: 1, z: 1 }])
      nearAll(givenBy(stopWith(impulse, moment)), [impulse.x, impulse.y, impulse.z, moment.x, moment.y, moment.z], 1e-9, JSON.stringify(moment));
  });

  test("without a turning one push at the centre is enough", (): void => {
    const impulse: IAutoMovieVector3 = { x: 0, y: 4, z: 0 };
    nearAll(givenBy(stopWith(impulse, { x: 0, y: 0, z: 0 })), [0, 4, 0, 0, 0, 0], 1e-12, "one push");
  });
});
