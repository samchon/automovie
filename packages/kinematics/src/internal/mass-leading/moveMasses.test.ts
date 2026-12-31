import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieRigLink,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { IPlayed } from "../leg-solving/IPlayed";
import { playSteps } from "../leg-solving/playSteps";
import { isUnborne } from "../span-correcting/isUnborne";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { supportRig } from "../test/support/supportRig";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { turnBy } from "../test/trial/turnBy";

/** Bodies that stand on unlike supports, each with the way that its root is stated to go and come back. */
const STANDING: readonly IStanding[] = [
  {
    name: "two feet",
    rig: supportRig(),
    height: 0.95,
    // Two bars of 0.375 and 0.5 m span 0.825 m from the hip to the ankle.
    bent: ["left", "right"].flatMap((side) => [
      { of: `${side}Thigh`, axis: "x", value: -22.6 }, { of: `${side}Shank`, axis: "x", value: 39.35 }, { of: `${side}Foot`, axis: "x", value: -16.75 },
    ]),
    aside: { x: 0.05, y: 0, z: 0 },
    soles: [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]],
    yaw: 0,
  },
  {
    name: "four legs",
    rig: FOUR_LEGGED_RIG,
    height: 1.55,
    // Two bars of 0.5 and 0.6 m span 1.05 m from the carrier to the hoof. The knees of both pairs bend apart.
    bent: [["fore-left", 1], ["fore-right", 1], ["hind-left", -1], ["hind-right", -1]].flatMap(([leg, way]) => [
      { of: `${leg}-upper`, axis: "swing", value: -19.05 * Number(way) }, { of: `${leg}-lower`, axis: "bend", value: 34.83 * Number(way) },
    ]),
    aside: { x: 0, y: 0, z: 0.05 },
    soles: [["fore-left-hoof", 0.2, 1.3], ["fore-right-hoof", -0.2, 1.3], ["hind-left-hoof", 0.2, -0.3], ["hind-right-hoof", -0.2, -0.3]],
    yaw: 180,
  },
  {
    name: "two feet that begin with straight legs",
    rig: supportRig(),
    height: 0.95,
    above: 0.05,
    bent: [],
    aside: { x: 0.05, y: 0, z: 0 },
    soles: [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]],
    yaw: 0,
  },
  {
    name: "four legs that begin straight",
    rig: FOUR_LEGGED_RIG,
    height: 1.55,
    above: 0.05,
    bent: [],
    aside: { x: 0, y: 0, z: 0.05 },
    soles: [["fore-left-hoof", 0.2, 1.3], ["fore-right-hoof", -0.2, 1.3], ["hind-left-hoof", 0.2, -0.3], ["hind-right-hoof", -0.2, -0.3]],
    yaw: 180,
  },
  {
    name: "a carriage on its rail",
    rig: createCarriage(),
    height: 0.5,
    bent: [],
    aside: { x: 0.05, y: 0, z: 0 },
    soles: [["base", 0, 0]],
    yaw: 0,
  },
];

describe.each(STANDING)("A standing body whose root is stated all along: $name", (standing): void => {
  let result: ReturnType<typeof playCounted>;
  let weightless: ReturnType<typeof playCounted>;
  beforeAll((): void => {
    result = playCounted(standing);
    // Without a mass nothing leads the root, so it goes as its goals state it. A solid would give one.
    const { rig } = standing;
    weightless = playCounted({ ...standing, rig: { ...rig, links: rig.links.map((link) => ({ ...link, mass: null, solids: [] })) } });
  });

  test("asks for no way of the mass", (): void => {
    const { played, calls } = result;
    assert.equal(weightless.calls.moveMass.length, 0, "a body without mass");
    const count = ({ solvePose, missed, moveMass, checkBase }: ICalls) => ({
      solvePose: solvePose.length,
      distinct: new Set(solvePose).size,
      targets: solvePose.filter((unit) => unit.includes("/target/")).length,
      missed: missed.length,
      moveMass: moveMass.length,
      checkBase: checkBase.length,
    });
    assert.equal(calls.moveMass.length, 0, JSON.stringify({
      weighed: count(calls),
      weightless: count(weightless.calls),
      masses: played.movement.masses.map(({ interval }) => interval),
      roots: [1, 2, 3].map((second) => evaluateStagedCurve(
        played.movement.pieces.find(({ body, interval }) => body === 1 && interval.start <= second && second <= interval.end)?.place, second,
      )),
      violations: played.checked.violations.map(({ of, interval, remains }) => [of, interval, String(remains.value)]),
    }));
    assert.deepEqual(count(calls), count(weightless.calls), "a mass that moves nothing asks for no more passes");
  });
});

