import type {
  IAutoMovieCompiledShotSource, IAutoMovieGeometryQueryReach, IAutoMovieJointPose, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmObservation } from "../operations/AutoMovieFilmObservation";
import type { ITestBody } from "./test/bodies/ITestBody";
import { TEST_BODIES } from "./test/bodies/TEST_BODIES";
import { TEST_HORSE } from "./test/bodies/TEST_HORSE";
import { TEST_MACHINE } from "./test/bodies/TEST_MACHINE";
import { TEST_PERSON } from "./test/bodies/TEST_PERSON";
import { createModel } from "./test/engine/createModel";

type Values = Record<string, number | string | boolean>;

/** One shot in which the body stands at the origin in the given pose. */
function measure(
  body: ITestBody,
  joints: readonly IAutoMovieJointPose[],
  request: Parameters<typeof AutoMovieFilmObservation.measure>[0]["request"],
): ReturnType<typeof AutoMovieFilmObservation.measure> {
  const shot: IAutoMovieCompiledShotSource = {
    eventSamples: [],
    scene: {
      id: "scene", name: null, cameras: [], lights: [],
      nodes: [{
        id: "actor", model: body.id, motion: null,
        transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
        pose: { skeleton: body.id, root: null, joints: [...joints] },
      }],
    },
    motions: [],
    shot: {
      id: "shot", name: null, scene: "scene", camera: "none", cameraMotion: null,
      performances: [], interactions: [], objectMotions: [], duration: 1,
    },
    models: [{ ...createModel(body.skeleton()), id: body.id }],
    formations: [], instanceSets: [], formationMotions: [], formationSlotMotions: [], effects: [],
  };
  return AutoMovieFilmObservation.measure({
    request,
    design: { production: null, world: null, formations: new Map(), shots: new Map() },
    compiled: new Map([["shot", shot]]),
  });
}

