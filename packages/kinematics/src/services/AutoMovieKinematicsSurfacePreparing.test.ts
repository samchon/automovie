import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { meetRound } from "../internal/surface-touch/meetRound";
import { pairSurfaces } from "../internal/surface-touch/pairSurfaces";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsSurfacePreparing } from "./AutoMovieKinematicsSurfacePreparing";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("The solids of a rig that its reader holds", (): void => {
  const RADIUS: number = 0.5;
  const rigs: readonly IAutoMovieResolvedRig[] = (["cylinder", "sphere"] as const).map((kind) =>
    acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind, radius: RADIUS }) })));
  const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const treadOf = (body: number): IAutoMovieResolvedFrameFixed => {
    const { rig, sites } = rigs[body]!;
    const { on } = rig.sites![0]!;
    assert.ok(on.type === "link");
    return { type: "fixed", body, link: sites[0]!.link, site: 0, transform: on.frame };
  };

  test("two surfaces that touch take the held solids, and are read as without them", (): void => {
    const held = rigs.map((rig) => {
      const gaps: AutoMovieKinematicsSurfacePreparing.IGaps = AutoMovieKinematicsSurfacePreparing.gaps(rig);
      return { rig, fixed: false, gaps: () => gaps };
    });
    const touchOf = (bodies: Parameters<typeof pairSurfaces>[0]["bodies"]) => {
      const pair = pairSurfaces({ bodies }, treadOf(0), treadOf(1));
      assert.ok(pair.type === "round" && pair.touch !== null);
      return { over: pair.over, touch: pair.touch };
    };
    const own = touchOf(held);
    const other = touchOf(rigs.map((rig) => ({ rig, fixed: false })));
    assert.equal(own.touch.under.body, held[0]!.gaps().get("tyre"));
    assert.equal(own.touch.over.body, held[1]!.gaps().get("tyre"));
    for (const height of [2 * RADIUS, 3 * RADIUS, 1.5 * RADIUS, 2 * RADIUS]) {
      const at: IAutoMovieRigidTransform = { ...still, position: { x: 0.1, y: height, z: 0.05 } };
      assert.deepEqual(meetRound(own.touch, own.over, at), meetRound(other.touch, other.over, at));
    }
  });

  test("a line that is laid onto a body is met by the held solids as without them", (): void => {
    let asked: number = 0;
    const lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[] = AutoMovieKinematicsSurfacePreparing.lines(rigs[1]!);
    const frame: IAutoMovieResolvedFrame = {
      type: "derived", rule: { type: "projected", from: { type: "world" }, onto: ["ball"] },
      of: [{ type: "fixed", body: -1, link: -1, site: -1, transform: { ...still, position: { x: 0.1, y: 2, z: 0 } } }],
      bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1,
    };
    const place = (body: AutoMovieKinematicsFrameReading.IBody): readonly AutoMovieKinematicsFrameReading.IPlaced[] =>
      acceptStaged(AutoMovieKinematicsFrameReading.place({
        bodies: [body], relations: [], loose: [], frames: [frame], bases: null, kept: [], tolerance: 1e-3,
        links: [acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
          rig: body.rig, want: {}, pose: { body: 0, root: still, values: Float64Array.of(0), velocity: null, rates: null },
        }))],
      }));
    const placed = place({ rig: rigs[1]!, lines: () => {
      ++asked;
      return lines;
    } });
    assert.equal(asked, 1);
    assert.ok(Math.abs(placed[0]!.at.position.y - Math.sqrt(RADIUS ** 2 - 0.1 ** 2)) < 1e-9);
    assert.deepEqual(placed, place({ rig: rigs[1]! }));
  });
});
