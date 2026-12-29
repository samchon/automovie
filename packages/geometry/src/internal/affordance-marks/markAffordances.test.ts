import type {
  IAutoMovieMark,
  IAutoMovieModelPlace,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryAffordanceMarks } from "../../model/AutoMovieGeometryAffordanceMarks";
import { markAffordances } from "./markAffordances";

const QUARTER: number = Math.SQRT1_2;

/** A box of 1 m along X, whose arrows are 0.2 m long. */
const BOUNDS: IAutoMovieSubjectBox = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 0, z: 0 },
};

function site(props: Partial<IAutoMovieModelPlace>): IAutoMovieModelPlace {
  return {
    id: "site",
   
    frame: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    ...props,
  } as IAutoMovieModelPlace;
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
    assert.equal(arrow!.kind, "affordance/site");
    assert.ok(arrow!.shape.type === "arrows");
    near([...arrow!.shape.origins], [5, 1, 0]);
    near([...arrow!.shape.vectors], [0, 0, 0.2]);
  });

  test("a ring and a ship have arrows of one share of their size, a model of nothing none", (): void => {
    const lengths: number[] = [0.01, 100, -Infinity].map((size: number): number => {
      const [mark]: IAutoMovieMark[] = markAffordances({
        path: "subject",
        affordances: [site({})],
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
        site({ id: "seat", surface: { type: "patch",
          frame: { position: { x: 0, y: 0, z: -0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, outline: [{ x: -0.2, z: 0.25 }, { x: 0.2, z: 0.25 }, { x: 0.2, z: -0.25 }, { x: -0.2, z: -0.25 }] } }),
        site({ id: "top", width: 0.4, depth: 0.5 }),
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
        affordances: [site({ kind: "hinge", radius: 0.2, travel: 90, reverse: 90 })],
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

  test("AutoMovieGeometryAffordanceMarks.of handles extreme/non-finite bounds, reads placement once for N vs 2N affordances, and color maps kinds", (): void => {
    // Extreme wide finite bounds must not overflow max - min to Infinity.
    const wide: number = 1e308;
    const [wideMark] = AutoMovieGeometryAffordanceMarks.of({
      path: "huge",
      affordances: [site({})],
      bounds: {
        min: { x: -wide, y: -wide, z: -wide },
        max: { x: wide, y: wide, z: wide },
      },
    });
    assert.ok(wideMark?.shape.type === "arrows");
    const wideLen: number = Math.hypot(...wideMark.shape.vectors);
    assert.ok(wideLen > 0 && wideLen < Infinity, `expected finite arrow length, got ${wideLen}`);
    assert.ok(Math.abs(wideLen / (0.4 * Math.sqrt(3) * wide) - 1) < 1e-12);

    // Non-finite bounds (NaN / +Infinity) collapse cleanly to zero-length arrows.
    for (const badBounds of [
      { min: { x: Number.NaN, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
      { min: { x: 0, y: 0, z: 0 }, max: { x: Infinity, y: 1, z: 1 } },
    ]) {
      const [badMark] = AutoMovieGeometryAffordanceMarks.of({
        path: "bad",
        affordances: [site({})],
        bounds: badBounds,
      });
      assert.ok(badMark?.shape.type === "arrows");
      assert.deepEqual([...badMark.shape.vectors], [0, 0, 0]);
    }

    // Placement is prepared once across N=8 and 2N=16 affordances and preserves declared order.
    for (const count of [8, 16]) {
      let placementReads: number = 0;
      const placement = {
        get translation() {
          ++placementReads;
          return { x: 2, y: 0, z: -1 };
        },
        get rotation() {
          ++placementReads;
          return { x: 0, y: QUARTER, z: 0, w: QUARTER };
        },
        scale: { x: 1, y: 1, z: 1 },
      };
      const affordances: IAutoMovieModelPlace[] = Array.from({ length: count }, (_, i) =>
        site({ id: `s_${i}`, width: 0.4, depth: 0.2 }),
      );
      const out = AutoMovieGeometryAffordanceMarks.of({
        path: "batch",
        affordances,
        placement,
        bounds: BOUNDS,
      });
      assert.equal(out.length, count * 2);
      assert.equal(placementReads, 2, `expected 1 translation + 1 rotation read for N=${count}, got ${placementReads}`);
      assert.equal(out[0]!.path, "batch/affordance/s_0");
      assert.equal(out[out.length - 1]!.path, `batch/affordance/s_${count - 1}`);
    }

    assert.equal(typeof AutoMovieGeometryAffordanceMarks.color(undefined), "number");
    assert.equal(typeof AutoMovieGeometryAffordanceMarks.color("hinge"), "number");
    assert.notEqual(
      AutoMovieGeometryAffordanceMarks.color("hinge"),
      AutoMovieGeometryAffordanceMarks.color("slider"),
    );
  });
});
