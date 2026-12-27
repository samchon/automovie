import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { IMassGroup } from "./IMassGroup";
import { wishMass } from "./wishMass";

describe("A corrected joint beside a supported root", (): void => {
  for (const reverse of [false, true])
    test(`uses the new arm at the solved root in ${reverse ? "reversed" : "declared"} order`, (): void => {
      for (const yaw of [0, 90]) {
        const original = centre(reverse, yaw, "none");
        const revised = centre(reverse, yaw, "joint");
        // Two equal masses, one at the root, the other one metre along the arm.
        near(original[0]!, yaw ? 0.5 : 0, 1e-12, "original x");
        near(original[1]!, 0, 1e-12, "original y");
        near(original[2]!, yaw ? 0 : 0.5, 1e-12, "original z");
        near(revised[0]!, 0, 1e-12, "new x");
        near(revised[1]!, 0.5, 1e-12, "new y");
        near(revised[2]!, 0, 1e-12, "new z");
        // A third equal mass rigidly joined to the root can carry the same support.
        near(centre(reverse, yaw, "rigid")[1]!, 1 / 3, 1e-12, "new y through a rigid link");
      }
    });

  test("ignores unrelated repairs and contacts that act through a joint", (): void => {
    const original = centre(false, 0, "none");
    for (const scenario of ["later", "other", "tip"] as const)
      assert.deepEqual(centre(false, 0, scenario), original);
  });

  test("wants the mass only where a contact holds the root", (): void => {
    // The pin slides along x. It still holds the height and the depth of the root under the new arm.
    const [height, depth, ...others] = centre(false, 0, "open");
    near(height!, 0.5, 1e-12, "height over the pin");
    near(depth!, 0, 1e-12, "depth over the pin");
    assert.equal(others.length, 0);
  });

  test("reads the repaired bend without sweeping the holder of the previous root", (): void => {
    for (const reverse of [false, true]) {
      const world: string[] = [];
      const held: string[] = [];
      const placed = centre(reverse, 90, "curve", world);
      const carried = centre(reverse, 90, "carried", held);
      assert.deepEqual(carried, placed);
      near(carried[1]!, 0.5, 1e-12, "height at release");
      assert.deepEqual(world, ["mass"]);
      assert.deepEqual(held, world);
    }
  });

  test.each(["world", "snapshot", "vertical"] as const)(
    "uses the corrected centre on a declared %s root goal even without an anchored root",
    (goal) => {
      for (const yaw of [0, 90]) {
        const old = centre(false, yaw, "none", undefined, goal);
        const actual = centre(false, yaw, "joint", undefined, goal);
        const fresh = centre(false, yaw, "joint");
        // The corrected arm points up. The root has not moved at the target.
        // Moving the mass down by half a metre would move the root by that much.
        near(old[1]!, 0, 1e-12, "height before the correction");
        near(actual[1]!, fresh[1]!, 1e-12, JSON.stringify({ goal, yaw, actual, fresh, old }));
        const horizontal = goal === "vertical" ? old : fresh;
        near(actual[0]!, horizontal[0]!, 1e-12, "sideways");
        near(actual[2]!, horizontal[2]!, 1e-12, "ahead");
      }
    },
  );
});