// Both would reach what is asked. The soles end 0.175 m aside, and 4 of 10 kg at 0.15 m press 0.06 m aside on
// a foot of 0.05 m.
test.each<IStanding>([
  { ...STANDING[0]!, aside: { x: 0.22, y: -0.05, z: 0 } },
  { ...STANDING[4]!, rig: createCarriage(0.05), aside: { x: 0.15, y: 0, z: 0 } },
])("a stated way that the contacts do not bear gives way to the balance: $name", (standing): void => {
  const { played: { movement, checked }, calls } = playCounted(standing);
  const missed = checked.violations.filter(({ of }) => of.type === "statement" && of.statement.path.includes("goes"));
  const told: string = JSON.stringify({
    moves: calls.moveMass.length,
    violations: checked.violations.map(({ of, interval, remains }) => [of, interval, String(remains.value)]),
  });
  assert.deepEqual(movement.masses.map(({ interval, leads }) => [interval, leads]), [[{ start: 0, end: 3 }, true]], told);
  assert.equal(missed.length, 1, told);
});

test("the contacts bear the way that the mass finds instead of a stated one", (): void => {
  const { played: { checked } } = playCounted({ ...STANDING[4]!, rig: createCarriage(0.05), aside: { x: 0.15, y: 0, z: 0 } });
  assert.deepEqual(checked.violations.filter(isUnborne), []);
});

/** Play a body that goes aside and back within three seconds, and note each call of a pass by its name. */
function playCounted({ rig, height, above = 0, bent, aside, soles, yaw }: IStanding): { readonly played: IPlayed; readonly calls: ICalls } {
  const { id } = rig;
  const placed = (share: number): IAutoMovieVector3 => ({ x: share * aside.x, y: height + share * aside.y, z: share * aside.z });
  const statements: readonly IAutoMovieStagingStatement[] = [
    momentAt("begin", 0), momentAt("ready", 1), momentAt("aside", 2), momentAt("end", 3),
    ...soles.map(([site, x, z]) =>
      meetAt(`bears-${site}`, spanOf(atMoment("begin")), offsetFrom(onBody("ground", "floor"), { x, y: 0, z }, turnBy("y", yaw)), onBody(id, site))),
    goalOnPlace("stays", atMoment("ready"), onBody(id), placed(0)),
    goalOnPlace("goes", atMoment("aside"), onBody(id), placed(1)),
    goalOnPlace("returns", atMoment("end"), onBody(id), placed(0)),
  ];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "stated-root", end: atMoment("end"),
    bodies: [placeGround(), placeBody(id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height + above, z: 0 } }, values: bent })],
    statements,
  });
  const calls: ICalls = { solvePose: [], missed: [], moveMass: [], checkBase: [], measureClearances: [] };
  const passes: IPasses = {
    ...timed.passes,
    solvePose: (...args) => {
      const solved = timed.passes.solvePose(...args);
      calls.solvePose.push(args[0]);
      const missed = solved.value?.answers.filter(({ outcome }) => outcome.type !== "met") ?? [];
      if (missed.length) calls.missed.push([args[0], solved.value?.stopped, solved.value?.rounds, missed]);
      return solved;
    },
    moveMass: (...args) => { calls.moveMass.push(args[0]); return timed.passes.moveMass(...args); },
    checkBase: (...args) => { calls.checkBase.push(args[0]); return timed.passes.checkBase(...args); },
    measureClearances: (...args) => { calls.measureClearances.push(args[0]); return timed.passes.measureClearances(...args); },
  };
  const played = playSteps({ ...timed, passes }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  return { played, calls };
}

/**
 * A machine: a carriage of 4 kg on a rail across a foot of 6 kg.
 *
 * @param half Half the width of the foot, metres.
 */
function createCarriage(half: number = 0.2): IAutoMovieRig {
  const link = (id: string, mass: number): IAutoMovieRigLink => ({
    id,
    mass: { mass, centre: TRIAL_ORIGIN.position, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
    solids: [],
  });
  return {
    type: "rig", id: "slider",
    materials: [{ id: "steel", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [link("carriage", 4), link("foot", 6)],
    joints: [{
      id: "rail", parent: "carriage", child: "foot", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.5, z: 0 } },
      motion: { type: "axes", axes: [{ id: "travel", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.2, most: 0.2 }, rest: 0 }] },
    }],
    sites: [{
      id: "base", material: "steel", on: { type: "link", id: "foot", frame: { ...TRIAL_ORIGIN, rotation: turnBy("z", 180) } },
      surface: { type: "patch", outline: [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }] },
    }],
  };
}

/** The names under which each pass was called, in order. */
interface ICalls {
  readonly solvePose: string[];

  /** Each solve that misses a wish, with why it stopped, its rounds and its answers. */
  readonly missed: unknown[];
  readonly moveMass: string[];
  readonly checkBase: string[];
  readonly measureClearances: string[];
}

