import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRig,
  IAutoMovieRigJointMotion,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { linkPlace } from "./linkPlace";
import { numberRig } from "./numberRig";
import { prepareJointValues } from "./prepareJointValues";
import { prepareRigFollowing } from "./prepareRigFollowing";
import { prepareRigPoser } from "./prepareRigPoser";

const X = { x: 1, y: 0, z: 0 };
const Y = { x: 0, y: 1, z: 0 };
const Z = { x: 0, y: 0, z: 1 };
const EVEN: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about Z. */
const QUARTER: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
/** Two passes over a few links leave far less than a billionth. */
const NEAR: number = 1e-9;

function skinOf(motion: IAutoMovieRigJointMotion, turned: IAutoMovieQuaternion = EVEN, more: Partial<IAutoMovieRig> = {}): IAutoMovieSkinRig {
  return {
    root: { position: { x: 0, y: 0, z: 0 }, rotation: EVEN },
    rig: {
      type: "rig", id: "arm",
      links: ["base", "arm"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{ id: "arm", parent: "base", child: "arm", frame: { position: X, rotation: turned }, motion }],
      ...more,
    },
  };
}

function read(motion: IAutoMovieRigJointMotion, values: IAutoMovieRigPose["values"]): readonly number[] {
  const { rig, pose } = prepareRigPoser(skinOf(motion));
  return prepareJointValues(rig)(1, pose({ root: null, values }).frames).map(([, value]) => value);
}

describe("prepareJointValues", (): void => {
  test("reads turns and a slide between them that is not square to the next one", (): void => {
    const found = read(
      { type: "axes", axes: [
        { id: "yaw", motion: "turn", direction: Y, range: null, rest: 0 },
        { id: "out", motion: "slide", direction: X, range: null, rest: 0 },
        { id: "pitch", motion: "turn", direction: Z, range: null, rest: 0 },
        { id: "up", motion: "slide", direction: { x: 0.6, y: 0.8, z: 0 }, range: null, rest: 0 },
      ] },
      [["yaw", 30], ["out", 0.25], ["pitch", 40], ["up", -0.5]].map(([axis, value]) => (
        { coordinate: { of: "arm", axis: axis as string }, value: value as number })),
    );
    // Turns come first, then slides.
    [30, 40, 0.25, -0.5].forEach((value, index) => assert.ok(nclose(found[index]!, value, NEAR)));
  });

  test("reads the swing and the twist of a ball", (): void => {
    const free = { range: null, rest: 0 };
    const found = read(
      { type: "ball", axis: Y, side: X, x: free, y: free, twist: free },
      [["x", 20], ["y", -35], ["twist", 50]].map(([axis, value]) => (
        { coordinate: { of: "arm", axis: axis as string }, value: value as number })),
    );
    [20, -35, 50].forEach((value, index) => assert.ok(nclose(found[index]!, value, NEAR)));
  });

  test("reads the twist of a ball in its range, also past half a round", (): void => {
    const free = { range: null, rest: 0 };
    const twist = { range: { least: 150, most: 250 }, rest: 180 };
    for (const value of [160, 200, 245]) {
      const found = read({ type: "ball", axis: Y, side: X, x: free, y: free, twist }, [
        { coordinate: { of: "arm", axis: "x" }, value: 20 },
        { coordinate: { of: "arm", axis: "twist" }, value },
      ]);
      [20, 0, value].forEach((one, index) => assert.ok(nclose(found[index]!, one, NEAR)));
    }
  });
});

