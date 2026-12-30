import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieResolvedPart, IAutoMovieResolvedStatement, IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieStagingGoal, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IReplay } from "../span-recalling/IReplay";
import { repeatSolve } from "../span-recalling/repeatSolve";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createExcavatorRig } from "../test/trial/createExcavatorRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import type { IPosedTarget } from "./IPosedTarget";
import { poseTarget } from "./poseTarget";
import { recallPoses } from "./recallPoses";
import { solveSecond } from "./solveSecond";

const OPEN = { type: "open" } as const;

test("the opening of a hold reads the next pose before replaying its answer", () => {
  const rig = createReachRig("held", ["x", "x"], 1, 0);
  const ask = (y: number, before?: IReplay.IHistory, held = rig) => {
    const declared = timeStaging({
      ...TRIAL_SETTING, id: "preview", end: atMoment("end"),
      bodies: [placeBody("held", held, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
        {
          type: "relation", id: "stay", during: spanOf(atMoment("begin"), atMoment("end")),
          a: TRIAL_WORLD, b: onBody("held", "tip"), meet: "frames",
          hold: { x: { type: "held", value: 0 }, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        },
        goalOnValue({ id: "straight", at: atMoment("middle"), body: "held", of: "h0", axis: "turn", value: 0, spread: 0 }),
        goalOnPlace("point", atMoment("middle"), onBody("held", "tip"), { x: 0, y, z: 1 + Math.sqrt(0.75) }),
      ],
    });
    const now: IReplay.IHistory = { targets: [], spans: [], folds: [] };
    const replay: IReplay = { now, before };
    const timed = { ...declared, replay, passes: { ...declared.passes, ...recallPoses(declared.passes, replay) } };
    const base = acceptStaged(layBase(timed));
    const hold = timed.staging.statements.findIndex(({ statement }) => statement.id === "stay");
    const target = {
      second: 0, statements: [hold], roots: [],
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    };
    let calls = 0;
    const answer = acceptStaged(repeatSolve(
      timed, now.targets, before?.targets, base.pieces, 0, target,
      (at) => {
        ++calls;
        return poseTarget(at, base, target, [], [], []);
      }, (value) => value,
    ));
    assert.ok(answer);
    assert.equal(now.targets[0]?.through, 0.5);
    return { now, calls, pose: answer.knot.pose };
  };
  const first = ask(-0.5);
  const same = ask(-0.5, first.now);
  assert.equal(same.calls, 0);
  const changed = ask(0.5, same.now);
  assert.equal(changed.calls, 1);
  assert.notDeepEqual(changed.pose, first.pose);
  assert.deepEqual(changed.pose, ask(0.5).pose);
  assert.deepEqual(ask(-0.5, changed.now).pose, first.pose);
  const shared = {
    ...rig,
    shares: [{ id: "both", parts: ["h0", "h1"].map((of) => ({ coordinate: { of, axis: "turn" } })) }],
  };
  const edited = ask(-0.5, same.now, shared);
  assert.equal(edited.calls, 1);
  assert.deepEqual(edited.pose, ask(-0.5, undefined, shared).pose);
  assert.equal(ask(-0.5, edited.now, shared).calls, 0);
  const restored = ask(-0.5, edited.now);
  assert.equal(restored.calls, 1);
  assert.deepEqual(restored.pose, first.pose);
});

test("a late hold keeps its own solved posture until release, across an unrelated knot", (): void => {
  // Rotation around X leaves the tip on x=0. No position constraint chooses the angle.
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "hinge", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0),
      { values: [{ of: "h0", axis: "turn", value: 30 }] }, true)],
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("release", 2), momentAt("end", 3),
      {
        type: "relation", id: "stay", during: spanOf(atMoment("take"), atMoment("release")),
        a: TRIAL_WORLD, b: onBody("arm", "tip"), meet: "frames",
        hold: { x: { type: "held", value: 0 }, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      },
    ],
  });
  const base: Pick<IMovement, "pieces" | "added"> = acceptStaged(layBase(timed));
  const relation: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "stay");
  const open: IAutoMovieResolvedPart.IUnknown[] = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  let calls: number = 0;
  function read(second: number, solved: readonly ISolvedKnot[]): IPosedTarget {
    const answer: IPosedTarget | null = acceptStaged(poseTarget({
      ...timed,
      passes: { ...timed.passes, solvePose: (unit: string, request: AutoMovieKinematicsPoseSolve.IProps): ReturnType<typeof timed.passes.solvePose> => {
        ++calls;
        return timed.passes.solvePose(unit, request);
      } },
    }, base, { second, statements: [relation], open, roots: [] }, [], solved, []));
    assert.ok(answer);
    return answer;
  }
  const opening: IPosedTarget = read(1, []);
  near(opening.knot.pose.bodies[0]!.values[0]!, 30, TRIAL_SETTING.tolerance.angle, "entry posture");
  function earlier(second: number, angle: number, held: boolean): ISolvedKnot {
    return {
      ...opening.knot, second, asked: held ? opening.knot.asked : [],
      pose: { bodies: [{ ...opening.knot.pose.bodies[0]!, values: Float64Array.of(angle) }] },
    };
  }
  const prior: ISolvedKnot[] = [earlier(1.25, -40, true), earlier(1.5, 10, false)];
  near(read(2, prior).knot.pose.bodies[0]!.values[0]!, -40, TRIAL_SETTING.tolerance.angle, "held posture");
  near(read(1.75, [earlier(0.5, 25, true)]).near.bodies[0]!.values[0]!, 0,
    TRIAL_SETTING.tolerance.angle, "disjoint posture");
  assert.equal(calls, 0, "each posture already holds the tip, so none is searched");
});

