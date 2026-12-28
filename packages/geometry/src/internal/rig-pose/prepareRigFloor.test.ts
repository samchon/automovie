import type {
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { IPosedRig } from "./IPosedRig";
import { linkPlace } from "./linkPlace";
import { prepareRigFloor } from "./prepareRigFloor";
import { prepareRigPoser } from "./prepareRigPoser";

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const DEGREES: number = 180 / Math.PI;

/** A row of hinges about Z, each one a metre along X from the one before. It counts how often a joint is read. */
function rowOf(count: number, floor: Partial<IAutoMovieSkinFloor>): { pose: (bend: number) => IPosedRig; reads: () => number } {
  let read: number = 0;
  const names: readonly string[] = ["ground", ...Array.from({ length: count }, (_, one) => `link${one}`)];
  const joints: readonly IAutoMovieRigJoint[] = names.slice(1).map((child, one) => ({
    id: `to-${child}`, parent: names[one]!, child, frame: { position: { x: one === 0 ? 0 : 1, y: 0, z: 0 }, rotation: STILL },
    get motion() {
      ++read;
      return { type: "axes" as const, axes: [{ id: "bend", motion: "turn" as const, direction: Z, range: null, rest: 0 }] };
    },
  }));
  const poser = prepareRigPoser({
    rig: { type: "rig", id: "row", links: names.map((id) => ({ id, mass: null, solids: [] })), joints },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    floors: [{
      normal: Y, offset: -0.2, points: [], end: { position: { x: count, y: 0, z: 0 }, clearance: 0 },
      chain: names.slice(1).map((child) => ({ coordinate: { of: `to-${child}` }, clearance: 0 })),
      ...floor,
    }],
  });
  return {
    pose: (bend) => {
      read = 0;
      const pose: IAutoMovieRigPose = { root: null, values: names.slice(1).map((child) => ({ coordinate: { of: `to-${child}` }, value: bend })) };
      return poser.pose(pose);
    },
    reads: () => read,
  };
}

describe("A chain on its floor", () => {
  test("every link lies at its clearance, and each one is placed a few times however long the chain is", () => {
    for (const count of [8, 16, 32]) {
      const row = rowOf(count, {});
      const { frames } = row.pose(-30);
      const work: number = row.reads();
      for (let link: number = 1; link <= count; ++link) {
        const { x, y } = linkPlace(frames, link);
        // The first one stands at 0, the second one falls by a half and comes to the floor, and the others lie behind it.
        assert.ok(Math.abs(y - (link === 1 ? 0 : -0.2)) < 1e-12, `${link}: ${y}`);
        if (link === 1) continue;
        const before: IAutoMovieVector3 = linkPlace(frames, link - 1);
        assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x - before.x, y - before.y) - 1) < 1e-12);
      }
      // The placement of the whole chain after each of its turns read every joint once for each of them.
      assert.ok(work <= 8 * count, `${count}: ${work}`);
    }
  });

  test("below its ceiling it halts where the point meets it, after few poses on the way", () => {
    const roof: number = 0.6;
    const ceiled = (height: number) => rowOf(1, {
      offset: -5,
      points: [{ position: { x: 1, y: 0, z: 0 }, links: ["link0"], weights: [1] }],
      ceiling: { link: "ground", normal: { x: 0, y: -1, z: 0 }, offset: -height },
    });
    const free = ceiled(5);
    assert.equal(free.pose(40).values[0], 40);
    const halt: number = AutoMovieGeometryMath.asin(roof) * DEGREES;
    for (const [bend, steps] of [[40, 2], [60, 7], [89, 10]] as const) {
      const row = ceiled(roof);
      const [taken] = row.pose(bend).values;
      assert.ok(taken! <= halt && taken! > halt - bend / 4_096, `${bend}: ${taken} instead of ${halt}`);
      // One reading of the joint is one pose of the chain. Steps of 1/16 look for the opening, and
      // eight halvings came after them.
      const poses: number = row.reads() - free.reads();
      assert.ok(poses < steps + 8, `${bend}: ${poses}`);
    }
  });

  test("indexes rig links once during preparation instead of scanning per floor point", (): void => {
    const count: number = 24;
    const names: readonly string[] = ["ground", ...Array.from({ length: count }, (_, one) => `link${one}`)];
    const joints: readonly IAutoMovieRigJoint[] = names.slice(1).map((child, one) => ({
      id: `to-${child}`,
      parent: names[one]!,
      child,
      frame: { position: { x: one === 0 ? 0 : 1, y: 0, z: 0 }, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: Z, range: null, rest: 0 }] },
    }));
    const poser = prepareRigPoser({
      rig: { type: "rig", id: "many-pts", links: names.map((id) => ({ id, mass: null, solids: [] })), joints },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    });
    let linkIdReads: number = 0;
    const trackedLinks = poser.rig.links.map((link) => {
      const idVal: string = link.id;
      return {
        ...link,
        get id(): string {
          ++linkIdReads;
          return idVal;
        },
      };
    });
    const floor: IAutoMovieSkinFloor = {
      normal: Y,
      offset: -0.2,
      chain: [{ coordinate: { of: "to-link0" }, clearance: 0 }],
      end: { position: { x: count, y: 0, z: 0 }, clearance: 0 },
      points: Array.from({ length: 40 }, (_, i) => ({
        position: { x: i * 0.1, y: 0, z: 0 },
        links: ["ground", `link${i % count}`],
        weights: [0.5, 0.5],
      })),
    };
    const numberOf = (coord: { readonly of: string; readonly axis?: string }): number =>
      poser.rig.coordinates.findIndex(
        (c) => c.of === coord.of && (coord.axis === undefined || c.axis === coord.axis),
      );
    const prepared = prepareRigFloor({ ...poser.rig, links: trackedLinks }, poser.rest, floor, numberOf);
    assert.ok(prepared !== null);
    // Old prepareRigFloor called links.findIndex four times per point-link (> 2000 id reads);
    // indexing links once reads link.id once per link (25 reads).
    assert.ok(linkIdReads <= trackedLinks.length * 2, `expected <= ${trackedLinks.length * 2} link.id reads, got ${linkIdReads}`);
  });

  test("intersects periodic clearance roots with the legal joint range instead of clamping to an illegal bound", (): void => {
    const poser = prepareRigPoser({
      rig: {
        type: "rig",
        id: "periodic-hinge",
        links: [
          { id: "ground", mass: null, solids: [] },
          { id: "arm", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "hinge",
            parent: "ground",
            child: "arm",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "bend",
                  motion: "turn",
                  direction: Z,
                  range: { least: 0, most: 300 },
                  rest: 0,
                },
              ],
            },
          },
        ],
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
      floors: [
        {
          normal: Y,
          offset: 0,
          points: [],
          end: { position: { x: 1, y: 0, z: 0 }, clearance: 0 },
          chain: [{ coordinate: { of: "hinge" }, clearance: 0 }],
        },
      ],
    });
    // At rest (0 deg) tip is at (1, 0, 0) on the floor y = 0.
    // Requested 280 deg puts tip at y = sin(280 deg) < 0.
    // The periodic clearance roots are 0, 180, 360. 360 is outside [0, 300],
    // so clamping 360 to 300 would leave tip at y = sin(300 deg) = -0.866 < 0.
    // Intersecting both root families with [0, 300] must choose the legal root 180 deg.
    const posed = poser.pose({
      root: null,
      values: [{ coordinate: { of: "hinge" }, value: 280 }],
    });
    const angle: number = posed.values[0]!;
    assert.ok(angle >= 0 && angle <= 300, `angle ${angle} out of [0, 300]`);
    assert.ok(Math.abs(angle - 180) <= 1e-12, `expected legal root 180, got ${angle}`);
  });
});
