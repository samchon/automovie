import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieModelReader, IAutoMovieRigCoupling } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import type { ILinePose } from "../model-lines/ILinePose";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationThing } from "./IRelationThing";
import { prepareRelationKinematics } from "./prepareRelationKinematics";

/** Two hinges on one base, and the states of which the poses were made. */
function prepare() {
  const joint = (id: string) => ({
    id, parent: null, rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    axes: [{ unit: "deg", direction: { x: 1, y: 0, z: 0 }, range: [-30, 30] }],
  });
  const posed: IAutoMovieModelReader.IState[] = [];
  const { poseOf } = prepareRelationKinematics(
    { joints: [joint("left"), joint("right")] } as unknown as IModelRecord,
    (given) => ({ left: [0], right: [0], ...given }),
    (state) => {
      posed.push(state);
      return { state } as unknown as ILinePose;
    },
  );
  return { poseOf, posed };
}

/** At rest, stated in two ways, with one hinge turned and with both. */
const STATES: readonly IAutoMovieModelReader.IState[] = [
  {}, { left: [0], right: [0] }, { left: [30] }, { left: [-30] }, { right: [30] }, { left: [30], right: [30] },
];

test("a rest and a turn of one hinge are posed once, however often and in whatever words they are asked", (): void => {
  const { poseOf, posed } = prepare();
  for (let time: number = 0; time < 4; ++time) for (const state of STATES.slice(0, 5)) poseOf(state);
  assert.deepEqual(posed, [
    { left: [0], right: [0] }, { left: [30], right: [0] }, { left: [-30], right: [0] }, { left: [0], right: [30] },
  ]);
});

test("the order of the states changes no pose", (): void => {
  const { kept, fresh } = readEveryOrder(() => prepare().poseOf, STATES);
  assert.deepEqual(kept, fresh);
});

/** One leader of a law, by a ratio and by the travel of another joint where one is named. */
const ratio = (id: string, value: number, times?: string): IJointLaw.ITerm =>
  ({ type: "ratio", id, ratio: value, ...(times === undefined ? {} : { times }) });

const follow = (id: string, ...terms: readonly IJointLaw.ITerm[]): IJointLaw => ({ id, reversible: false, terms });

/**
 * Hinges about z through the origin, and the laws among them.
 *
 * @returns Beside the kinematics, the ids of the laws in the order in which their terms were read.
 */
function gear(
  ids: readonly string[], laws: readonly IJointLaw[], rest: IAutoMovieModelReader.IState = {},
  couplings: readonly IAutoMovieRigCoupling[] = [],
) {
  const read: string[] = [];
  const counted: readonly IJointLaw[] = laws.map((law) => ({
    id: law.id,
    reversible: law.reversible,
    get terms() {
      read.push(law.id);
      return law.terms;
    },
  }));
  const kinematics = prepareRelationKinematics(
    {
      joints: ids.map((id) => ({
        id, parent: null, rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        axes: [{ unit: "deg", direction: { x: 0, y: 0, z: 1 }, range: id === "drive" ? [-30, 30] : [-180, 180] }],
      })),
      laws: counted,
      statedRig: { couplings },
    } as unknown as IModelRecord,
    (given) => ({ ...rest, ...given }),
    () => assert.fail("A bound poses nothing"),
  );
  return { ...kinematics, read };
}

/** A ball of 0.1 m that a joint carries 1 m above the origin. Turned by an angle, its lowest point is at cos - 0.1. */
const ball = (joint: string): IRelationThing => ({
  name: joint,
  bodies: [{
    carrier: { type: "part", index: 0, rest: { id: joint } },
    joints: [joint], points: [{ x: 0, y: 1, z: 0 }], radius: 0.1, core: () => assert.fail("A bound separates no cores"),
  } as unknown as IRelationBody],
});

const lowest = (degrees: number): number => cosBinary64((degrees * Math.PI) / 180) - 0.1;

/** A bound lies below the height by its rounding allowance alone. */
const bounds = (bound: number, height: number): void =>
  assert.ok(bound <= height && bound > height - 1e-9, `${bound} for ${height}`);

/** The tip turns three times as far as the drive. */
const CHAIN: readonly IJointLaw[] = [follow("tip", ratio("mid", 1.5)), follow("mid", ratio("drive", 2))];