test("a hold keeps its posture where another body has met the held one behind it", (): void => {
  // Both hinges leave their tips on x=0. The second arm comes to the tip of the first one, which stands still for it.
  const hold: IAutoMovieDirections = { x: { type: "held", value: 0 }, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "pair", end: atMoment("end"),
    bodies: ["arm", "other"].map((id) => placeBody(id, createReachRig(id, ["x"], 1, 0), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("meet", 1.5), momentAt("release", 2), momentAt("end", 3),
      { type: "relation", id: "stay", during: spanOf(atMoment("take"), atMoment("release")), a: TRIAL_WORLD, b: onBody("arm", "tip"), meet: "frames", hold },
      { type: "relation", id: "joins", during: spanOf(atMoment("meet"), atMoment("release")), a: onBody("arm", "tip"), b: onBody("other", "tip"), meet: "frames", hold },
    ],
  });
  const base: Pick<IMovement, "pieces" | "added"> = acceptStaged(layBase(timed));
  const [stay, joins] = ["stay", "joins"].map((id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)) as [number, number];
  const open: IAutoMovieResolvedPart.IUnknown[] = [0, 1].map((body) => ({ body, root: false, coordinates: Int32Array.of(0) }));
  const read = (second: number, asked: readonly number[], bodies: readonly number[], solved: readonly ISolvedKnot[]): IPosedTarget => {
    const answer: IPosedTarget | null = acceptStaged(poseTarget(timed, base, { second, statements: asked, open: open.filter(({ body }) => bodies.includes(body)), roots: [] }, [], solved, []));
    assert.ok(answer);
    return answer;
  };
  const { knot } = read(1, [stay], [0], []);
  const taken: ISolvedKnot = { ...knot, pose: { bodies: knot.pose.bodies.map((one) => (one.body === 0 ? { ...one, values: Float64Array.of(-40) } : one)) } };
  const met: ISolvedKnot = read(1.5, [joins], [1], [taken]).knot;
  const kept = (solved: readonly ISolvedKnot[]): number => read(2, [stay, joins], [0, 1], solved).near.bodies.find(({ body }) => body === 0)!.values[0]!;
  near(kept([taken, met]), -40, TRIAL_SETTING.tolerance.angle, "it was met there");
  near(kept([taken]), 0, TRIAL_SETTING.tolerance.angle, "nobody has met it yet");
  const begins: IPosedTarget = read(1.5, [stay, joins], [0, 1], [taken]);
  near(begins.near.bodies.find(({ body }) => body === 0)!.values[0]!, -40, TRIAL_SETTING.tolerance.angle, "it is met where it stands");
});

test.each([
  { name: "a leg of 0.8 m", axis: "x" as const, length: 0.4, lower: 0.35, open: [] },
  { name: "an arm of 6 m that turns level", axis: "y" as const, length: 3, lower: 2, open: [] },
  { name: "a leg whose root is wished in two directions alone", axis: "x" as const, length: 0.4, lower: 0.35, open: ["x"] },
])("$name straightens where a wish places the root that its mass has only brought near", ({ axis, length, lower, open }): void => {
  const reach: number = 2 * length;
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, tolerance: { distance: 0.001 * length, angle: 1, time: 0.001 }, id: "rise", end: atMoment("end"),
    bodies: [placeBody("body", createReachRig("body", [axis, axis], length, 0))],
    statements: [
      momentAt("begin", 0), momentAt("up", 1), momentAt("end", 2),
      {
        type: "relation", id: "holds", during: spanOf(atMoment("begin")), a: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: reach }), b: onBody("body", "tip"), meet: "frames",
        hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      },
      {
        type: "goal", id: "rises", when: { type: "moment", at: atMoment("up") },
        aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("body"), hold: Object.fromEntries(open.map((name) => [name, OPEN])) },
      },
    ],
  });
  const base: Pick<IMovement, "pieces" | "added"> = acceptStaged(layBase(timed));
  // The mass stands nearer to what the end is held at, where both hinges are bent.
  const lowered: Pick<IMovement, "pieces" | "added"> = {
    ...base, pieces: base.pieces.map((one) => ({ ...one, place: standCurve("place", [0, 0, lower], one.interval) })),
  };
  const [holds, rises] = ["holds", "rises"].map((id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)) as [number, number];
  const answer: IPosedTarget | null = acceptStaged(poseTarget(
    timed, lowered, { second: 1, statements: [holds, rises], open: [{ body: 0, root: true, coordinates: Int32Array.of(0, 1) }], roots: [0] },
    [], [], [], [], undefined, new Set([0]),
  ));
  assert.ok(answer);
  const { root, values } = answer.knot.pose.bodies[0]!;
  near(AutoMovieGeometryMath.hypot(root.position.x, root.position.y, root.position.z), 0, 0.001 * length, "place of the root");
  // Two bars that end within two tolerances of their whole reach are bent by no more than this.
  const most: number = (2 * AutoMovieGeometryMath.acos(1 - 0.001) * 180) / Math.PI;
  for (const value of values) near(value, 0, most, "hinge");
});

/** A trunk on two legs of two bars of 0.3 m each, whose hinges turn about X and rest where the hips are 0.52 m high. */
function createCrouchRig(): IAutoMovieRig {
  const rest: number = (AutoMovieGeometryMath.acos(0.52 / 0.6) * 180) / Math.PI;
  const joint = (id: string, parent: string, position: { x: number; y: number; z: number }, value: number): IAutoMovieRigJoint => ({
    id, parent, child: `${id}Link`, frame: { ...TRIAL_ORIGIN, position },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: value }] },
  });
  const sides = [["left", 0.1], ["right", -0.1]] as const;
  const below = { x: 0, y: -0.3, z: 0 };
  return {
    type: "rig", id: "legs",
    materials: [{ id: "skin", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: ["trunk", ...sides.flatMap(([side]) => [`${side}HipLink`, `${side}KneeLink`])].map((id) => ({ id, mass: null, solids: [] })),
    joints: sides.flatMap(([side, x]) => [joint(`${side}Hip`, "trunk", { x, y: 0, z: 0 }, rest), joint(`${side}Knee`, `${side}HipLink`, below, -2 * rest)]),
    sites: sides.map(([side]) => ({
      id: `${side}Foot`, material: "skin", surface: { type: "point" }, on: { type: "link", id: `${side}KneeLink`, frame: { ...TRIAL_ORIGIN, position: below } },
    })),
  };
}

test("a trunk that is wished lower bends its legs and does not lean where nothing states its lean", (): void => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "crouch", end: atMoment("end"),
    bodies: [placeBody("body", createCrouchRig(), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.52, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("low", 1), momentAt("end", 2),
      ...([["left", 0.1], ["right", -0.1]] as const).map(([side, x]): IAutoMovieStagingStatement => ({
        type: "relation", id: side, during: spanOf(atMoment("begin")), a: offsetFrom(TRIAL_WORLD, { x, y: 0, z: 0 }), b: onBody("body", `${side}Foot`), meet: "frames",
        hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      })),
      {
        type: "goal", id: "sinks", when: { type: "moment", at: atMoment("low") },
        aim: { type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0.42, z: 0 }), frame: onBody("body"), hold: { turnX: OPEN } },
      },
    ],
  });
  const base: Pick<IMovement, "pieces" | "added"> = acceptStaged(layBase(timed));
  // The mass has come near the wished place and stands upright.
  const lowered: Pick<IMovement, "pieces" | "added"> = {
    ...base, pieces: base.pieces.map((one) => ({ ...one, place: standCurve("place", [0, 0.421, 0], one.interval) })),
  };
  const statements: readonly number[] = timed.staging.statements.flatMap(({ statement }, index) => (["left", "right", "sinks"].includes(statement.id) ? [index] : []));
  const answer: IPosedTarget | null = acceptStaged(poseTarget(
    timed, lowered, { second: 1, statements, open: [{ body: 0, root: true, coordinates: Int32Array.of(0, 1, 2, 3) }], roots: [0] },
    [], [], [], [], undefined, new Set([0]),
  ));
  assert.ok(answer);
  const { root } = answer.knot.pose.bodies[0]!;
  near(root.position.y, 0.42, TRIAL_SETTING.tolerance.distance, "height of the trunk");
  // The least sum of squares over both hips and the lean would lie back by two thirds of the bend, 10.4 degrees.
  near((2 * AutoMovieGeometryMath.atan2(root.rotation.x, root.rotation.w) * 180) / Math.PI, 0, TRIAL_SETTING.tolerance.angle, "its lean");
});