interface IStanding {
  readonly name: string;
  readonly rig: IAutoMovieRig;

  /** Height at which the root is stated, metres. */
  readonly height: number;

  /** How much higher it begins, metres. Absent, nothing. */
  readonly above?: number;

  /** The legs bent to where it begins, so that they reach aside. */
  readonly bent: readonly IAutoMovieStagingValue[];

  /** Where the root goes from there. */
  readonly aside: IAutoMovieVector3;

  /** Each site that bears it, with its place on the ground along X and Z. */
  readonly soles: readonly (readonly [site: string, x: number, z: number])[];

  /** Degrees by which the frame on the ground is turned, so that both sites face each other. */
  readonly yaw: number;
}

test("moveMasses keeps a mass-led root continuous into a trailing simulated free phase so ending holds solve at the true height", (): void => {
  // Two-legged rig drops out of a brief flight [0, 0.2] onto landing holds [0.2, 0.7] (where landing
  // absorption lowers the hips below the initial 0.95 m height) followed by an unsupported trailing
  // simulated free phase [0.7, 1.0]. Without carrying the settled root across the unsimulated tail,
  // 0.7 left sits at the absorbed height while 0.7 right stays at 0.95 m, so solveSecond at 0.7 reads
  // 0.95 m and leaves both soles floating/sunk at 0.7 left.
  const rig = supportRig({ bounds: true });
  const height = 0.95;
  const bent: readonly IAutoMovieStagingValue[] = ["left", "right"].flatMap((side) => [
    { of: `${side}Thigh`, axis: "x", value: -22.6 },
    { of: `${side}Shank`, axis: "x", value: 39.35 },
    { of: `${side}Foot`, axis: "x", value: -16.75 },
  ]);
  const build = (simulatedTail: boolean) => {
    const endHold = simulatedTail ? atMoment("release") : atMoment("end");
    return timeStaging({
      ...TRIAL_SETTING,
      id: simulatedTail ? "mass-to-simulated-tail" : "mass-to-held-tail",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("a", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } }, values: bent }),
        placeBody("b", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0.8, y: height, z: 0 } }, values: bent }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("land", 0.2),
        momentAt("release", 0.7),
        momentAt("end", 1.0),
        goalOnPlace("starts", atMoment("begin"), onBody("a"), { x: 0, y: height, z: 0 }),
        ...([["leftSole", 0.125, 0], ["rightSole", -0.125, 0]] as const).map(([site, x, z]) =>
          meetAt(`bears-${site}`, spanOf(atMoment("land"), endHold), offsetFrom(onBody("ground", "floor"), { x, y: 0, z }), onBody("a", site)),
        ),
        ...([["leftSole", 0.925, 0], ["rightSole", 0.675, 0]] as const).map(([site, x, z]) =>
          meetAt(`b-${site}`, spanOf(atMoment("begin"), endHold), offsetFrom(onBody("ground", "floor"), { x, y: 0, z }), onBody("b", site)),
        ),
        ...(simulatedTail
          ? [{
              type: "meeting" as const,
              id: "apart",
              during: spanOf(atMoment("begin"), atMoment("end")),
              a: { bodies: ["a"] },
              b: { bodies: ["b"] },
              law: { type: "solid" as const, depth: 0 },
            }]
          : []),
      ],
    });
  };
  const timed = build(true);
  const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  assert.ok(played.movement.runs.length > 0, "expected trailing free phase to run through loose simulation");
  const soleMisses = played.checked.violations.filter(
    ({ statement }) => statement >= 0 && timed.staging.statements[statement]!.statement.id.startsWith("bears-"),
  );
  assert.deepEqual(soleMisses, [], JSON.stringify(soleMisses));
  const statedA = played.movement.stated.find(({ body }) => body === 1)!;
  const readAt = (side: "left" | "right"): Float64Array => {
    const value = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(statedA.place!, 0.7, side, value, new Float64Array(3));
    return value;
  };
  const left = readAt("left");
  const right = readAt("right");
  assert.ok(left[1]! < height - 0.01, `expected absorbed height below ${height}, got ${left[1]}`);
  assert.ok(Math.abs(left[1]! - right[1]!) < 1e-4, `stated root jumped across release into simulated tail: left=${left[1]}, right=${right[1]}`);

  // Control: when holds continue to end (no simulated tail), both soles remain met through 1.0 s.
  const heldTimed = build(false);
  const heldPlayed = playSteps(heldTimed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(heldPlayed.type === "played");
  assert.deepEqual(
    heldPlayed.checked.violations.filter(({ statement }) => statement >= 0 && heldTimed.staging.statements[statement]!.statement.id.startsWith("bears-")),
    [],
  );
});
