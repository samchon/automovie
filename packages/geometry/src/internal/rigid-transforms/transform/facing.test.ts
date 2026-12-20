import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { axis } from "./axis";
import { compose } from "./compose";
import { facing } from "./facing";

function expectPoint(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
): void {
  expect(actual.x).toBeCloseTo(expected.x, 12);
  expect(actual.y).toBeCloseTo(expected.y, 12);
  expect(actual.z).toBeCloseTo(expected.z, 12);
}

describe("facing", () => {
  it("points +Y out of a wall and +X along it", () => {
    const frame: IAutoMovieTransform = facing(
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 2 },
      { x: 3, y: 0, z: 1 },
    );
    expect(frame.translation).toEqual({ x: 1, y: 2, z: 3 });
    expect(frame.scale).toEqual({ x: 1, y: 1, z: 1 });
    expectPoint(axis(frame, "y"), { x: 0, y: 0, z: 1 });
    expectPoint(axis(frame, "x"), { x: 1, y: 0, z: 0 });
    expectPoint(axis(frame, "z"), { x: 0, y: -1, z: 0 });
  });

  it.each([
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: -2, y: 3, z: 5 },
  ])("finds a square +X when none is given for %o", (out) => {
    const frame: IAutoMovieTransform = facing({ x: 0, y: 0, z: 0 }, out);
    expect(dot(axis(frame, "y"), out)).toBeCloseTo(length(out), 12);
    expect(dot(axis(frame, "x"), out)).toBeCloseTo(0, 12);
  });

  it("refuses directions that leave the frame open", () => {
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    expect(() => facing(up, { x: 0, y: 0, z: 0 }, up)).toThrow();
    expect(() => facing(up, up, { x: 0, y: -4, z: 0 })).toThrow();
  });
});

describe("compose", () => {
  it("carries a child through its parent and keeps the child's scale", () => {
    const parent: IAutoMovieTransform = facing(
      { x: 10, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    const child: IAutoMovieTransform = {
      ...facing({ x: 2, y: 3, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }),
      scale: { x: 2, y: 2, z: 2 },
    };
    const frame: IAutoMovieTransform = compose(parent, child);
    expectPoint(frame.translation, { x: 13, y: 0, z: 2 });
    expectPoint(axis(frame, "y"), { x: 1, y: 0, z: 0 });
    expect(frame.scale).toEqual({ x: 2, y: 2, z: 2 });
  });
});
