import type { IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { keepRoot } from "../test/trial/keepRoot";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { turnBy } from "../test/trial/turnBy";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { findLed } from "./findLed";
import { firstWay } from "./firstWay";
import { layBase } from "./layBase";
import { layWays } from "./layWays";
import { moveMasses } from "./moveMasses";
import { placeMasses } from "./placeMasses";
import { readDeclaration } from "./readDeclaration";
import { registerPasses } from "./registerPasses";
import { setTimes } from "./setTimes";

/** Number of the post among the bodies of its staging. */
const POST: number = 1;

describe("What a solve hears of a common mass", (): void => {
  test("the joints get the borders of the support, and the place only where the root does not follow the mass", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const) {
      const carried = inspect(standing(height, mass, false));
      const kept = inspect(standing(height, mass, true));
      assert.deepEqual([carried.isLed, kept.isLed], [true, false]);
      for (const { places } of [carried, kept]) {
        const borders = places.filter(({ edges }) => edges.length > 0);
        assert.equal(borders.length, 1);
        assert.deepEqual(borders[0]!.centre, [null, null, null]);
      }
      const askedOf = ({ places }: typeof carried): number => places.filter(({ centre }) => centre.some((value) => value !== null)).length;
      assert.deepEqual([askedOf(carried), askedOf(kept)], [0, 1]);
    }
  });
});

/** A post on one hinged foot, whose root is not the link that stands. */
function createPostRig(height: number, mass: number): IAutoMovieRig {
  const bar = (id: string, from: number, to: number, weight: number): ReturnType<typeof createBarLink> =>
    createBarLink({
      id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass: weight, centre: 0.5, gyration: 0.3,
    });
  return {
    type: "rig", id: "post", location: TRIAL_LOCATION,
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, height, 0.9 * mass), bar("foot", -0.1, 0, 0.1 * mass)],
    joints: [{
      id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
    }],
    sites: [{
      id: "sole", material: "surface",
      surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
      on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) } },
    }],
  };
}

/** The post stands for a second, its root carried by its mass or kept by a base. */
function standing(height: number, mass: number, isKept: boolean): IAutoMovieStaging {
  return {
    ...TRIAL_SETTING, id: "standing", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("post", createPostRig(height, mass), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      meetAt("stands", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("post", "sole")),
      ...(isKept ? [keepRoot("post")] : []),
    ],
  };
}

/** What a solve in the middle hears after the mass was moved, and whether that moves the root. */
function inspect(staging: IAutoMovieStaging): {
  readonly isLed: boolean;
  readonly places: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
} {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const found = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    // The ground may have a step of its own before it.
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
    const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    const isLed: boolean = findLed(timed).some(({ body }) => body === POST);
    // A mass on a known way is moved only when it is asked for.
    const asked = isLed ? [] : [{ body: POST, interval: { start: 0, end: 1 }, isLed: false }];
    const { movement } = valueOf(moveMasses(timed, first, first.pieces, step, [], asked));
    assert.ok(movement.masses.length > 0);
    return { isLed, places: valueOf(placeMasses(timed, movement, 0.5)) };
  });
  db.close();
  return found;
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
