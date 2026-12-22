import { vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMoviePerformanceReader,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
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
 * 3. An object that performs its own movement, which the performance casts as a
 *    performer and refuses as a prop, reads its root and joints from its
 *    subject row.
 */
describe("sceneAffordanceFrame", () => {
  test("skips posing for rigid props and composes world frames across out-of-order reads", () => {
    let propReads = 0;
    let poseReads = 0;
    let modelPoseCalls = 0;
    const tipSite = makeAffordance("tip", 0.25, 0.5, -0.1);
    const gripSite = makeAffordance("grip", 0, 0.1, 0);
    const sites: Record<string, IAutoMovieAffordance> = {
      tip: tipSite,
      grip: gripSite,
    };
    const model: prepareGalleryModel.IPoseable = {
      archetype: "tool",
      parts: [],
      affordances: [tipSite, gripSite],
      affordance: (id: string): IAutoMovieAffordance => sites[id]!,
      reader: {
        read: () => {
          ++modelPoseCalls;
          return { success: true, value: { parts: [], affordances: [tipSite, gripSite] } };
        },
      },
    };
    const performance: Parameters<typeof sceneAffordanceFrame.prepare>[0] = {
      actions: [],
      read: () => assert.fail("a prop needs no performer sample"),
      prop: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => {
        ++propReads;
        return {
          success: true,
          value: {
            position: { x: filmSecond, y: 2, z: -filmSecond },
            rotation: IDENTITY_ROTATION,
          },
        };
      },
      propPose: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => {
        ++poseReads;
        return {
          success: true,
          value: {
            root: {
              position: { x: filmSecond, y: 2, z: -filmSecond },
              rotation: IDENTITY_ROTATION,
            },
            links: {},
            travels: {},
          },
        };
      },
    };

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
    const model: prepareGalleryModel.IPoseable = {
      archetype: "rig",
      parts: [],
      affordances: [],
      affordance: (id: string): IAutoMovieAffordance => makeAffordance(id, 0, 0, 0),
      reader: {
        read: ({ state }) => {
          ++modelPoseCalls;
          const slide: number = state.slide?.[0] ?? 0;
          return {
            success: true,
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
    };
    const performance: Parameters<typeof sceneAffordanceFrame.prepare>[0] = {
      actions: [],
      read: () => assert.fail("a prop needs no performer sample"),
      prop: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => ({
        success: true,
        value: {
          position: { x: 0, y: 1, z: filmSecond },
          rotation: IDENTITY_ROTATION,
        },
      }),
      propPose: (_id: string, { filmSecond }: IAutoMoviePerformanceReader.IInstant) => ({
        success: true,
        value: {
          root: {
            position: { x: 0, y: 1, z: filmSecond },
            rotation: IDENTITY_ROTATION,
          },
          links: {},
          travels: { slide: 0.5 * filmSecond },
        },
      }),
    };

    const read = sceneAffordanceFrame.prepare(performance, model, "rig");
    const first = read(2);
    assert.ok(vclose(first("left").pose.translation, { x: -0.2, y: 2, z: 2 }, 1e-12));
    assert.ok(vclose(first("right").pose.translation, { x: 0.2, y: 2, z: 2 }, 1e-12));
    assert.equal(modelPoseCalls, 1, "both affordances at t=2 share one pose");

    const second = read(4);
    assert.ok(vclose(second("left").pose.translation, { x: -0.2, y: 3, z: 4 }, 1e-12));
    assert.equal(modelPoseCalls, 2, "reading a later instant poses the updated state");
  });

  test("reads a moving object from its performer row", () => {
    const model: prepareGalleryModel.IPoseable = {
      archetype: "vehicle",
      parts: [],
      affordances: [],
      affordance: (id: string): IAutoMovieAffordance => makeAffordance(id, 0, 0, 0),
      reader: {
        read: ({ state }) => ({
          success: true,
          value: { parts: [], affordances: [makeAffordance("door", state.hinge?.[0] ?? 0, 0, 0)] },
        }),
      },
    };
    const travel = {
      joint: "hinge", channel: "hinge", unit: "deg", rate: null, driven: true,
    } as const;
    const performance = {
      actions: [{ performer: "car" }],
      read: ({ filmSecond }: IAutoMoviePerformanceReader.IInstant) => ({
        success: true,
        value: {
          performers: [
            { id: "driver", root: { position: { x: 9, y: 9, z: 9 }, rotation: IDENTITY_ROTATION }, travel: [] },
            {
              id: "car",
              root: { position: { x: 0, y: 1, z: filmSecond }, rotation: IDENTITY_ROTATION },
              travel: [{ ...travel, value: 0.5 * filmSecond }],
            },
          ],
        },
      }),
      prop: () => assert.fail("the performance declares no prop for a performer"),
      propPose: () => assert.fail("the performance declares no prop for a performer"),
    } as unknown as Parameters<typeof sceneAffordanceFrame.prepare>[0];

    const read = sceneAffordanceFrame.prepare(performance, model, "car");
    for (const seconds of [2, 0, 4])
      assert.ok(vclose(read(seconds)("door").pose.translation, { x: 0.5 * seconds, y: 1, z: seconds }, 1e-12));
  });
});