test("a probe reads only the laws between its drivers and its solids", (): void => {
  for (const count of [8, 16]) {
    // The drive moves as many joints that carry nothing, and as many pairs of others stand idle.
    const each = (name: string): readonly string[] => Array.from({ length: count }, (_, index) => `${name}${index}`);
    const { read, collectDrivers, canPrune, aboveLowerBound, apartLowerBound } = gear(
      ["drive", "mid", "tip", ...each("aside"), ...each("idle"), ...each("lead")],
      [
        ...each("aside").map((id) => follow(id, ratio("drive", 1))),
        ...each("idle").map((id, index) => follow(id, ratio(`lead${index}`, 1))),
        ...CHAIN,
      ],
    );
    assert.ok(read.length <= 2 * count + 2);
    const taken = (): readonly string[] => read.splice(0).sort();
    taken();

    const tip: IRelationThing = ball("tip");
    const drivers = collectDrivers(tip, null);
    assert.deepEqual(drivers.map(({ id }) => id), ["drive"]);
    assert.deepEqual(taken(), ["mid", "tip"]);

    // Whether a state is allowed depends on every joint that the drive moves.
    assert.equal(canPrune(drivers), true);
    assert.deepEqual(taken(), [...each("aside"), "mid", "tip"].sort());

    bounds(aboveLowerBound(tip, drivers, new Map(), true), lowest(90));
    assert.ok(taken().every((id) => id === "mid" || id === "tip"));
    for (const at of [-30, -10, 0, 20, 30]) {
      bounds(aboveLowerBound(tip, drivers, new Map([["drive", [at]]]), false), lowest(3 * at));
      assert.deepEqual(taken(), ["mid", "tip"]);
    }

    // Another pair selects its own laws, and the first pair gets its own back.
    const aside: IRelationThing = ball("aside0");
    bounds(aboveLowerBound(aside, drivers, new Map([["drive", [20]]]), false), lowest(20));
    assert.ok(taken().every((id) => id === "aside0"));
    bounds(aboveLowerBound(tip, drivers, new Map([["drive", [20]]]), false), lowest(60));
    // At 20 degrees of the drive the balls stand 60 and 20 degrees round, 2 sin(20) between their centres.
    taken();
    const gap: number = apartLowerBound(tip, aside, drivers, new Map([["drive", [20]]]), false);
    assert.ok(gap > 0 && gap <= 2 * sinBinary64(Math.PI / 9) - 0.2);
    assert.ok(taken().every((id) => id === "mid" || id === "tip" || id === "aside0"));
  }
});

test("an added and a removed law change what moves a solid and how far", (): void => {
  const tip: IRelationThing = ball("tip");
  const ids: readonly string[] = ["drive", "mid", "tip", "aside"];
  const aside: IJointLaw = follow("aside", ratio("drive", -1));
  const at: ReadonlyMap<string, readonly number[]> = new Map([["drive", [20]]]);
  const plain = gear(ids, [...CHAIN, aside]);
  bounds(plain.aboveLowerBound(tip, plain.collectDrivers(tip, null), at, false), lowest(60));

  // The tip also follows the joint beside it, which turns back by as much as the drive.
  const fed = gear(ids, [follow("tip", ratio("mid", 1.5), ratio("aside", 1)), CHAIN[1]!, aside]);
  bounds(fed.aboveLowerBound(tip, fed.collectDrivers(tip, null), at, false), lowest(40));

  // Without its law the tip is a driver itself, free to hang upside down.
  const free = gear(ids, [CHAIN[1]!, aside]);
  const drivers = free.collectDrivers(tip, null);
  assert.deepEqual(drivers.map(({ id }) => id), ["tip"]);
  bounds(free.aboveLowerBound(tip, drivers, new Map(), true), lowest(180));
});

test("a law adds the rest of a leader that no driver moves, in whatever order laws and drivers stand", (): void => {
  const tip: IRelationThing = ball("tip");
  const laws: readonly IJointLaw[] = [follow("tip", ratio("mid", 1), ratio("base", 1)), follow("mid", ratio("drive", 2), ratio("turn", 1))];
  for (const order of [laws, [...laws].reverse()]) {
    const { collectDrivers, aboveLowerBound } = gear(["drive", "turn", "base", "mid", "tip"], order, { base: [10] });
    const drivers = collectDrivers(tip, null);
    assert.deepEqual(drivers.map(({ id }) => id), ["drive", "turn", "base"]);
    const moving = drivers.filter(({ id }) => id !== "base");
    const at: ReadonlyMap<string, readonly number[]> = new Map([["drive", [20]], ["turn", [15]]]);
    for (const some of [moving, [...moving].reverse()]) bounds(aboveLowerBound(tip, some, at, false), lowest(65));
  }
});