test("a trunk whose bent legs meet every wish and only miss its balance goes on from there and does not lie back", (): void => {
  const rig: IAutoMovieRig = createCrouchRig();
  const { mass } = createBlockRig({ id: "weight", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }).links[0]!;
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "balance", end: atMoment("end"),
    bodies: [placeBody("body", { ...rig, links: rig.links.map((link) => (link.id === "trunk" ? { ...link, mass } : link)) }, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.52, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("low", 1), momentAt("end", 2),
      ...([["left", 0.1], ["right", -0.1]] as const).map(([side, x]): IAutoMovieStagingStatement => ({
        type: "relation", id: side, during: spanOf(atMoment("begin")), a: offsetFrom(TRIAL_WORLD, { x, y: 0, z: 0 }), b: onBody("body", `${side}Foot`), meet: "frames",
        hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      })),
      {
        type: "goal", id: "sinks", when: { type: "moment", at: atMoment("low") },
        aim: { type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0.42, z: 0 }), frame: onBody("body"), hold: { z: OPEN, turnX: OPEN } },
      },
    ],
  });
  const base: Pick<IMovement, "pieces" | "added"> = acceptStaged(layBase(timed));
  const lowered: Pick<IMovement, "pieces" | "added"> = {
    ...base, pieces: base.pieces.map((one) => ({ ...one, place: standCurve("place", [0, 0.421, 0], one.interval) })),
  };
  const statements: readonly number[] = timed.staging.statements.flatMap(({ statement }, index) => (["left", "right", "sinks"].includes(statement.id) ? [index] : []));
  /** Where the legs begin in each question that opens the root, and where the questions before it have left them. */
  const begun: (readonly number[])[] = [];
  const legs: number[] = [0, 0, 0, 0];
  const answer: IPosedTarget | null = acceptStaged(poseTarget(
    { ...timed, passes: { ...timed.passes, solvePose: (unit: string, request: AutoMovieKinematicsPoseSolve.IProps): ReturnType<typeof timed.passes.solvePose> => {
      const solved = timed.passes.solvePose(unit, request);
      if (request.part.unknowns.some((one) => one.root)) begun.push([...request.near.bodies[0]!.values]);
      else for (const one of request.part.unknowns)
        for (const coordinate of one.coordinates) legs[coordinate] = solved.value!.pose.bodies[0]!.values[coordinate]!;
      return solved;
    } } },
    lowered, { second: 1, statements, open: [{ body: 0, root: true, coordinates: Int32Array.of(0, 1, 2, 3) }], roots: [0] },
    // The weight has to come 3 cm ahead of the hips, which no joint can give it while the root stands.
    [], [], [{ bodies: Int32Array.of(0), centre: [null, null, null], velocity: null, rank: 300, edges: [{ normal: { x: 0, y: 0, z: -1 }, most: -0.03 }] }], [], undefined, new Set([0]),
  ));
  assert.ok(answer);
  assert.deepEqual(begun, [legs], "one question opens the root, and it begins at the legs that were found");
  assert.ok(answer.knot.parts.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "met")));
  const { root } = answer.knot.pose.bodies[0]!;
  near(root.position.y, 0.42, TRIAL_SETTING.tolerance.distance, "height of the trunk");
  assert.ok(root.position.z >= 0.03 - TRIAL_SETTING.tolerance.distance, `${root.position.z} m ahead`);
  // A shift of 3 cm turns the legs by about 4 degrees, and the trunk takes two thirds of that at most.
  // Begun anew from the rest, it takes two thirds of the whole bend, which lies back by about 10 degrees.
  const lean: number = (2 * AutoMovieGeometryMath.atan2(root.rotation.x, root.rotation.w) * 180) / Math.PI;
  assert.ok(Math.abs(lean) <= (2 / 3) * (AutoMovieGeometryMath.atan2(0.03, 0.42) * 180) / Math.PI + TRIAL_SETTING.tolerance.angle, `it leans by ${lean} degrees`);
});

const FREE: IAutoMovieDirections = { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };

/**
 * Bodies whose first joint starts at 30 degrees and rests at 0. What `stays` keeps is the same at every angle of
 * that joint, and only the angle `shared` meets what `lifts` asks.
 */
const TURNERS: readonly ITurner[] = [
  {
    // The bar of 1 m turns about X, so its tip stays on x = 0 and is sin 40 degrees high at -40.
    name: "a bar", rig: createReachRig("bar", ["x"], 1, 0), joint: "h0", axis: "turn", site: "tip", shared: -40,
    stays: { ...FREE, x: { type: "held", value: 0 } }, lifts: { ...FREE, y: { type: "held", value: 0.6427876096865393 } },
  },
  {
    // A swing keeps the height of the hook, 1.9 + 6.245 sin 30 - 3.113 sin 70 - 1.91 m. The hook is
    // 0.12 + 6.245 cos 30 + 3.113 cos 70 = 6.593 m away from the axis, and sin 40 of that aside at 40 degrees.
    name: "a machine", rig: createExcavatorRig(1), joint: "swing", axis: "swing", site: "hook", shared: 40,
    stays: { ...FREE, y: { type: "held", value: 0.187237 } }, lifts: { ...FREE, x: { type: "held", value: 4.237923 } },
  },
];

interface ITurner {
  readonly name: string;
  readonly rig: IAutoMovieRig;
  readonly joint: string;
  readonly axis: string;
  readonly site: string;
  readonly shared: number;
  readonly stays: IAutoMovieDirections;
  readonly lifts: IAutoMovieDirections;
}

