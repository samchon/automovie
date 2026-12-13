import assert from "node:assert/strict";
import { AutoMovieArchetypeCloth, AutoMovieArchetypeCord } from "@automovie/archetypes";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanObject } from "../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanTextile } from "./AutoMovieMotionHumanTextile";

const ROTATION = { x: 0, y: 0, z: 0, w: 1 };
const PLACEMENT = { at: { x: 0, y: 1.17, z: 0.3 }, yaw: 0 };
const GRID: AutoMovieMotionHumanObject.ITextile = {
  columns: 3, rows: 5, friction: 0.4,
  solver: {
    fixedStepDuration: 1 / 480, referenceSpeed: 0.6, maxSteps: 4000,
    gravity: { x: 0, y: -9.80665, z: 0 }, drag: 0.3, iterations: 4,
    stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
    compliance: { structural: 0.000001, shear: 0.00002, bend: 0.0005 },
  },
};

function at(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position: { x, y, z }, rotation: ROTATION } };
}

function heldStroke(y: number, z: number): AutoMovieMotionHumanTextile.IStroke {
  return { seconds: 0.25, to: { left: at(0.24, y, z), right: at(-0.24, y, z) } };
}

function course(prop: IAutoMovieMotionHumanProp): AutoMovieMotionHumanTextile.ICourse {
  return { prop: prop.subject, approach: 0.25, hold: 0.25, withdraw: 0.25, grasp: {
    left: { particle: 0, at: at(0.24, 1.17, 0.29) },
    right: { particle: 4, at: at(-0.24, 1.17, 0.29) },
  } };
}

/** Check native material ownership and the closed span on each hand. */
function pins(plan: IAutoMovieMotionHumanPrepared, prop: string, release: number): void {
  assert.deepEqual(plan.contacts.filter(({ kind }) => kind === "grip")
    .map(({ part, start, end, support }) => [part, start * plan.end, end * plan.end,
      support.kind === "prop" && support.subject, support.kind === "prop" && support.materialParticle]), [
    ["leftHand", 0.25, release, prop, 0], ["rightHand", 0.25, release, prop, 4],
  ]);
  for (const limb of ["leftArm", "rightArm"] as const)
    assert.ok(plan.tracks.some((track) => track.type === "limb" && track.limb === limb));
}

/** Read named event times from the public prepared motion. */
function watch(plan: IAutoMovieMotionHumanPrepared, names: string[]): number[] {
  return names.map((name) => {
    const event = plan.events.find((candidate) => candidate.name === name);
    assert.ok(event, `missing ${name}`);
    return event.time;
  });
}

/** Check the declined course has neither a realized track nor a cue. */
function refusal(
  result: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>,
  path: string,
): void {
  const finding: IAutoMovieMotionError = readMotionFinding(result);
  assert.equal(result.value, null);
  assert.equal(finding.domain, "motion");
  assert.equal(finding.path, path);
}

/**
 * @evidence contracts/development/common.md#meaningful-documentation The five scenarios name their authored strokes, material contacts and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Each public template returns its events, limb tracks and contact windows before any take is built.
 * @evidence contracts/development/testing.md#independent-expectations The authored quarter seconds, material particle indices and flag hoist ownership fix the expected plan.
 */