function reach(
  body: ITestBody, position: IAutoMovieVector3, chain?: IAutoMovieGeometryQueryReach["chain"],
): Values {
  const result = measure(body, [], {
    query: "reach", actor: "actor", target: { kind: "point", position },
    ...(chain === undefined ? {} : { chain }),
  });
  assert.ok(result.success && result.value.kind === "measurement");
  return result.value.values;
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function close(actual: unknown, expected: number, tolerance: number, message: string): void {
  assert.ok(Math.abs((actual as number) - expected) <= tolerance, `${message}: ${String(actual)}, expected ${expected}`);
}

describe("measureGeometryReach", (): void => {
  /**
   * Scenarios:
   *
   * 1. A limb of any body already holds the place where its end rests.
   * 2. A point one metre past the full length of a limb leaves exactly that metre
   *    by length, whatever the direction, and never less by the search.
   */
  test("every limb of a person, a horse and a machine is measured alike", (): void => {
    for (const body of TEST_BODIES)
      for (const limb of body.limbs) {
        const end: string = limb[limb.length - 1]!;
        const slot: string = body.slot(end);
        const base: IAutoMovieVector3 = body.rest[limb[0]!]!;
        const length: number = limb.slice(1).reduce((sum, name, index) => sum + distance(body.rest[name]!, body.rest[limb[index]!]!), 0);
        const held: Values = reach(body, body.rest[end]!);
        if (length === 0) {
          assert.ok(!(`${slot}Gap` in held), `${body.id} ${end} has no length`);
          continue;
        }
        close(held[`${slot}Gap`], 0, 1e-6, `${body.id} ${end} at rest`);
        assert.equal(held[`${slot}Reach`], "reached");
        const past: number = length + 1;
        const far: Values = reach(body, { x: base.x + 0.6 * past, y: base.y, z: base.z - 0.8 * past });
        close(far[`${slot}LengthGap`], 1, 1e-9, `${body.id} ${end} past its length`);
        assert.ok((far[`${slot}Gap`] as number) >= 1 - 1e-9);
        assert.equal(far[`${slot}Reach`], "impossible");
      }
  });

  /**
   * The hook of the machine moves on an arc of 1.5 m about the hinge at 1.5 m
   * height, from 80 degrees up to 20 degrees down, so its nearest place is known.
   *
   * Scenarios:
   *
   * 1. A point 2 m from the hinge, 30 degrees up and 0.3 m aside, is 0.5 m past
   *    the arc and 0.3 m beside it. The lengths alone leave less.
   * 2. A point under the hinge is nearest to the lowest place the hinge allows.
   * 3. A tool 0.5 m past the hook makes the arc 2 m wide.
   * 4. A point beside the arc that the lengths would allow is only not found.
   */
  test("a hinge is measured on its own arc and inside its own range", (): void => {
    const hook: string = TEST_MACHINE.slot("hook");
    const raised: IAutoMovieVector3 = { x: 0.3, y: 1.5 + 2 * 0.5, z: Math.sqrt(3) };
    const past: Values = reach(TEST_MACHINE, raised);
    close(past[`${hook}Gap`], Math.hypot(0.3, 0.5), 1e-6, "beside and past the arc");
    close(past[`${hook}LengthGap`], Math.hypot(0.3, 2) - 1.5, 1e-9, "by length");

    const low: number = (20 * Math.PI) / 180;
    close(
      reach(TEST_MACHINE, { x: 0, y: 0, z: 0 })[`${hook}Gap`],
      Math.hypot(1.5 * Math.cos(low), 1.5 - 1.5 * Math.sin(low)), 1e-6, "under the hinge",
    );

    const beside: Values = reach(TEST_MACHINE, { x: 1.5, y: 1.5, z: 0 });
    assert.ok((beside[`${hook}LengthGap`] as number) <= 1e-9);
    assert.equal(beside[`${hook}Reach`], "not-found");

    const tool: Values = reach(TEST_MACHINE, raised, {
      base: TEST_MACHINE.slot("boom"), end: TEST_MACHINE.slot("hook"), point: { x: 0, y: 0, z: 0.5 },
    });
    close(tool[`${hook}Gap`], 0.3, 1e-6, "with a tool");
    close(tool.nearestGap, 0.3, 1e-6, "the only chain");
    assert.deepEqual(Object.keys(tool).filter((key) => key.endsWith("LengthGap")), [`${hook}LengthGap`]);
  });

  /**
   * Scenarios:
   *
   * 1. A person bends at the hips to a point the arm alone does not come to, and
   *    a horse lowers its head from the withers across a branch.
   * 2. A chain that does not lead outward, and one to a joint the rig lacks, are
   *    refused at the chain.
   */
  test("a chain may cross branches, and must lead outward", (): void => {
    const hand: string = TEST_PERSON.slot("leftHand");
    const ahead: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.7 };
    assert.equal(reach(TEST_PERSON, ahead)[`${hand}Reach`], "impossible");
    // The base stands at the hips, so the length of the trunk is added.
    const bent: Values = reach(TEST_PERSON, ahead, { base: "hips", end: "leftHand" });
    assert.equal(bent[`${hand}LengthGap`], 0);
    assert.ok((bent[`${hand}Gap`] as number) < distance(ahead, TEST_PERSON.rest.leftUpperArm!) - 0.55);

    const muzzle: string = TEST_HORSE.slot("muzzle");
    const withers: IAutoMovieVector3 = TEST_HORSE.rest.withers!;
    const away: Values = reach(TEST_HORSE, { x: withers.x, y: withers.y, z: withers.z + 2 }, {
      base: TEST_HORSE.slot("withers"), end: TEST_HORSE.slot("muzzle"),
    });
    const straight: number = 2 - (Math.sqrt(0.02) + 0.5 + 0.5);
    close(away[`${muzzle}LengthGap`], straight, 1e-9, "from the withers");
    close(away[`${muzzle}Gap`], straight, 2e-6, "stretched out");

    for (const chain of [{ base: "leftHand", end: "hips" }, { base: "hips", end: "jaw" }] as const) {
      const refused = measure(TEST_PERSON, [], { query: "reach", actor: "actor", target: { kind: "point", position: ahead }, chain });
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]!.path, "$input.request.chain");
    }
  });

  /**
   * Scenarios:
   *
   * 1. The boom raised by 30 degrees lifts the hook to 2.25 m.
   * 2. The fore leg of the horse, turned back by 90 degrees at the elbow, points
   *    along -z.
   */
  test("a turned joint carries what hangs on it, on any body", (): void => {
    function place(body: ITestBody, turned: string, flexion: number, asked: string, at: IAutoMovieVector3): void {
      const result = measure(body, [{ bone: body.slot(turned), flexion, abduction: null, twist: null }], {
        query: "distance",
        from: { kind: "actor", actor: "actor", bone: body.slot(asked) },
        to: { kind: "point", position: at },
      });
      assert.ok(result.success && result.value.kind === "distance");
      close(result.value.meters, 0, 1e-9, `${body.id} ${asked}`);
    }
    place(TEST_MACHINE, "boom", -30, "hook", { x: 0, y: 2.25, z: 1.5 * Math.sqrt(0.75) });
    const elbow: IAutoMovieVector3 = TEST_HORSE.rest.leftElbow!;
    place(TEST_HORSE, "leftElbow", 90, "leftForeHoof", { x: elbow.x, y: elbow.y, z: elbow.z - 0.9 });
  });
});