test.each(TURNERS)("a hold does not carry on an angle that a contact which has ended had decided, on $name", (turner: ITurner): void => {
  const { rig, joint, site } = turner;
  // The second contact lasts until the middle, on the same body or on another one.
  const readings: { lifted: string; together: number; alone: number }[] = ["held", "other"].map((lifted: string): { lifted: string; together: number; alone: number } => {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "shared", end: atMoment("end"),
      bodies: ["held", "other"].map((id: string): ReturnType<typeof placeBody> => placeBody(id, rig, { values: [{ of: joint, value: 30 }] }, true)),
      statements: [
        momentAt("begin", 0), momentAt("take", 1), momentAt("middle", 1.5), momentAt("release", 2), momentAt("end", 3),
        {
          type: "relation", id: "stay", during: spanOf(atMoment("take"), atMoment("release")),
          a: TRIAL_WORLD, b: onBody("held", site), meet: "frames", hold: turner.stays,
        },
        {
          type: "relation", id: "lift", during: spanOf(atMoment("take"), atMoment("middle")),
          a: TRIAL_WORLD, b: onBody(lifted, site), meet: "frames", hold: turner.lifts,
        },
      ],
    });
    const base: Pick<IMovement, "pieces" | "added"> = acceptStaged(layBase(timed));
    const numberOf = (id: string): number =>
      timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === id);
    const open: IAutoMovieResolvedPart.IUnknown[] = [0, 1].map((body: number): IAutoMovieResolvedPart.IUnknown => ({ body, root: false, coordinates: Int32Array.of(0) }));
    const angleAt = (second: number, statements: readonly number[], solved: readonly ISolvedKnot[]): readonly [number, ISolvedKnot] => {
      const answer: IPosedTarget | null = acceptStaged(poseTarget(timed, base, { second, statements, open, roots: [] }, [], solved, []));
      assert.ok(answer);
      return [answer.knot.pose.bodies.find(({ body }): boolean => body === 0)!.values[0]!, answer.knot];
    };
    const [together, knot]: readonly [number, ISolvedKnot] = angleAt(1, [numberOf("stay"), numberOf("lift")], []);
    const [alone]: readonly [number, ISolvedKnot] = angleAt(2, [numberOf("stay")], [knot]);
    return { lifted, together, alone };
  });
  const detail: string = JSON.stringify(readings);
  const [shared, apart] = readings;
  near(shared!.together, turner.shared, TRIAL_SETTING.tolerance.angle, detail);
  near(shared!.alone, 0, TRIAL_SETTING.tolerance.angle, detail);
  // A contact of another chain decides nothing here, so the hold keeps its own opening.
  near(apart!.together, 30, TRIAL_SETTING.tolerance.angle, detail);
  near(apart!.alone, 30, TRIAL_SETTING.tolerance.angle, detail);
});

test.each(TURNERS)("a posture that two contacts held together lasts until the first of them ends, on $name", ({ rig, joint, site, stays }: ITurner): void => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "together", end: atMoment("end"),
    bodies: [placeBody("held", rig, { values: [{ of: joint, value: 30 }] }, true)],
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("release", 2), momentAt("end", 3),
      ...["release", "end"].map((until): IAutoMovieStagingStatement => ({
        type: "relation", id: `until-${until}`, during: spanOf(atMoment("take"), atMoment(until)),
        a: TRIAL_WORLD, b: onBody("held", site), meet: "frames", hold: stays,
      })),
    ],
  });
  const base = acceptStaged(layBase(timed));
  const relations: number[] = timed.staging.statements.flatMap(({ statement }, index) => (statement.type === "relation" ? [index] : []));
  const solved: ISolvedKnot[] = [];
  for (const second of [1, 2]) {
    const answer: IPosedTarget | null = acceptStaged(poseTarget(
      timed, base, { second, statements: relations, open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], roots: [] }, [], solved, [],
    ));
    assert.ok(answer);
    solved.push(answer.knot);
  }
  for (const { second, pose } of solved) near(pose.bodies[0]!.values[0]!, 30, TRIAL_SETTING.tolerance.angle, `at ${second} s`);
});

test.each([
  { name: "straight at rest", rest: 0, sides: [1, -1] },
  // A chain that rests bent has its side from there, whatever a contact before had decided.
  { name: "bent at rest", rest: 20, sides: [1, 1] },
])("the next contact folds an arm that is $name to the right side", ({ rest, sides }): void => {
  // The tip stands before the shoulder, so the elbow can lie on either side of the line between them.
  const pin = (id: string, from: string, until: string, z: number): IAutoMovieStagingStatement => ({
    type: "relation", id, during: spanOf(atMoment(from), atMoment(until)), meet: "frames",
    a: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z }), b: onBody("arm", "tip"), hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
  });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "changes", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "x"], 1, rest), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("leave", 1.5), momentAt("next", 2), momentAt("end", 3),
      pin("first", "take", "leave", 1.4), pin("second", "next", "end", 1.6),
    ],
  });
  const base = acceptStaged(layBase(timed));
  const numberOf = (id: string): number => timed.staging.statements.findIndex(({ statement }) => statement.id === id);
  const ask = (second: number, statement: string, solved: readonly ISolvedKnot[]): IPosedTarget => acceptStaged(poseTarget(
    timed, base, { second, statements: [numberOf(statement)], open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], roots: [] }, [], solved, [],
  )) ?? assert.fail("The pin opens the arm.");
  const { knot } = ask(1, "first", []);
  // Both bars of 1 m lean half of the bend, so the tip is 2 cos(bend / 2) away.
  const bendOf = (reach: number): number => (2 * AutoMovieGeometryMath.acos(reach / 2) * 180) / Math.PI;
  const bends: number[] = [1, -1].map((side) => {
    const values: Float64Array = Float64Array.of((-side * bendOf(1.4)) / 2, side * bendOf(1.4));
    const stood: ISolvedKnot = { ...knot, pose: { bodies: knot.pose.bodies.map((one) => ({ ...one, values })) } };
    const answer: IPosedTarget = ask(2, "second", [stood]);
    // The posture of the contact before gives no more than the side. The departure counts from the rest.
    assert.deepEqual(Array.from(answer.near.bodies[0]!.values), [rest, rest]);
    return answer.knot.pose.bodies[0]!.values[1]!;
  });
  bends.forEach((bend, index) => near(bend, sides[index]! * bendOf(1.6), TRIAL_SETTING.tolerance.angle, JSON.stringify(bends)));
});

test.each([-1, 1])("a reach that is asked again folds an arm to the side where it was bent since then, %i", (side): void => {
  // The shoulder rests straight, and the tip can be reached with the elbow on either side.
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "again", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("first", 1), momentAt("between", 2), momentAt("last", 3), momentAt("end", 4),
      {
        ...goalOnPlace("reach", atMoment("first"), onBody("arm", "tip"), { x: 0, y: 0, z: 1.6 }),
        when: spanOf(atMoment("first"), atMoment("last")), by: [{ body: "arm", of: "h0" }, { body: "arm", of: "h1" }], roots: [],
      },
    ],
  });
  const base = acceptStaged(layBase(timed));
  const reach: number = timed.staging.statements.findIndex(({ statement }) => statement.id === "reach");
  const ask = (second: number, posed: readonly IPosedTarget[], solved: readonly ISolvedKnot[]): IPosedTarget => acceptStaged(poseTarget(
    timed, base, { second, statements: [reach], open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], roots: [] }, posed, solved, [],
  )) ?? assert.fail("The reach opens the arm.");
  const first: IPosedTarget = ask(1, [], []);
  // Something else has bent the arm at 2 s.
  const bend: number = 90;
  const values: Float64Array = Float64Array.of((-side * bend) / 2, side * bend);
  const between: ISolvedKnot = { ...first.knot, second: 2, pose: { bodies: first.knot.pose.bodies.map((one) => ({ ...one, values })) } };
  // Both bars of 1 m lean half of the bend, so the tip is 2 cos(bend / 2) away.
  const expected: number = (side * 2 * AutoMovieGeometryMath.acos(0.8) * 180) / Math.PI;
  near(ask(3, [first], [first.knot, between]).knot.pose.bodies[0]!.values[1]!, expected, TRIAL_SETTING.tolerance.angle, "elbow");
});

