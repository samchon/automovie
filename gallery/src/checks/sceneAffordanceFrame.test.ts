import { vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieRigidTransform,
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
 * 1. A rigid prop (empty articulation state) binds `prop` and `state` once
 *    during preparation and never calls `articulate` across repeated, reversed
 *    and multi-affordance reads.
 * 2. An articulated prop articulates once per instant across multiple affordance
 *    reads and reflects state changes across instants without stale state.
 */
describe("sceneAffordanceFrame", () => {
  test("skips articulation for rigid props and composes world frames across out-of-order reads", () => {
    let propBindings = 0;
    let stateBindings = 0;
    let articulateCalls = 0;
    const sites: Record<string, IAutoMovieAffordance> = {
      tip: makeAffordance("tip", 0.25, 0.5, -0.1),
      grip: makeAffordance("grip", 0, 0.1, 0),
    };
    const model = {
      affordance: (id: string): IAutoMovieAffordance => sites[id]!,
      articulate: () => {
        ++articulateCalls;
        return { success: true as const, value: model };
      },
    } as unknown as SceneArchetype.Model;
    const performance = {
      prop: () => {
        ++propBindings;
        return (seconds: number): IAutoMovieRigidTransform => ({
          position: { x: seconds, y: 2, z: -seconds },
          rotation: IDENTITY_ROTATION,
        });
      },
      state: () => {
        ++stateBindings;
        return (): Record<string, number> => ({});
      },
    } as unknown as IAutoMovieMotionHumanPerformance.IView;

    const read = sceneAffordanceFrame.prepare(performance, model, "tool");
    assert.equal(propBindings, 1);
    assert.equal(stateBindings, 1);

    for (const seconds of [1.5, 0, 2.25, 1.5]) {
      const at = read(seconds);
      const tip: IAutoMovieTransform = at("tip").pose;
      const grip: IAutoMovieTransform = at("grip").pose;
      assert.ok(vclose(tip.translation, { x: seconds + 0.25, y: 2.5, z: -seconds - 0.1 }, 1e-12));
      assert.ok(vclose(grip.translation, { x: seconds, y: 2.1, z: -seconds }, 1e-12));
    }
    assert.equal(propBindings, 1, "prop reader is bound once");
    assert.equal(stateBindings, 1, "state reader is bound once");
    assert.equal(articulateCalls, 0, "rigid prop with empty state never articulates");
  });

  test("articulates once per instant across multiple affordances and reflects changed states", () => {
    let articulateCalls = 0;
    const model = {
      affordance: (id: string): IAutoMovieAffordance => makeAffordance(id, 0, 0, 0),
      articulate: (state: Readonly<Record<string, number>>) => {
        ++articulateCalls;
        const slide: number = state.slide ?? 0;
        return {
          success: true as const,
          value: {
            affordance: (id: string): IAutoMovieAffordance =>
              makeAffordance(id, id === "left" ? -0.2 : 0.2, slide, 0),
          },
        };
      },
    } as unknown as SceneArchetype.Model;
    const performance = {
      prop: () => (seconds: number): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 1, z: seconds },
        rotation: IDENTITY_ROTATION,
      }),
      state: () => (seconds: number): Record<string, number> => ({ slide: 0.5 * seconds }),
    } as unknown as IAutoMovieMotionHumanPerformance.IView;

    const read = sceneAffordanceFrame.prepare(performance, model, "rig");
    const first = read(2);
    assert.ok(vclose(first("left").pose.translation, { x: -0.2, y: 2, z: 2 }, 1e-12));
    assert.ok(vclose(first("right").pose.translation, { x: 0.2, y: 2, z: 2 }, 1e-12));
    assert.equal(articulateCalls, 1, "both affordances at t=2 share one articulation");

    const second = read(4);
    assert.ok(vclose(second("left").pose.translation, { x: -0.2, y: 3, z: 4 }, 1e-12));
    assert.equal(articulateCalls, 2, "reading a later instant articulates the updated state");
  });
});
