import { vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMoviePerformanceReader,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { SceneArchetype } from "../scenes/package/SceneArchetype";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;
const UNIT_SCALE = { x: 1, y: 1, z: 1 } as const;

function makeAffordance(id: string, x: number, y: number, z: number): IAutoMovieAffordance {
  return {
    id,
    kind: "surface",
    extent: null,
    frame: { translation: { x, y, z }, rotation: IDENTITY_ROTATION, scale: UNIT_SCALE },
  };
}

/**
 * Verify world-frame affordance composition and bounded preparation work counts.
 *
 * Scenarios:
 *
 * 1. A rigid prop (empty articulation state) reads `prop` and `propPose` once
 *    per instant and never poses the model across repeated, reversed and
 *    multi-affordance reads.
 * 2. An articulated prop poses once per instant across multiple affordance
 *    reads and reflects state changes across instants without stale state.
 */
describe("sceneAffordanceFrame", () => {
  test("skips posing for rigid props and composes world frames across out-of-order reads", () => {
    let propReads = 0;
    let poseReads = 0;
    let modelPoseCalls = 0;
    const sites: Record<string, IAutoMovieAffordance> = {
      tip: makeAffordance("tip", 0.25, 0.5, -0.1),
      grip: makeAffordance("grip", 0, 0.1, 0),
    };
    const model = {
      affordance: (id: string): IAutoMovieAffordance => sites[id]!,
      reader: {
        read: () => {
          ++modelPoseCalls;
          return { success: true as const, value: { sites } };
        },
      },
    } as unknown as SceneArchetype.Model;
    const performance = {
      prop: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => {
        ++propReads;
        return {
          success: true as const,
          value: {
            position: { x: filmSecond, y: 2, z: -filmSecond },
            rotation: IDENTITY_ROTATION,
          },
        };
      },
      propPose: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => {
        ++poseReads;
        return {
          success: true as const,
          value: {
            frame: {
              position: { x: filmSecond, y: 2, z: -filmSecond },
              rotation: IDENTITY_ROTATION,
            },
            travels: {},
          },
        };
      },
    } as unknown as IAutoMoviePerformanceReader;

    const read = sceneAffordanceFrame.prepare(performance, model, "tool");
    assert.equal(propReads, 0);
    assert.equal(poseReads, 0);

    const times = [1.5, 0, 2.25, 1.5];
    for (const seconds of times) {
      const at = read(seconds);
      const tip: IAutoMovieTransform = at("tip").pose;
      const grip: IAutoMovieTransform = at("grip").pose;
      assert.ok(vclose(tip.translation, { x: seconds + 0.25, y: 2.5, z: -seconds - 0.1 }, 1e-12));
      assert.ok(vclose(grip.translation, { x: seconds, y: 2.1, z: -seconds }, 1e-12));
    }
    assert.equal(propReads, times.length, "prop root is read once per instant across multiple affordances");
    assert.equal(poseReads, times.length, "prop articulation is read once per instant across multiple affordances");
    assert.equal(modelPoseCalls, 0, "rigid prop with empty state never poses");
  });

  test("poses once per instant across multiple affordances and reflects changed states", () => {
    let modelPoseCalls = 0;
    const model = {
      archetype: "rig",
      parts: [],
      affordances: [],
      affordance: (id: string): IAutoMovieAffordance => makeAffordance(id, 0, 0, 0),
      reader: {
        read: ({ state }: { type: "pose"; state: Readonly<Record<string, readonly number[]>> }) => {
          ++modelPoseCalls;
          const slide: number = state.slide?.[0] ?? 0;
          return {
            success: true as const,
            value: {
              parts: [],
              affordances: [
                makeAffordance("left", -0.2, slide, 0),
                makeAffordance("right", 0.2, slide, 0),
              ],
            },
          };
        },
      },
    } as unknown as SceneArchetype.Model;
    const performance = {
      prop: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => ({
        success: true as const,
        value: {
          position: { x: 0, y: 1, z: filmSecond },
          rotation: IDENTITY_ROTATION,
        },
      }),
      propPose: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => ({
        success: true as const,
        value: {
          frame: {
            position: { x: 0, y: 1, z: filmSecond },
            rotation: IDENTITY_ROTATION,
          },
          travels: { slide: 0.5 * filmSecond },
        },
      }),
    } as unknown as IAutoMoviePerformanceReader;

    const read = sceneAffordanceFrame.prepare(performance, model, "rig");
    const first = read(2);
    assert.ok(vclose(first("left").pose.translation, { x: -0.2, y: 2, z: 2 }, 1e-12));
    assert.ok(vclose(first("right").pose.translation, { x: 0.2, y: 2, z: 2 }, 1e-12));
    assert.equal(modelPoseCalls, 1, "both affordances at t=2 share one pose");

    const second = read(4);
    assert.ok(vclose(second("left").pose.translation, { x: -0.2, y: 3, z: 4 }, 1e-12));
    assert.equal(modelPoseCalls, 2, "reading a later instant poses the updated state");
  });
});