/** An addition of 20 degrees on the joint of a turner, as long as its staging lasts. */
const LIFTED: number = 20;
const lifting = (joint: string): IAutoMovieStagingStatement => ({
  type: "addition", id: "lifting", during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
  law: { type: "keys", curve: { keys: [{ at: atMoment("begin"), value: LIFTED }] } },
  on: [{ type: "coordinate", coordinate: { body: "held", of: joint }, factor: 1 }],
});

test.each(TURNERS)("an addition lies once on a start that already carries it, on $name", ({ rig, joint, site, stays }: ITurner): void => {
  // The wish holds at every angle of the joint, so nothing takes back what is added too often.
  const answers: number[] = [0, 10].map((start: number): number => {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "wished", end: atMoment("end"),
      bodies: [placeBody("held", rig, { values: [{ of: joint, value: start }] }, true)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        {
          type: "goal", id: "wish", when: { type: "moment", at: atMoment("middle") }, by: [{ body: "held", of: joint }],
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("held", site), hold: stays },
        },
        lifting(joint),
      ],
    });
    const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
    const wish: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "wish");
    const answer: IPosedTarget | null = acceptStaged(poseTarget(
      timed, base, { second: 1, statements: [wish], open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], roots: [] }, [], [], [],
    ));
    assert.ok(answer);
    return answer.knot.pose.bodies[0]!.values[0]!;
  });
  [LIFTED, 10 + LIFTED].forEach((expected, index) => near(answers[index]!, expected, TRIAL_SETTING.tolerance.angle, JSON.stringify(answers)));
});

test.each(["x", "y"] as const)("a joint still begins where the movement stands when the addition of another one is laid on, on hinges about %s", (axis): void => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "sources", end: atMoment("end"),
    bodies: [placeBody("held", createReachRig("held", [axis, axis], 1, 0), { values: [{ of: "h0", value: 30 }] }, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      {
        type: "goal", id: "wish", when: { type: "moment", at: atMoment("middle") }, by: [{ body: "held", of: "h0" }],
        aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("held", "tip"), hold: { ...FREE, [axis]: { type: "held", value: 0 } } },
      },
      lifting("h1"),
    ],
  });
  const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
  const wish: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "wish");
  const answer: IPosedTarget | null = acceptStaged(poseTarget(
    timed, base, { second: 1, statements: [wish], open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], roots: [] }, [], [], [],
  ));
  assert.ok(answer);
  const [first, second] = answer.near.bodies[0]!.values;
  near(first!, 30, TRIAL_SETTING.tolerance.angle, "where it stands");
  near(second!, LIFTED, TRIAL_SETTING.tolerance.angle, "its rest with the addition");
  assert.deepEqual([0, 1].map((coordinate) => answer.starts(0, coordinate)), ["movement", "given"]);
});

test.each(TURNERS)("an addition lies once on each posture that a hold carries on, on $name", ({ rig, joint, site, stays }: ITurner): void => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "carried", end: atMoment("end"),
    bodies: [placeBody("held", rig, { values: [{ of: joint, value: 30 }] }, true)],
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("release", 2), momentAt("end", 3),
      { type: "relation", id: "stay", during: spanOf(atMoment("take"), atMoment("release")), a: TRIAL_WORLD, b: onBody("held", site), meet: "frames", hold: stays },
      lifting(joint),
    ],
  });
  const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
  const relation: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "stay");
  const solved: ISolvedKnot[] = [];
  for (const second of [1, 1.5, 2]) {
    const answer: IPosedTarget | null = acceptStaged(poseTarget(
      timed, base, { second, statements: [relation], open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], roots: [] }, [], solved, [],
    ));
    assert.ok(answer);
    solved.push(answer.knot);
  }
  const angles: number[] = solved.map(({ pose }): number => pose.bodies[0]!.values[0]!);
  for (const one of angles) near(one, 30 + LIFTED, TRIAL_SETTING.tolerance.angle, JSON.stringify(angles));
});

test.each(TURNERS)("a wish at the end of a hold already contains the addition there, on $name", ({ rig, joint, axis, site, stays }: ITurner): void => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "closing", end: atMoment("end"),
    bodies: [placeBody("held", rig, { values: [{ of: joint, value: 30 }] }, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("late", 1), momentAt("end", 2),
      { type: "relation", id: "stay", during: spanOf(atMoment("begin"), atMoment("late")), a: TRIAL_WORLD, b: onBody("held", site), meet: "frames", hold: stays },
      goalOnValue({ id: "closes", at: atMoment("late"), body: "held", of: joint, axis, value: -40, spread: 0 }),
      lifting(joint),
    ],
  });
  const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
  const relation: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "stay");
  const answer: IPosedTarget | null = acceptStaged(poseTarget(
    timed, base, { second: 0.5, statements: [relation], open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], roots: [] }, [], [], [],
  ));
  assert.ok(answer);
  near(answer.knot.pose.bodies[0]!.values[0]!, -40, TRIAL_SETTING.tolerance.angle, "the angle that the end wishes");
});

test.each(["x", "y"] as const)("an addition lies once on the posture of the moment beside it, on hinges about %s", (axis): void => {
  // Two contacts at once decide the arm, so the second joint begins at its angle of the moment before.
  const hold: IAutoMovieDirections = { ...FREE, [axis]: { type: "held", value: 0 } };
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "beside", end: atMoment("end"),
    bodies: [placeBody("held", createReachRig("held", [axis, axis], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
      ...["stay", "also"].map((id): IAutoMovieStagingStatement => ({
        type: "relation", id, during: spanOf(atMoment("begin"), atMoment("end")), a: TRIAL_WORLD, b: onBody("held", "tip"), meet: "frames", hold,
      })),
      goalOnValue({ id: "bends", at: atMoment("middle"), body: "held", of: "h0", axis: "turn", value: -45, spread: 0 }),
      lifting("h1"),
    ],
  });
  const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
  const relations: number[] = timed.staging.statements.flatMap(({ statement }, index) => (statement.type === "relation" ? [index] : []));
  const solved: ISolvedKnot[] = [];
  for (const second of [0.5, 1]) {
    const answer: IPosedTarget | null = acceptStaged(poseTarget(
      timed, base, { second, statements: relations, open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], roots: [] }, [], solved, [],
    ));
    assert.ok(answer);
    solved.push(answer.knot);
  }
  const angles: number[] = solved.map(({ pose }): number => pose.bodies[0]!.values[1]!);
  for (const one of angles) near(one, LIFTED, TRIAL_SETTING.tolerance.angle, JSON.stringify(angles));
});