describe("AutoMovieMotionHumanTextile", () => {
  test("returns a located finding for each invalid textile lattice dimension", () => {
    const model = requireArchetypeFixture(AutoMovieArchetypeCloth.create({ model: "towel" }));
    const result = AutoMovieMotionHumanObject.textile("towel", model, PLACEMENT,
      { ...GRID, columns: 1, rows: 1 });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map((error) => error.path), ["textile.columns", "textile.rows"]);
    assert.ok(result.errors.every((error) =>
      error.location?.subject === "towel" && error.location.point === PLACEMENT.at,
    ));
  });

  test("folds with two native material grips through the lift and lay", async () => {
    const body = await humanFixtureBody("m-average");
    const towelResult = AutoMovieMotionHumanObject.textile(
      "towel", requireArchetypeFixture(AutoMovieArchetypeCloth.create({ model: "towel" })), PLACEMENT, GRID,
    );
    assert.ok(towelResult.success);
    const towel = towelResult.value;
    const props = { ...course(towel), lift: heldStroke(1.28, 0.29), fold: heldStroke(1.205, 0.44) };
    const context = motionActionContext(body, props, { props: [towel] });
    const plan = requireMotionValue(AutoMovieMotionHumanTextile.foldTowel(context));
    assert.equal(plan.decisive, "folded");
    assert.deepEqual(watch(plan, ["grasped", "lifted", "folded", "released"]), [0.25, 0.5, 0.75, 1]);
    pins(plan, towel.subject, 1);
    refusal(
      AutoMovieMotionHumanTextile.foldTowel({ ...context, params: { ...props, grasp: {
        left: props.grasp.left, right: { ...props.grasp.right, particle: 0 },
      } } }), "grasp");
    const unreachable: ReturnType<typeof AutoMovieMotionHumanTextile.foldTowel> =
      AutoMovieMotionHumanTextile.foldTowel({
        ...context,
        params: { ...props, grasp: { ...props.grasp, right: { ...props.grasp.right, at: at(-20, 1.17, 0.29) } } },
      });
    assert.equal(readMotionFinding(unreachable).kind, "reach");
    assert.ok(unreachable.value !== null);
    assert.ok(unreachable.value.tracks.some((track) => track.type === "limb" && track.limb === "leftArm"));
    assert.ok(unreachable.value.contacts.every(({ kind }) => kind !== "grip"));
    assert.ok(unreachable.value.events.every(({ name }) => name !== "grasped"));
  });

  test("opens, snaps and catches on the three authored sheet keys", async () => {
    const body = await humanFixtureBody("m-average");
    const sheetResult = AutoMovieMotionHumanObject.textile(
      "sheet", requireArchetypeFixture(AutoMovieArchetypeCloth.create({ model: "sheet" })), PLACEMENT, GRID,
    );
    assert.ok(sheetResult.success);
    const sheet = sheetResult.value;
    const props = { ...course(sheet), open: heldStroke(1.36, 0.29), snap: heldStroke(1.17, 0.45), catch: heldStroke(1.24, 0.36) };
    const context = motionActionContext(body, props, { props: [sheet] });
    const plan = requireMotionValue(AutoMovieMotionHumanTextile.shakeSheet(context));
    assert.equal(plan.decisive, "snapped");
    assert.deepEqual(watch(plan, ["opened", "snapped", "caught", "released"]), [0.5, 0.75, 1, 1.25]);
    pins(plan, sheet.subject, 1.25);
    refusal(
      AutoMovieMotionHumanTextile.shakeSheet({ ...context, params: { ...props, snap: { ...props.snap, seconds: 0 } } }),
      "snapped",
    );
  });

  test("draws a cord without taking over its rigid root", async () => {
    const body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(AutoMovieArchetypeCord.create({ model: "rope" }));
    const ropeResult = AutoMovieMotionHumanObject.textile("rope", model, PLACEMENT, { ...GRID, columns: 1 });
    assert.ok(ropeResult.success);
    const rope = ropeResult.value;
    const props = { ...course(rope), pull: heldStroke(1.23, 0.15) };
    const context = motionActionContext(body, props, { props: [rope] });
    const plan = requireMotionValue(AutoMovieMotionHumanTextile.pullRope(context));
    assert.equal(plan.decisive, "pulled");
    assert.deepEqual(watch(plan, ["grasped", "pulled", "released"]), [0.25, 0.5, 0.75]);
    assert.equal(plan.holds.length, 0);
    pins(plan, rope.subject, 0.75);
    const rigid = AutoMovieMotionHumanObject.prop(rope.subject, model, PLACEMENT);
    refusal(AutoMovieMotionHumanTextile.pullRope(motionActionContext(body, props, { props: [rigid] })), "prop");
  });

  test("carries each rope station with its own hand and unloads both at release", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    // A three-metre line runs from x=2.6 to -0.4 in 10 cm steps. The plane
    // supports its particle centres, one radius above the table.
    const rope: ReturnType<typeof AutoMovieMotionHumanObject.textile> = AutoMovieMotionHumanObject.textile(
      "rope", requireArchetypeFixture(AutoMovieArchetypeCord.create({ model: "rope", length: 3, diameter: 0.02 })),
      { at: { x: 1.1, y: 1.16, z: 0.29 }, yaw: 0 },
      { ...GRID, columns: 1, rows: 31,
        colliders: [{ kind: "plane", id: "station", normal: { x: 0, y: 1, z: 0 }, offset: 1.17 }] },
    );
    assert.ok(rope.success);
    const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "pull",
      performers: [{ subject: "actor", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" } }],
      props: [rope.value],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "pullRope", template: AutoMovieMotionHumanTextile.pullRope,
        params: {
          prop: "rope", approach: 0.25, hold: 0.25, withdraw: 0.25,
          grasp: {
            left: { particle: 24, at: at(0.2, 1.17, 0.29) },
            right: { particle: 28, at: at(-0.2, 1.17, 0.29) },
          },
          pull: { seconds: 0.25, to: { left: at(0.2, 1.23, 0.15), right: at(-0.2, 1.23, 0.15) } },
        },
      }).node,
    });
    assert.deepEqual(performance.errors, []);
    const read: (time: number) => number[] = requireMotionValue(performance.soft("rope"));
    const bones: ReturnType<typeof performance.bones> = performance.bones("actor");
    for (const [side, particle] of [["left", 24], ["right", 28]] as const) {
      const grip: ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip> =
        AutoMovieMotionHumanObject.prepareGrip(body, { side });
      const load: (time: number) => IAutoMovieVector3 = requireMotionValue(performance.softLoad("rope", "actor", side));
      const gap: (time: number) => number = (time: number): number => {
        const { position }: ReturnType<typeof grip> = grip(bones(time));
        const coordinates: number[] = read(time);
        const index: number = 3 * particle;
        return Math.hypot(coordinates[index]! - position.x, coordinates[index + 1]! - position.y,
          coordinates[index + 2]! - position.z);
      };
      const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      assert.ok(gap(0) > 0.1);
      assert.deepEqual(load(0), zero);
      for (const time of [0.25, 0.375, 0.5, 0.625]) assert.equal(gap(time), 0, side);
      assert.notDeepEqual(load(0.375), zero);
      assert.deepEqual(load(0.75), zero);
      assert.ok(gap(0.875) > 0.1);
    }
  });

  test("threads and cinches an anchored lace through the same two grips", async () => {
    const body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(AutoMovieArchetypeCord.create({ model: "lace", diameter: 0.004 }));
    const laceResult = AutoMovieMotionHumanObject.textile("lace", model, PLACEMENT,
      { ...GRID, columns: 1, anchors: [{ id: "eye", particle: 2, position: null }] });
    assert.ok(laceResult.success);
    const lace = laceResult.value;
    const props = { ...course(lace), cross: heldStroke(1.32, 0.33), thread: heldStroke(1.25, 0.39), cinch: heldStroke(1.27, 0.25) };
    const plan = requireMotionValue(AutoMovieMotionHumanTextile.tieShoelace(motionActionContext(body, props, { props: [lace] })));
    assert.equal(plan.decisive, "cinched");
    assert.deepEqual(watch(plan, ["crossed", "threaded", "cinched", "released"]), [0.5, 0.75, 1, 1.25]);
    pins(plan, lace.subject, 1.25);
    const looseResult = AutoMovieMotionHumanObject.textile(lace.subject, model, PLACEMENT, { ...GRID, columns: 1 });
    assert.ok(looseResult.success);
    const loose = looseResult.value;
    refusal(AutoMovieMotionHumanTextile.tieShoelace(motionActionContext(body, props, { props: [loose] })), "prop");
  });

  test("keeps the eyelet fixed and only lets free particles enter a grip", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const lace: ReturnType<typeof AutoMovieMotionHumanObject.textile> = AutoMovieMotionHumanObject.textile(
      "lace", requireArchetypeFixture(AutoMovieArchetypeCord.create({ model: "lace", diameter: 0.004 })),
      PLACEMENT, { ...GRID, columns: 1, anchors: [{ id: "eye", particle: 2, position: null }] },
    );
    assert.ok(lace.success);
    const props: AutoMovieMotionHumanTextile.ITie = {
      ...course(lace.value), cross: heldStroke(1.32, 0.33), thread: heldStroke(1.25, 0.39), cinch: heldStroke(1.27, 0.25),
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTextile.ITie> =
      motionActionContext(body, props, { props: [lace.value] });
    for (const particle of [-1, 1.5, 2, 5])
      refusal(AutoMovieMotionHumanTextile.tieShoelace({
        ...context,
        params: { ...props, grasp: { ...props.grasp, left: { ...props.grasp.left, particle } } },
      }), "grasp.left.particle");
  });

  test("waves its held staff and refuses a flag pinned to a different one", async () => {
    const body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(AutoMovieArchetypeCloth.create({ model: "flag" }));
    const rigid = AutoMovieMotionHumanObject.prop("staff", model, PLACEMENT);
    const softResult = AutoMovieMotionHumanObject.textile("flag", model, PLACEMENT, { ...GRID, staff: rigid.subject });
    assert.ok(softResult.success);
    const soft = softResult.value;
    const props: AutoMovieMotionHumanTextile.IWave = {
      flag: soft.subject, staff: rigid.subject, side: "right", frame: at(0, 0, 0),
      outward: { seconds: 0.25, pose: { ...rigid.frame, position: { ...rigid.frame.position, x: -0.03 } } },
      inward: { seconds: 0.25, pose: rigid.frame },
      settle: { seconds: 0.25, pose: { ...rigid.frame, position: { ...rigid.frame.position, z: 0.32 } } },
    };
    const context = motionActionContext(body, props, { props: [rigid, soft], holds: { right: rigid.subject } });
    const plan = requireMotionValue(AutoMovieMotionHumanTextile.waveFlag(context));
    assert.equal(plan.decisive, "reversed");
    assert.deepEqual(watch(plan, ["extended", "reversed", "settled"]), [0.25, 0.5, 0.75]);
    assert.ok(plan.holds.some(({ prop, side }) => prop === rigid.subject && side === "right"));
    refusal(AutoMovieMotionHumanTextile.waveFlag({ ...context, params: { ...props, staff: "other" } }), "flag");
    refusal(AutoMovieMotionHumanTextile.waveFlag({ ...context, params: { ...props, flag: "missing" } }), "prop");
  });
});
