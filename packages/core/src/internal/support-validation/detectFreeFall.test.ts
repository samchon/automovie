import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBody, IAutoMovieDetectFreeFall, IAutoMovieTrack, IAutoMovieVector3 } from "@automovie/interface";

import { detectFreeFall } from "./detectFreeFall";

const BODY: IAutoMovieBody = { mass: 2, centerOfMass: null };

const FLOOR: IAutoMovieVector3[] = [
  { x: -1, y: 0, z: -1 },
  { x: 1, y: 0, z: -1 },
  { x: 1, y: 0, z: 1 },
];

function props(overrides: Partial<IAutoMovieDetectFreeFall.IProps>): IAutoMovieDetectFreeFall.IProps {
  return {
    body: BODY,
    centerOfMass: { x: 0, y: 2, z: 0 },
    support: [],
    attached: false,
    falling: false,
    ...overrides,
  };
}

describe("detectFreeFall", (): void => {
  test("a supported, attached, already falling or bodiless object is not advised", (): void => {
    for (const quiet of [
      props({ support: FLOOR, centerOfMass: { x: 0.5, y: 2, z: -0.5 } }),
      props({ attached: true }),
      props({ falling: true }),
      props({ body: null }),
    ])
      assert.deepEqual(detectFreeFall(quiet), { validation: { success: true, value: null }, events: [], trajectory: null });
  });

  test("an unsupported body warns at the gravity path and falls along a projectile", (): void => {
    const result = detectFreeFall(props({ node: "vase", fallDuration: 1, fps: 4 }));
    assert.deepEqual(
      result.validation.success ? result.validation.warnings?.map(({ kind, path, expected }) => [kind, path, expected]) : [],
      [["physics", "$input.gravity", "object \"vase\" is unsupported and would fall"]],
    );
    assert.deepEqual(result.events.map(({ kind, actor, point }) => [kind, actor, point]), [
      ["fall", "vase", { x: 0, y: 2, z: 0 }],
    ]);
    assert.equal(result.trajectory?.duration, 1);
  });

  test("the proposed arc falls from rest under standard gravity, y = y0 - g t^2 / 2, for the default second", (): void => {
    const track: IAutoMovieTrack | undefined = detectFreeFall(
      props({ node: "crate", centerOfMass: { x: 0, y: 5, z: 0 } }),
    ).trajectory?.tracks.find(
      (t: IAutoMovieTrack): boolean =>
        t.channel.kind === "node" && t.channel.path === "translation",
    );
    // The last key's height, the value before its z component.
    assert.ok(track !== undefined &&
        nclose(track.values[track.values.length - 2]!, 5 - 0.5 * 9.80665));
  });

  test("an unnamed body's arc is named for an object, and an intent that defies gravity keeps the event without a warning or arc", (): void => {
    const unnamed = detectFreeFall(props({ support: FLOOR, centerOfMass: { x: 5, y: 5, z: 5 } }));
    assert.ok(unnamed.validation.success &&
        unnamed.validation.warnings?.length === 1 &&
        unnamed.validation.warnings[0]!.kind === "physics" &&
        unnamed.trajectory !== null &&
        unnamed.trajectory.id.includes("object"));
    const levitating = detectFreeFall(props({ physicsIntent: "defies-gravity" }));
    assert.deepEqual(
      [levitating.validation, levitating.events.length, levitating.trajectory],
      [{ success: true, value: null }, 1, null],
    );
  });

  test("a center outside the support hull past the margin is unsupported", (): void => {
    const result = detectFreeFall(props({ support: FLOOR, centerOfMass: { x: 3, y: 2, z: 0 }, physicsIntent: "knocked off" }));
    assert.deepEqual([result.events.length, result.trajectory, result.validation], [1, null, { success: true, value: null }]);
  });

  test("a negative margin or a nonpositive fall duration is refused alone", (): void => {
    for (const [overrides, path] of [
      [{ margin: -0.1 }, "$input.margin"],
      [{ fallDuration: 0 }, "$input.fallDuration"],
    ] as const) {
      const result = detectFreeFall(props(overrides));
      assert.deepEqual(
        [result.validation.success ? [] : result.validation.errors.map((v) => [v.kind, v.path]), result.events, result.trajectory],
        [[["range", path]], [], null],
      );
    }
  });
});