/** A wish at the middle of a staging for the first joint of a body, which rests at 0, and a start that serves it. */
interface IWisher {
  readonly name: string;
  readonly rig: IAutoMovieRig;
  readonly joint: string;
  readonly serves: number;
  readonly misses: number;
  readonly aim: IAutoMovieStagingGoal["aim"];
}

/** A hinge about Y with a ball of 0.1 m at its end, which turns past a cube with a side of 0.2 m around the ball's place at 0. */
const PADDED: IAutoMovieRig = ((hinge: IAutoMovieRig): IAutoMovieRig => ({
  ...hinge,
  links: [hinge.links[0]!, {
    ...hinge.links[1]!,
    solids: [{ kind: "sphere", id: "pad", material: "steel", radius: 0.1, transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } }],
  }],
}))(createReachRig("rod", ["y"], 1, 0));

const apart = (within: { readonly least?: number; readonly most?: number }): IAutoMovieStagingGoal["aim"] =>
  ({ type: "measure", measure: { type: "clearance", a: { bodies: ["mover"] }, b: { bodies: ["stop"] } }, within });

const WISHERS: readonly IWisher[] = [
  { name: "a clearance of a bar", rig: PADDED, joint: "h0", serves: 45, misses: 2, aim: apart({ least: 0 }) },
  { name: "a touch of a bar", rig: PADDED, joint: "h0", serves: 5, misses: 45, aim: apart({ most: 0 }) },
  // The bar of 1 m turns about X, so at 30 degrees its tip is 0.5 m below the hinge.
  { name: "a place of a bar", rig: createReachRig("bar", ["x"], 1, 0), joint: "h0", serves: 30, misses: 60, aim: goalOnPlace("", atMoment("middle"), onBody("mover", "tip"), { x: 0, y: -0.5, z: 0.8660254037844386 }).aim },
  // The hook lies 6.592939 m from the axis of the swing, so at 30 degrees half of that aside.
  { name: "a place of a machine", rig: createExcavatorRig(1), joint: "swing", serves: 30, misses: 60, aim: goalOnPlace("", atMoment("middle"), onBody("mover", "hook"), { x: 3.29647, y: 0.187237, z: 5.709653 }).aim },
];

test.each(WISHERS)("$name that holds where the joint stands begins there, and one that does not at the rest", ({ rig, joint, serves, misses, aim }: IWisher): void => {
  const read = (start: number, before: number | null): { readonly near: number; readonly answer: number; readonly measured: number } => {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "wishes", end: atMoment("end"),
      bodies: [
        placeBody("mover", rig, { values: [{ of: joint, value: start }] }, true),
        placeBody("stop", createBlockRig({ id: "stop", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } }, true),
      ],
      statements: [
        momentAt("begin", 0), momentAt("early", 0.5), momentAt("middle", 1), momentAt("end", 2),
        { type: "goal", id: "wish", when: { type: "moment", at: atMoment("middle") }, by: [{ body: "mover", of: joint }], aim },
      ],
    });
    let measured: number = 0;
    const counted: ITimed = { ...timed, passes: { ...timed.passes, prepareSurfaces: (stage) => { ++measured; return timed.passes.prepareSurfaces(stage); } } };
    const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
    const wish: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "wish");
    const open: IAutoMovieResolvedPart.IUnknown[] = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const target = { second: 1, statements: [wish], open, roots: [] };
    const first: IPosedTarget = acceptStaged(poseTarget(timed, base, target, [], [], [])) ?? assert.fail("The wish opens the joint.");
    // The same pass has led the joint to another value half a second before.
    const values: Float64Array = Float64Array.from(first.near.bodies[0]!.values, (value, index) => (index === 0 ? before ?? value : value));
    const earlier: ISolvedKnot = { ...first.knot, second: 0.5, pose: { bodies: [{ ...first.near.bodies[0]!, values }, ...first.near.bodies.slice(1)] } };
    const answer: IPosedTarget | null = acceptStaged(poseTarget(counted, base, target, [], before === null ? [] : [earlier], []));
    assert.ok(answer);
    return { near: answer.near.bodies[0]!.values[0]!, answer: answer.knot.pose.bodies[0]!.values[0]!, measured };
  };
  const [stays, goes, led, left, rests] = [read(serves, null), read(misses, null), read(0, serves), read(serves, misses), read(0, null)];
  const detail: string = JSON.stringify({ stays, goes, led, left, rests });
  assert.deepEqual([stays, goes, led, left, rests].map((one) => one.near), [serves, 0, serves, 0, 0], detail);
  // A start that serves the wish is its answer too, whoever has led the joint there.
  for (const { answer } of [stays, led]) near(answer, serves, TRIAL_SETTING.tolerance.angle, detail);
  // A joint that stands beside its rest by less than any tolerance gets the answer of one at its rest.
  const beside = read(1e-9, null);
  near(beside.answer, rests.answer, TRIAL_SETTING.tolerance.angle, JSON.stringify({ beside, rests }));
  // A wish is measured once more at most, and never for a joint that is at its rest.
  assert.deepEqual([stays, goes, led, left].map(({ measured }) => measured - rests.measured), [1, 1, 1, 1], detail);
});

test.each([
  { name: "as at its beginning", other: null, start: 0 },
  // Another wish asks another question. The way back to the rest would then show in the movement.
  { name: "where the joint stands when another wish joins", other: atMoment("late"), start: 30 },
])("the end of a hold begins $name", ({ other, start }): void => {
  // The bar of 1 m turns about X, so at 30 degrees its tip is 0.5 m below the hinge.
  const { aim } = goalOnPlace("", atMoment("middle"), onBody("bar", "tip"), { x: 0, y: -0.5, z: 0.8660254037844386 });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "ends", end: atMoment("end"),
    bodies: [placeBody("bar", createReachRig("bar", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("late", 2), momentAt("end", 3),
      { type: "goal", id: "held", when: spanOf(atMoment("middle"), atMoment("late")), by: [{ body: "bar", of: "h0" }], aim },
      ...(other === null ? [] : [{ type: "goal", id: "joined", when: spanOf(other, atMoment("end")), by: [{ body: "bar", of: "h0" }], aim } as const]),
    ],
  });
  const base = acceptStaged(playMovement(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }));
  const wish: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "held");
  const ask = (second: number, posed: readonly IPosedTarget[]): IPosedTarget => acceptStaged(poseTarget(
    timed, base, { second, statements: [wish], open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], roots: [] },
    posed, posed.map(({ knot }) => knot), [],
  )) ?? assert.fail("The wish opens the joint.");
  const first: IPosedTarget = ask(1, []);
  const last: IPosedTarget = ask(2, [first]);
  const [begun, stood, ended] = [first.near, first.knot.pose, last.knot.pose].map(({ bodies }) => bodies[0]!.values[0]!) as [number, number, number];
  near(begun, 0, 0, "the first one begins at its rest");
  near(stood, 30, TRIAL_SETTING.tolerance.angle, "the first one meets the wish");
  near(last.near.bodies[0]!.values[0]!, start, TRIAL_SETTING.tolerance.angle, "the last one begins");
  near(ended, stood, TRIAL_SETTING.tolerance.angle, "the bar stays");
});