test("drivers come in the order in which the laws first name them, however they are asked", (): void => {
  const laws: readonly IJointLaw[] = [
    follow("tip", ratio("left", 1), ratio("right", 1, "gain")),
    follow("left", ratio("low", 1), ratio("right", 1)),
    follow("right", ratio("drive", 1)),
  ];
  const ids: readonly string[] = ["drive", "low", "gain", "left", "right", "tip", "loose"];
  const asked = (kinematics: ReturnType<typeof gear>, joint: string): readonly string[] =>
    kinematics.collectDrivers(ball(joint), null).map(({ id }) => id);
  const fresh = gear(ids, laws);
  assert.deepEqual(asked(fresh, "tip"), ["low", "drive", "gain"]);
  const warm = gear(ids, laws);
  assert.deepEqual(asked(warm, "right"), ["drive"]);
  assert.deepEqual(asked(warm, "left"), ["low", "drive"]);
  assert.deepEqual(asked(warm, "tip"), ["low", "drive", "gain"]);

  // The travel that multiplies a term moves the tip too, by a product that no interval sum bounds.
  const all = fresh.collectDrivers(ball("tip"), null);
  assert.equal(fresh.canPrune(all.filter(({ id }) => id === "gain")), false);
  assert.equal(fresh.canPrune(fresh.collectDrivers(ball("loose"), null)), true);
});

test("a bound covers the whole room of a pushed joint, on its own side and up to its stop", (): void => {
  /** The cam keeps `way` times (cam - drive) between 0 and `most`, and the tip turns with the cam. */
  const pushed = (way: 1 | -1, most: number) => gear(["drive", "cam", "tip"], [follow("tip", ratio("cam", 1))], {}, [{
    type: "sum", id: "push", range: { least: 0, most },
    terms: [{ coordinate: { of: "cam" }, factor: way }, { coordinate: { of: "drive" }, factor: -way }],
  }]);
  const tip: IRelationThing = ball("tip");
  for (const way of [1, -1] as const)
    for (const [most, end] of [[60, 80], [1000, 180], [Infinity, 180]] as const) {
      const { collectDrivers, canPrune, aboveLowerBound, stateOf } = pushed(way, most);
      const drivers = collectDrivers(tip, null);
      assert.deepEqual(drivers.map(({ id }) => id), ["drive", "cam"]);
      assert.equal(canPrune(drivers), true);
      const drive: readonly [string, readonly number[]] = ["drive", [way * 20]];
      bounds(aboveLowerBound(tip, drivers, new Map([drive, ["cam", [0]]]), false), lowest(20));
      bounds(aboveLowerBound(tip, drivers, new Map([drive]), false), lowest(end));
      bounds(aboveLowerBound(tip, drivers, new Map([drive, ["cam", [1]]]), false), lowest(end));

      // The share of the way is a place from the touch at 20 degrees to the end, stated with the drive.
      const states = [0, 0.5, 1].map((share) => stateOf({ drive: [way * 20], cam: [share] }));
      assert.deepEqual(states, [{ drive: [way * 20] }, ...[(20 + end) / 2, end].map((at) => ({ drive: [way * 20], cam: [way * at] }))]);
    }
  // A drive that is left out stands at rest, which a pose of the cam has to name.
  assert.deepEqual(pushed(1, 60).stateOf({ cam: [1] }), { drive: [0], cam: [60] });
});

test("the drivers of a long chain are found in one read of each law", (): void => {
  for (const count of [8, 16]) {
    // Each joint of the chain follows the one before it and a driver of its own.
    const links: readonly number[] = Array.from({ length: count }, (_, index) => index + 1);
    const { read, collectDrivers } = gear(
      ["x0", ...links.flatMap((k) => [`x${k}`, `f${k}`])],
      links.map((k) => follow(`f${k}`, ratio(k === 1 ? "x0" : `f${k - 1}`, 1), ratio(`x${k}`, 1))),
    );
    read.length = 0;
    const tip: IRelationThing = ball(`f${count}`);
    assert.deepEqual(collectDrivers(tip, null).map(({ id }) => id), ["x0", ...links.map((k) => `x${k}`)]);
    assert.ok(read.length <= count);
    read.length = 0;
    collectDrivers(tip, null);
    assert.deepEqual(read, []);
  }
});
