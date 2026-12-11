import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanPropSite } from "./prepareHumanPropSite";
import { prepareHumanPropSites } from "./prepareHumanPropSites";

/** A prop turning about y at one radian a second while it slides along x. */
function frame(t: number): IAutoMovieRigidTransform {
  return {
    position: { x: 0.3 * t, y: 1, z: -0.2 },
    rotation: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) },
  };
}

const PROP: IAutoMovieMotionHumanProp = {
  subject: "crate",
  frame: frame(0),
  points: { corner: { point: { x: 0.25, y: -0.1, z: 0.4 }, normal: { x: 0, y: 1, z: 0 } } },
  affordances: [
    {
      id: "handle",
      kind: "handle",
      extent: null,
      frame: {
        translation: { x: -0.2, y: 0.15, z: 0.05 },
        rotation: { x: 0, y: 0, z: Math.sin(0.3), w: Math.cos(0.3) },
        scale: { x: 1, y: 1, z: 1 },
      },
    },
  ],
};

function state(prop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanPerformanceState.IPropState {
  return { prop, sharedCarry: [], tethered: [], writers: () => [], travel: () => undefined, flights: () => [], frame };
}

test("reads a still prop's sites bit for bit as their own readers, on one frame read", () => {
  let reads: number = 0;
  const counted = (t: number): IAutoMovieRigidTransform => {
    ++reads;
    return frame(t);
  };
  const ids: readonly string[] = ["handle", "corner", "handle"];
  const sites = prepareHumanPropSites(state(PROP), counted, ids);
  const own = ids.map((id: string) => prepareHumanPropSite(state(PROP), frame, id));
  for (const t of [0, 0.4, 1.7]) {
    reads = 0;
    const read: IAutoMovieRigidTransform[] = sites(t);
    assert.equal(reads, 1);
    assert.deepEqual(read, own.map((site: ReturnType<typeof prepareHumanPropSite>): IAutoMovieRigidTransform => requireMotionValue(site(t))));
  }
});

test("reads a posed prop's sites through their own readers", () => {
  const lid = {
    ...PROP.affordances![0]!,
    id: "lid",
    frame: { ...PROP.affordances![0]!.frame, translation: { x: 0.1, y: 0.4, z: 0 } },
  };
  const posed: IAutoMovieMotionHumanProp = {
    ...PROP,
    affordances: [...PROP.affordances!, lid],
    poseAt: (t: number) => ({
      affordances: [
        { ...PROP.affordances![0]!, frame: { ...PROP.affordances![0]!.frame, translation: { x: t, y: 0, z: 0 } } },
        { ...lid, frame: { ...lid.frame, translation: { x: 0.1, y: 0.4 + 0.2 * t, z: 0 } } },
      ],
    }),
  };
  const ids: readonly string[] = ["handle", "lid"];
  const sites = prepareHumanPropSites(state(posed), frame, ids);
  const own = ids.map((id: string) => prepareHumanPropSite(state(posed), frame, id));
  for (const t of [0.5, 2]) assert.deepEqual(sites(t), own.map((site: ReturnType<typeof prepareHumanPropSite>): IAutoMovieRigidTransform => requireMotionValue(site(t))));
});
