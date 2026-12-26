import type {
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { layWays } from "../way-playing/layWays";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPosedTarget } from "./IPosedTarget";
import { layApproaches } from "./layApproaches";
import { planApproaches } from "./planApproaches";

describe("Dependency-gated movement replays in layApproaches", (): void => {
  test("independent bodies with multi-beat root groups skip redundant mid-loop playMovement replays", (): void => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "independent-roots", end: atMoment("t3"),
      bodies: [
        placeBody("a", createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {
          place: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }),
        placeBody("b", createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {
          place: { position: { x: 2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }),
      ],
      statements: [
        momentAt("t0", 0), momentAt("t1", 0.5), momentAt("t2", 1.0), momentAt("t3", 1.5),
        { ...goalOnPlace("a1", atMoment("t1"), onBody("a"), { x: 0, y: 1, z: 0 }), approach: { from: atMoment("t0") } },
        { ...goalOnPlace("b1", atMoment("t1"), onBody("b"), { x: 2, y: 1, z: 0 }), approach: { from: atMoment("t0") } },
        { ...goalOnPlace("a2", atMoment("t2"), onBody("a"), { x: 0, y: 2, z: 0 }), approach: { from: atMoment("t1") } },
        { ...goalOnPlace("b2", atMoment("t2"), onBody("b"), { x: 2, y: 2, z: 0 }), approach: { from: atMoment("t1") } },
        { ...goalOnPlace("a3", atMoment("t3"), onBody("a"), { x: 0, y: 3, z: 0 }), approach: { from: atMoment("t2") } },
        { ...goalOnPlace("b3", atMoment("t3"), onBody("b"), { x: 2, y: 3, z: 0 }), approach: { from: atMoment("t2") } },
      ],
    };
    const { timed, first } = prepare(staging);
    const makePose = (ay: number, by: number): IAutoMovieResolvedPose => ({
      bodies: [
        { body: 0, root: { position: { x: 0, y: ay, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(), velocity: null, rates: null },
        { body: 1, root: { position: { x: 2, y: by, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(), velocity: null, rates: null },
      ],
    });
    const stmt = (id: string): number => timed.staging.statements.findIndex(({ statement }) => "id" in statement && statement.id === id);
    const targets: readonly IPosedTarget[] = [
      makeTarget(0.5, [stmt("a1"), stmt("b1")], [0, 1], makePose(1, 1)),
      makeTarget(1.0, [stmt("a2"), stmt("b2")], [0, 1], makePose(2, 2)),
      makeTarget(1.5, [stmt("a3"), stmt("b3")], [0, 1], makePose(3, 3)),
    ];
    const plans: readonly IApproachPlan[] = planApproaches(timed, 0, targets);
    let playCount: number = 0;
    const countedPlay: typeof playMovement = (t, m) => {
      ++playCount;
      return playMovement(t, m);
    };
    const laid = valueOf(layApproaches(timed, first, targets, plans, [], countedPlay));
    assert.equal(playCount, 1, "independent root groups should need only the final playMovement call");
    for (const [second, expectedY] of [[0.5, 1], [1.0, 2], [1.5, 3]] as const) {
      const sample = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [0, 1], second, side: "left" }));
      near(sample.bodies[0]!.root.position.y, expectedY, 1e-4, `body a at ${second}`);
      near(sample.bodies[1]!.root.position.y, expectedY, 1e-4, `body b at ${second}`);
    }
  });

  test("carried body root group replays playMovement when its holder moved before release, and skips replay after release window", (): void => {
    const armRig: IAutoMovieRig = {
      type: "rig", id: "arm",
      materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        createBarLink({ id: "base", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.2, z: 0 }, radius: 0.05, material: "surface", mass: 5, centre: 0.5, gyration: 0.3 }),
        createBarLink({ id: "link", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 1 }, radius: 0.04, material: "surface", mass: 1, centre: 0.5, gyration: 0.3 }),
      ],
      joints: [{
        id: "lift", parent: "base", child: "link", frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: { type: "axes", axes: [{ id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
      }],
      sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "link", frame: { position: { x: 0, y: 0, z: 1 }, rotation: TRIAL_ORIGIN.rotation } } }],
    };
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "carried-handoff", end: atMoment("t3"),
      bodies: [
        { ...placeBody("arm", armRig, { place: TRIAL_ORIGIN }), fixed: true },
        placeBody("prop", createBlockRig({ id: "prop", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.5, sites: [] }), {
          place: { position: { x: 0, y: 0.2, z: 1 }, rotation: TRIAL_ORIGIN.rotation },
        }),
      ],
      statements: [
        momentAt("t0", 0), momentAt("t1", 0.5), momentAt("t2", 1.0), momentAt("t3", 1.5),
        { type: "relation", id: "holds", during: spanOf(atMoment("t0"), atMoment("t1")), meet: "frames", a: onBody("arm", "tip"), b: onBody("prop") },
        {
          type: "goal", id: "raiseArm", when: { type: "moment", at: atMoment("t1") }, approach: { from: atMoment("t0") },
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"), hold: { y: { type: "held", value: 1.0 } } },
        },
        { ...goalOnPlace("propOut", atMoment("t2"), onBody("prop"), { x: 0, y: 1.0, z: 1.5 }), approach: { from: atMoment("t1") } },
        {
          type: "goal", id: "armLater", when: { type: "moment", at: atMoment("t3") }, approach: { from: atMoment("t2") },
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"), hold: { y: { type: "held", value: 0.2 } } },
        },
        { ...goalOnPlace("propFinal", atMoment("t3"), onBody("prop"), { x: 0, y: 1.2, z: 1.8 }), approach: { from: atMoment("t2") } },
      ],
    };
    const { timed, first } = prepare(staging);
    const stmt = (id: string): number => timed.staging.statements.findIndex(({ statement }) => "id" in statement && statement.id === id);
    const armPoseAt = (deg: number, propPos: { readonly x: number; readonly y: number; readonly z: number }): IAutoMovieResolvedPose => ({
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(deg), velocity: null, rates: null },
        { body: 1, root: { position: propPos, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(), velocity: null, rates: null },
      ],
    });
    // At -45 deg pitch about +X, link tip (0,0,1) rotates to y = 0.2 + sin(45 deg), z = cos(45 deg).
    const rad: number = (45 * Math.PI) / 180;
    const heldPos = { x: 0, y: 0.2 + Math.sin(rad), z: Math.cos(rad) };
    const targets: readonly IPosedTarget[] = [
      {
        second: 0.5,
        statements: [stmt("raiseArm")],
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        roots: [],
        laid: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        knot: { second: 0.5, pose: armPoseAt(-45, heldPos), asked: [], parts: [] },
        near: armPoseAt(0, { x: 0, y: 0.2, z: 1 }),
        stated: () => false,
      },
      makeTarget(1.0, [stmt("propOut")], [1], armPoseAt(-45, { x: 0, y: 1.0, z: 1.5 })),
      {
        second: 1.5,
        statements: [stmt("armLater"), stmt("propFinal")],
        open: [
          { body: 0, root: false, coordinates: Int32Array.of(0) },
          { body: 1, root: true, coordinates: new Int32Array() },
        ],
        roots: [1],
        laid: [
          { body: 0, root: false, coordinates: Int32Array.of(0) },
          { body: 1, root: true, coordinates: new Int32Array() },
        ],
        knot: { second: 1.5, pose: armPoseAt(0, { x: 0, y: 1.2, z: 1.8 }), asked: [], parts: [] },
        near: armPoseAt(-45, { x: 0, y: 1.0, z: 1.5 }),
        stated: () => false,
      },
    ];
    const plans: readonly IApproachPlan[] = planApproaches(timed, 0, targets);
    let playCount: number = 0;
    const countedPlay: typeof playMovement = (t, m) => {
      ++playCount;
      return playMovement(t, m);
    };
    const laid = valueOf(layApproaches(timed, first, targets, plans, [], countedPlay));
    // Exactly 1 mid-loop replay (before prop's root group at t=0.5, after arm moved on [0, 0.5]) + 1 final replay!
    // Arm's later move on [1.0, 1.5] is past the [0, 0.5] hold window and prop is already placed at t=1.0 -> 0 extra replays!
    assert.equal(playCount, 2, "must replay once for carrier->prop handoff at t=0.5 and skip replay at t=1.0");
    // Verify prop starts at the lifted arm tip at t=0.5 (not the unlifted t=0 pose y=0.2) and arrives cleanly at t=1.0, t=1.5!
    const atRelease = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [1], second: 0.5, side: "right" }));
    near(atRelease.bodies[0]!.root.position.y, heldPos.y, 1e-3, "prop inherits lifted holder tip y at release");
    near(atRelease.bodies[0]!.root.position.z, heldPos.z, 1e-3, "prop inherits lifted holder tip z at release");
    const atMid = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [1], second: 1.0, side: "left" }));
    near(atMid.bodies[0]!.root.position.y, 1.0, 1e-4, "prop reaches t=1.0 target");
    const atEnd = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [1], second: 1.5, side: "left" }));
    near(atEnd.bodies[0]!.root.position.y, 1.2, 1e-4, "prop reaches t=1.5 target");
  });
});

function makeTarget(
  second: number,
  statements: readonly number[],
  roots: readonly number[],
  pose: IAutoMovieResolvedPose,
): IPosedTarget {
  const open = roots.map((body) => ({ body, root: true, coordinates: new Int32Array() }));
  return {
    second,
    statements,
    open,
    roots,
    laid: open,
    knot: { second, pose, asked: [], parts: [] },
    near: pose,
    stated: () => false,
  };
}

function prepare(staging: IAutoMovieStaging): { readonly timed: ITimed; readonly first: IMovement } {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline rig."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
  return { timed, first };
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
