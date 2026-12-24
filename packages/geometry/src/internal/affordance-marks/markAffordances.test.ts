import type {
  IAutoMovieAffordance,
  IAutoMovieMark,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { markAffordances } from "./markAffordances";

const QUARTER: number = Math.SQRT1_2;

/** A box of 1 m along X, whose arrows are 0.2 m long. */
const BOUNDS: IAutoMovieSubjectBox = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 0, z: 0 },
};

function site(props: Partial<IAutoMovieAffordance>): IAutoMovieAffordance {
  return {
    id: "site",
    kind: "surface",
    frame: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    ...props,
  };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void =>
    assert.ok(
      Math.abs(value - expected[i]!) < 1e-12,
      `${actual.join(", ")} is not ${expected.join(", ")}`,
    ),
  );
}

function outline(mark: IAutoMovieMark | undefined): number[] {
  assert.ok(
    mark?.shape.type === "polyline" || mark?.shape.type === "segments",
    "the extent is drawn",
  );
  return [...mark.shape.points];
}

describe("markAffordances", (): void => {
  test("an arrow leaves the contact the way it faces, in the placed model", (): void => {
    // Tipped a quarter turn about X, +Y points to +Z; the model stands 5 m along X.
    const [arrow, ...others]: IAutoMovieMark[] = markAffordances({
      path: "cup",
      affordances: [
        site({
          kind: "socket",
          frame: {
            translation: { x: 0, y: 1, z: 0 },
            rotation: { x: QUARTER, y: 0, z: 0, w: QUARTER },
            scale: { x: 1, y: 1, z: 1 },
          },
        }),
      ],
      placement: {
        translation: { x: 5, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      bounds: BOUNDS,
    });
    assert.equal(others.length, 0, "a point contact has no extent");
    assert.equal(arrow!.path, "cup/affordance/site");
    assert.equal(arrow!.kind, "affordance/socket");
    assert.ok(arrow!.shape.type === "arrows");
    near([...arrow!.shape.origins], [5, 1, 0]);
    near([...arrow!.shape.vectors], [0, 0, 0.2]);
  });

  test("a ring and a ship have arrows of one share of their size, a model of nothing none", (): void => {
    const lengths: number[] = [0.01, 100, -Infinity].map((size: number): number => {
      const [mark]: IAutoMovieMark[] = markAffordances({
        path: "subject",
        affordances: [site({ kind: "hook" })],
        bounds: { min: { x: -size, y: -size, z: -size }, max: { x: size, y: size, z: size } },
      });
      assert.ok(mark?.shape.type === "arrows");
      return Math.hypot(...mark.shape.vectors);
    });
    near(lengths, [0.004 * Math.sqrt(3), 40 * Math.sqrt(3), 0]);
  });

  test("a stated surface is drawn where it lies and a width and depth round the origin", (): void => {
    const marks: IAutoMovieMark[] = markAffordances({
      path: "chair",
      bounds: BOUNDS,
      affordances: [
        site({ id: "seat", surfaceFrame: { position: { x: 0, y: 0, z: -0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          surface: { type: "patch", outline: [{ x: -0.2, z: 0.25 }, { x: 0.2, z: 0.25 }, { x: 0.2, z: -0.25 }, { x: -0.2, z: -0.25 }] } }),
        site({ id: "top", kind: "surface", width: 0.4, depth: 0.5 }),
      ],
    });
    const depths: number[][] = [marks[1], marks[3]].map(
      (mark: IAutoMovieMark | undefined): number[] =>
        outline(mark).filter((_: number, i: number): boolean => i % 3 === 2),
    );
    near(depths[0]!, [0, 0, -0.5, -0.5]);
    near(depths[1]!, [-0.25, -0.25, 0.25, 0.25]);
  });

  test("a slider's line runs over both ways it travels", (): void => {
    near(
      outline(
        markAffordances({
          path: "desk",
          bounds: BOUNDS,
          affordances: [site({ kind: "slider", travel: 0.3, reverse: 0.1 })],
        })[1],
      ),
      [-0.1, 1, 0, 0.3, 1, 0],
    );
  });

  test("every corner of a wheel's rim lies on it", (): void => {
    const points: number[] = outline(
      markAffordances({
        path: "car",
        bounds: BOUNDS,
        affordances: [site({ kind: "wheel", radius: 0.2, travel: 90 })],
      })[1],
    );
    for (let i: number = 0; i < points.length; i += 3)
      near([Math.hypot(points[i]!, points[i + 2]!), points[i + 1]!], [0.2, 1]);
  });

  test("a site without a size gives the arrow alone", (): void => {
    assert.equal(
      markAffordances({ path: "box", bounds: BOUNDS, affordances: [site({})] })
        .length,
      1,
    );
  });
});