describe("prepareRigFollowing", (): void => {
  test("keeps the offset at rest and leads what only the drawn rig has", (): void => {
    const lead = prepareRigPoser(skinOf({ type: "axes", axes: [{ id: "bend", motion: "turn", direction: Z, range: null, rest: 0 }] }));
    // The drawn joint stands a quarter turn about Z further, so it bends by the same angle, and
    // a channel of its own takes twice that.
    const drawn = prepareRigPoser(skinOf(
      { type: "axes", axes: [{ id: "lift", motion: "turn", direction: Z, range: null, rest: 0 }] },
      QUARTER,
      {
        channels: [{ id: "bulge", unit: "share", range: null, rest: 0 }],
        couplings: [{
          type: "table", id: "swell", leader: { of: "arm", axis: "lift" }, follower: { of: "bulge" },
          rows: [{ leader: -180, follower: -360 }, { leader: 180, follower: 360 }],
        }],
      },
    ));
    const follow = prepareRigFollowing(drawn, lead);
    const posed = follow(lead.pose({ root: null, values: [{ coordinate: { of: "arm", axis: "bend" }, value: 25 }] }));
    assert.ok(nclose(drawn.valueOf({ of: "arm" })!(posed), 25, NEAR));
    assert.ok(nclose(drawn.valueOf({ of: "bulge" })!(posed), 50, NEAR));
    assert.deepEqual(linkPlace(posed.frames, 1), X);
  });

  test("lets a channel move a shared link by an axis that the other rig does not have", (): void => {
    const open = { id: "open", motion: "turn", direction: Z, range: null, rest: 0 } as const;
    const channels = [{ id: "aside", unit: "share", range: null, rest: 0 }] as const;
    const lead = prepareRigPoser(skinOf({ type: "axes", axes: [open] }, EVEN, { channels }));
    const drawn = prepareRigPoser(skinOf(
      { type: "axes", axes: [open, { id: "side", motion: "turn", direction: Y, range: null, rest: 0 }] },
      EVEN,
      {
        channels,
        couplings: [{ type: "sum", id: "push", terms: [
          { coordinate: { of: "arm", axis: "side" }, factor: 1 }, { coordinate: { of: "aside" }, factor: -10 },
        ], range: { least: 0, most: 0 }, holds: { of: "arm", axis: "side" } }],
      },
    ));
    const posed = prepareRigFollowing(drawn, lead)(lead.pose({ root: null, values: [
      { coordinate: { of: "arm", axis: "open" }, value: 25 }, { coordinate: { of: "aside" }, value: 0.5 },
    ] }));
    const found = prepareJointValues({ ...drawn.rig, couplings: [] })(1, posed.frames);
    [25, 5].forEach((value, index) => assert.ok(nclose(found[index]![1], value, NEAR)));
  });

  test("indexes channels and coordinates once instead of scanning quadratically across many channels", (): void => {
    const channelCount: number = 32;
    const channels = Array.from({ length: channelCount }, (_, i) => ({
      id: `ch_${i}`,
      unit: "share" as const,
      range: null,
      rest: 0,
    }));
    const open = { id: "open", motion: "turn", direction: Z, range: null, rest: 0 } as const;
    const lead = prepareRigPoser(skinOf({ type: "axes", axes: [open] }, EVEN, { channels }));
    const drawn = prepareRigPoser(skinOf({ type: "axes", axes: [open] }, EVEN, { channels }));
    let coordOfReads: number = 0;
    const trackedCoords = drawn.rig.coordinates.map((coord) => {
      const ofVal: string = coord.of;
      return {
        ...coord,
        get of(): string {
          ++coordOfReads;
          return ofVal;
        },
      };
    });
    const trackedDrawn = { ...drawn, rig: { ...drawn.rig, coordinates: trackedCoords } };
    const follow = prepareRigFollowing(trackedDrawn, lead);
    const posed = follow(lead.pose({
      root: null,
      values: [{ coordinate: { of: "ch_0" }, value: 0.75 }],
    }));
    assert.ok(nclose(drawn.valueOf({ of: "ch_0" })!(posed), 0.75, NEAR));
    // Old prepareRigFollowing scanned drawn.rig.coordinates.findIndex per lead channel (> 500 reads);
    // indexing drawn channels once reads each coordinate.of at most 4 times.
    assert.ok(coordOfReads <= 4 * trackedCoords.length, `expected <= ${4 * trackedCoords.length} coordinate.of reads, got ${coordOfReads}`);
  });

  test("numberRig indexes rig shares once instead of scanning shares per sum coupling term", (): void => {
    const count: number = 24;
    let shareIdReads: number = 0;
    const channels = Array.from({ length: count }, (_, i) => ({
      id: `ch_${i}`,
      unit: "share" as const,
      range: null,
      rest: 0,
    }));
    const shares = Array.from({ length: count }, (_, i) => {
      const sid: string = `share_${i}`;
      return {
        get id(): string {
          ++shareIdReads;
          return sid;
        },
        parts: [{ coordinate: { of: `ch_${i}` } }],
      };
    });
    const couplings = Array.from({ length: count }, (_, i) => ({
      type: "sum" as const,
      id: `sum_${i}`,
      terms: [{ coordinate: { of: `share_${i}` }, factor: 1 }],
      range: { least: -1, most: 1 },
    }));
    const numbered = numberRig({
      type: "rig",
      id: "shares",
      links: [{ id: "root", mass: null, solids: [] }],
      channels,
      shares,
      couplings,
    });
    assert.equal(numbered.couplings.length, count);
    // Old numberRig scanned rig.shares.find on every sum term (~300+ reads);
    // indexing shares once reads each share.id at most 3 times.
    assert.ok(shareIdReads <= 3 * count, `expected <= ${3 * count} share.id reads, got ${shareIdReads}`);
  });
});