function centre(
  reverse: boolean,
  yaw: number,
  scenario: "none" | "joint" | "rigid" | "later" | "other" | "open" | "tip" | "curve" | "carried",
  calls?: string[],
  goal?: "world" | "snapshot" | "vertical",
): readonly number[] {
  const rig = createReachRig("arm", ["x"], 1, 0);
  const rigid: boolean = scenario === "rigid";
  const arm: IAutoMovieRig = {
    ...rig,
    links: [...rig.links, ...(rigid ? [{ ...rig.links[0]!, id: "mount" }] : [])].map((link, index) => ({
      ...link,
      mass: { mass: 1, centre: { x: 0, y: 0, z: index === 1 ? 1 : 0 }, moments: { x: 1, y: 1, z: 1 }, products: TRIAL_ORIGIN.position },
    })),
    joints: [...rig.joints!, ...(rigid ? [{
      id: "fixed", parent: "root", child: "mount", frame: TRIAL_ORIGIN, motion: { type: "axes" as const, axes: [] },
    }] : [])],
    sites: [...rig.sites!, {
      id: "pivot", material: "steel", surface: { type: "point" },
      on: { type: "link", id: rigid ? "mount" : "root", frame: { ...TRIAL_ORIGIN, rotation: turnBy("x", 180) } },
    }],
  };
  const own = onBody("arm", scenario === "tip" ? "tip" : "pivot");
  const floor = onBody("ground", "floor");
  const root = goalOnPlace("root", atMoment("release"), onBody("arm"), TRIAL_ORIGIN.position);
  assert.equal(root.aim.type, "frame");
  const requested = {
    ...root,
    aim: {
      ...root.aim,
      ...(goal === "snapshot" ? { in: { type: "held" as const, at: atMoment("begin"), frame: onBody("arm") } } : {}),
      ...(goal === "vertical" ? { hold: { ...root.aim.hold, x: { type: "open" as const }, z: { type: "open" as const } } } : {}),
    },
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "pivot", end: atMoment("end"),
    bodies: [placeGround(), placeBody("arm", arm)],
    statements: [
      momentAt("begin", 0), momentAt("release", 0.5), momentAt("end", 1),
      goal !== undefined ? requested : meetAt("pin", spanOf(atMoment("begin"), atMoment("release")), reverse ? own : floor, reverse ? floor : own, {
        hold: { turnY: { type: "open" }, ...(scenario === "open" ? { x: { type: "open" as const } } : {}) },
      }),
    ],
  };
  return withTimed(staging, (timed) => {
    const body: number = 1;
    const interval = { start: 0, end: 0.5 };
    const group: IMassGroup = {
      body, until: interval.end, isLed: true, isAhead: false,
      phases: [{ phase: 0, interval, bodies: [body], contacts: [], burdens: [] }],
    };
    const pose: IAutoMovieResolvedPose = {
      bodies: [{
        body, root: { ...TRIAL_ORIGIN, rotation: turnBy("y", yaw) },
        values: Float64Array.of(0), velocity: null, rates: null,
      }],
    };
    const laid = [{ body, root: true, coordinates: Int32Array.of(0) }];
    const relation = timed.staging.statements.findIndex(({ statement }) => statement.type === (goal === undefined ? "relation" : "goal"));
    const target: IPosedTarget = {
      second: 0.5, statements: [relation], open: laid, laid, roots: [body],
      knot: { second: 0.5, pose, asked: [], parts: [] }, near: pose, starts: () => "rest",
    };
    // Only the joint comes from the preceding round. Its displaced root must not become a new target.
    const curved = scenario === "curve" || scenario === "carried";
    const piece: IAutoMovieResolvedPieces = {
      body, interval, holder: scenario === "carried" ? relation : -1,
      coordinates: [curved ? lineCurve("scalar", 0, 0.5, [0], [-90]) : null],
      still: Float64Array.of(curved ? 0 : -90),
      place: standCurve("place", goal === "snapshot" ? [0, 0, 0] : [1, 2, 3], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    };
    const base: IAutoMovieResolvedPieces = {
      ...piece, body: 0, holder: -1, coordinates: [], still: new Float64Array(0),
      place: standCurve("place", [0, -0.5, 0], interval),
    };
    const corrections = scenario === "none" ? [] : [{
      ...piece, body: scenario === "other" ? 0 : body, place: null, attitude: null,
      interval: scenario === "later" ? { start: 0.6, end: 1 } : interval,
    }];
    const counted: ITimed = {
      ...timed,
      passes: {
        ...timed.passes,
        sweepTree: (input) => {
          calls?.push(input.want.mass ? "mass" : "holder");
          return timed.passes.sweepTree(input);
        },
      },
    };
    const wishes = acceptStaged(wishMass(counted, [base, piece], group, [target], undefined, corrections));
    assert.equal(wishes.length, 1);
    assert.equal(wishes[0]!.second, interval.end);
    assert.equal(wishes[0]!.statement, relation);
    return wishes[0]!.along.map(({ place }) => place);
  });
}