test("a held chain keeps its stated opening and a posture at the opposite end", (): void => {
  for (const axis of ["x", "y"] as const) {
    const hold: IAutoMovieDirections = {
      x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN,
      [axis]: { type: "held", value: 0 },
    };
    function aim(name: string, value: number): IAutoMovieStagingStatement {
      return goalOnValue({
        id: name + "Aim", at: atMoment(name), body: "arm", of: "h0", axis: "turn", value, spread: 0,
      });
    }
    const inspect = (
      second: number,
      extra: readonly IAutoMovieStagingStatement[] = [],
      until: string = "late",
      rest: number = 0,
      opening: number = 30,
    ): number => {
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "transfer", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", [axis, axis], 1, rest),
          { values: [{ of: "h0", axis: "turn", value: opening }] }, true)],
        statements: [
          momentAt("begin", 0), momentAt("middle", 0.5), momentAt("late", 1), momentAt("end", 2),
          {
            type: "relation", id: "stay", during: spanOf(atMoment("begin"), atMoment(until)),
            a: TRIAL_WORLD, b: onBody("arm", "tip"), meet: "frames", hold,
          },
          ...extra,
        ],
      });
      const first = acceptStaged(playMovement(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }));
      const relation: number = timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "stay");
      const open: IAutoMovieResolvedPart.IUnknown[] = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
      let calls: number = 0;
      const target = acceptStaged(poseTarget(
        {
          ...timed,
          passes: {
            ...timed.passes,
            solvePose: (unit, request) => {
              ++calls;
              return timed.passes.solvePose(unit, request);
            },
          },
        },
        first, { second, statements: [relation], open, roots: [] }, [], [], [],
      ));
      assert.ok(target);
      assert.ok(calls <= 1, "no separate solve to obtain the endpoint preference");
      if (second === 0 && extra.length === 0)
        near(target.knot.pose.bodies[0]!.values[0]!, opening, TRIAL_SETTING.tolerance.angle, "solved opening");
      return target.near.bodies[0]!.values[0]!;
    };
    near(inspect(0), 30, TRIAL_SETTING.tolerance.angle, "authored opening");
    near(inspect(0, [aim("late", -20)]), 30, TRIAL_SETTING.tolerance.angle, "opening before a later wish");
    near(inspect(0.5, [aim("late", -20)]), -20, TRIAL_SETTING.tolerance.angle, "hold's closing posture");
    near(inspect(0.5, [aim("begin", -45)]), -45, TRIAL_SETTING.tolerance.angle, "hold's opening posture");
    near(inspect(0.5, [aim("middle", 18), aim("late", -20)]), 18, TRIAL_SETTING.tolerance.angle, "current wish");
    const base: IAutoMovieStagingStatement = baseOf("pose", "arm", spanOf(atMoment("begin")), [
      { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 15 }] },
    ]);
    near(inspect(0.5, [base, aim("late", -20)]), 15, TRIAL_SETTING.tolerance.angle, "ongoing base");
    near(inspect(0.5, [aim("begin", 25), aim("late", -20)]), 0, TRIAL_SETTING.tolerance.angle, "conflicting ends");
    near(inspect(0.5, [aim("end", -30)]), 0, TRIAL_SETTING.tolerance.angle, "outside the hold");
    near(inspect(0, [], "end", 15, -20), -20, TRIAL_SETTING.tolerance.angle, "held until the end");
  }
});

test("a held tip asks again after a small turn of the root", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "tip", end: atMoment("end"),
    tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0))],
    statements: [
      momentAt("begin", 0), momentAt("first", 1), momentAt("second", 2), momentAt("end", 3),
      {
        ...goalOnPlace("reach", atMoment("first"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 }),
        when: spanOf(atMoment("first"), atMoment("second")), by: [{ body: "arm", of: "h0" }], roots: [],
      },
    ],
  });
  const base = acceptStaged(layBase(timed));
  const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "reach");
  const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  const ask = (second: number, turn: number, answered: readonly IPosedTarget[]) => {
    const { x, y, z, w } = turnBy("y", turn);
    const pieces = base.pieces.map((one) => ({
      ...one, attitude: standCurve("attitude", [x, y, z, w], one.interval),
    }));
    let calls = 0;
    const found = acceptStaged(poseTarget({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (unit, request) => {
          ++calls;
          return timed.passes.solvePose(unit, request);
        },
      },
    }, { ...base, pieces }, { second, statements: [statement], open, roots: [] }, [], [], [], answered));
    assert.ok(found);
    const part = found.knot.parts[0]!;
    assert.ok(part.answers.length > 0 && part.answers.every((one) => one.outcome.type === "met"));
    const arm = found.knot.pose.bodies[0]!;
    near(arm.root.rotation.y, y, 1e-12, "the given root");
    const angle = (turn + arm.values[0]!) * Math.PI / 180;
    near(AutoMovieGeometryMath.sin(angle), 0, 0.001, "tip x");
    near(AutoMovieGeometryMath.cos(angle), 1, 0.001, "tip z");
    return { found, calls };
  };
  // The root starts turned, because a tip that is already on its place needs no solve.
  const first = ask(1, 0.5, []);
  assert.equal(first.calls, 1);
  assert.equal(ask(1, 0.5, [first.found]).calls, 1);
  assert.equal(ask(2, 0.5, [first.found]).calls, 0);
  for (const turn of [0.25, 0.75]) {
    const next = ask(2, turn, [first.found]);
    assert.equal(next.calls, 1);
    assert.deepEqual(next.found.knot, ask(2, turn, []).found.knot);
  }
});

test("a shared approach keeps a small turn that puts the tip on its mark", () => {
  const coordinate = { body: "arm", of: "h0", axis: "turn" };
  for (const initial of [-0.25, 0, 0.25])
    for (const own of [false, true]) {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "small", end: atMoment("end"),
        tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
        bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("mark", 1), momentAt("end", 2),
          baseOf("pose", "arm", spanOf(atMoment("begin")), [
            { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: initial }] },
          ]),
          {
            ...goalOnPlace("reach", atMoment("mark"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 }),
            approach: { from: atMoment("begin"), ...(own ? { own: [{ coordinate, later: 0.25 }] } : {}) },
            by: [coordinate], roots: [],
          },
        ],
      });
      const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "reach");
      const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target = acceptStaged(poseTarget(
        timed, acceptStaged(layBase(timed)), { second: 1, statements: [statement], open, roots: [] }, [], [], [],
      ));
      assert.equal(target !== null, own || initial !== 0, JSON.stringify({ initial, own }));
      if (target === null) continue;
      assert.deepEqual(target.laid, open);
      near(target.near.bodies[0]!.values[0]!, initial, 1e-12, "angle on the base");
      const angle = target.knot.pose.bodies[0]!.values[0]! * Math.PI / 180;
      near(AutoMovieGeometryMath.sin(angle), 0, 0.001, "tip x");
      near(AutoMovieGeometryMath.cos(angle), 1, 0.001, "tip z");
    }
});

test.each([30, 60])("a third reach at %i degrees can take only an equal earlier answer", (last) => {
  const aims = [30, -30, last];
  const moments = ["begin", "first", "second", "third", "end"];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "repeats", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y"], 0.3, 0), {}, true)],
    statements: [
      ...moments.map((id, time) => momentAt(id, time)),
      ...aims.map((angle, i): IAutoMovieStagingGoal => ({
        type: "goal", id: "reach" + i, when: { type: "moment", at: atMoment(moments[i + 1]!) },
        approach: { from: atMoment(moments[i]!) }, by: [{ body: "arm", of: "h0" }], roots: [],
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"),
          hold: {
            x: { type: "held", value: 0.3 * AutoMovieGeometryMath.sin(angle * Math.PI / 180) },
            z: { type: "held", value: 0.3 * AutoMovieGeometryMath.cos(angle * Math.PI / 180) },
            turnY: { type: "held", value: angle },
          },
        },
      })),
    ],
  });
  const movement = acceptStaged(layBase(timed));
  const units: string[] = [];
  const measured: ITimed = { ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      units.push(unit);
      return timed.passes.solvePose(unit, request);
    },
  } };
  const ask = (source: ITimed, i: number, prior: readonly IPosedTarget[]) => {
    const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "reach" + i);
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const result = acceptStaged(poseTarget(
      source, movement, { second: i + 1, statements: [statement], open, roots: [] },
      prior, prior.map(({ knot }) => knot), [],
    ));
    assert.ok(result);
    const answers = result.knot.parts.flatMap((part) => part.answers);
    // The other three directions are held at zero by the frame declaration.
    assert.deepEqual(answers.map(({ part }) => part).sort(), ["turnX", "turnY", "turnZ", "x", "y", "z"]);
    for (const answer of answers) {
      assert.equal(answer.statement, statement);
      assert.equal(answer.outcome.type, "met");
    }
    near(result.knot.pose.bodies[0]!.values[0]!, aims[i]!, TRIAL_SETTING.tolerance.angle, "the requested turn");
    return result;
  };
  const prior: IPosedTarget[] = [];
  for (const i of aims.keys()) {
    const found = ask(measured, i, prior);
    assert.equal(units.length, i === 2 && last === 30 ? 2 : i + 1, JSON.stringify(units));
    if (i === 2) {
      const cold = ask(timed, i, []);
      assert.deepEqual(found.knot.pose, cold.knot.pose);
      assert.deepEqual(found.knot.parts.map(({ answers }) => answers), cold.knot.parts.map(({ answers }) => answers));
    }
    prior.push(found);
  }
});

test.each(["clear", "same side", "blocked", "failed", "warning", "missed"] as const)(
  "the initial clearance uses the approach only on a successful retry (%s)", (mode) => {
    // At rest the pad is 1 cm to the left of the cube's centre. The near exit is left.
    // The right exit needs a turn of asin(0.21) degrees. Five degrees is still inside.
    const destination = mode === "same side" ? -30 : mode === "blocked" ? 5 : 30;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "entry", end: atMoment("end"),
      bodies: [
        placeBody("mover", PADDED, {}, true),
        placeBody("stop", createBlockRig({ id: "stop", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }),
          { place: { ...TRIAL_ORIGIN, position: { x: 0.01, y: 0, z: 1 } } }, true),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        { type: "goal", id: "clear", when: { type: "moment", at: atMoment("begin") },
          by: [{ body: "mover", of: "h0" }], aim: apart({ least: 0 }) },
        {
          ...goalOnValue({ id: "turn", at: atMoment("end"), body: "mover", of: "h0", axis: "turn", value: destination, spread: 0 }),
          approach: { from: atMoment("begin") },
        },
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    const needed = [timed.staging.statements.findIndex(({ statement }) => statement.id === "clear")];
    const tried: string[] = [];
    const turns: number[] = [];
    const warnings: string[] = [];
    const measured: ITimed = { ...timed, passes: {
      ...timed.passes,
      tell: (finding) => warnings.push(finding.reason),
      solvePose: (unit, request) => {
        tried.push(unit);
        const solved = timed.passes.solvePose(unit, request);
        assert.ok(solved.success);
        turns.push(solved.value.pose.bodies[0]!.values[0]!);
        if (!unit.endsWith("/entry")) return solved;
        const finding = stagingFinding({
          kind: "missing", severity: mode === "failed" ? "error" : "warning", segments: ["bodies", 0],
          value: null, expected: "A pad", reason: "The retry has no pad.", fix: "State the pad.",
        });
        if (mode === "failed") return { success: false, value: solved.value, errors: [finding] };
        if (mode === "warning") return { ...solved, warnings: [finding] };
        if (mode === "missed") {
          // Read the overlapping initial pose with no rounds to move away.
          const missed = timed.passes.solvePose(unit, {
            ...request, near: { bodies: request.near.bodies.map((body) =>
              body.body === 0 ? { ...body, values: Float64Array.of(0) } : body) }, rounds: 0,
          });
          assert.ok(missed.success && missed.value.answers.some(({ outcome }) => outcome.type !== "met"));
          return missed;
        }
        return solved;
      },
    } };
    const knot = acceptStaged(solveSecond(measured, {
      unit: "start", second: 0, pieces, needed, solved: [], stated: () => false,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    }));
    const again = mode !== "same side" && mode !== "blocked";
    assert.deepEqual(tried, again ? ["start/mover", "start/mover/entry"] : ["start/mover"]);
    assert.ok(turns[0]! < 0);
    if (again) assert.ok(turns[1]! > 0);
    assert.equal(knot.pose.bodies[0]!.values[0], turns[mode === "clear" ? 1 : 0]);
    assert.deepEqual(knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)), ["met"]);
    assert.deepEqual(warnings, []);
  },
);
