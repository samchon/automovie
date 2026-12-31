import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { prepareLevelFrame } from "../mass-movement/prepareLevelFrame";
import { reachedHeights } from "../mass-movement/reachedHeights";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { supportRig } from "../test/support/supportRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBarLink } from "../test/trial/createBarLink";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { layWays } from "../way-playing/layWays";
import { findMassGroups } from "./findMassGroups";
import { ledInStep } from "./ledInStep";
import { reachMass } from "./reachMass";

/** A mast on one hinged foot, on which a weight of 8 of its 10 kilograms slides up. */
const createMastRig = (): IAutoMovieRig => {
  const bar = (id: string, from: number, to: number, mass: number) =>
    createBarLink({
      id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass, centre: 0.5, gyration: 0.3,
    });
  return {
    type: "rig", id: "mast",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 0.6, 1), bar("foot", -0.1, 0, 1), bar("weight", 0.1, 0.3, 8)],
    joints: [
      {
        id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
      },
      {
        id: "lift", parent: "trunk", child: "weight", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "rise", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 0.5 }, rest: 0 }] },
      },
    ],
    sites: [{
      id: "sole", material: "surface",
      surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
      on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) } },
    }],
  };
};

/** The weight goes up by some metres while the mast stands. */
const lift = (rise: number): IAutoMovieStaging => {
  const during = spanOf(atMoment("begin"));
  const key = (moment: string, value: number) => ({ at: atMoment(moment), values: [{ of: "lift", axis: "rise", value, rate: 0 }] });
  return {
    ...TRIAL_SETTING, id: "lift", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("mast", createMastRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 2),
      meetAt("stands", during, onBody("ground", "floor"), onBody("mast", "sole")),
      baseOf("lifts", "mast", during, [key("begin", 0), key("end", rise)]),
    ],
  };
};

/** A body that stands on some of its sites, which state what they hold where nothing else does. */
const standing = (
  rig: IAutoMovieRig,
  height: number,
  yaw: number,
  soles: readonly (readonly [site: string, x: number, z: number])[],
  hold?: IAutoMovieDirections,
): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "standing", end: atMoment("end"),
  bodies: [placeGround(), placeBody(rig.id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } })],
  statements: [
    momentAt("begin", 0), momentAt("end", 2),
    ...soles.map(([site, x, z]) =>
      meetAt(site, spanOf(atMoment("begin")), offsetFrom(onBody("ground", "floor"), { x, y: 0, z }, turnBy("y", yaw)), onBody(rig.id, site), hold ? { hold } : {})),
  ],
});

type Reach = AutoMovieKinematicsMassMovement.IReach;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The widest heights that some chains allow a mass that stays over its contacts, or `null` for all. */
const widestOf = (reaches: readonly Reach[]): readonly [number, number] | null => {
  const [first] = reaches;
  if (first === undefined) return null;
  const { times } = first.middle;
  const found = Array.from({ length: 33 }, (_, index) => reachedHeights(
    reaches.map((one) => ({ ...one, fixed: false })), times[0]! + ((times[times.length - 1]! - times[0]!) * index) / 32,
    "left", TRIAL_ORIGIN.position, prepareLevelFrame({ x: 0, y: 1, z: 0 }),
  )!);
  return [Math.min(...found.map(([least]) => least)), Math.max(...found.map(([, most]) => most))];
};

/** The widest heights that the mast allows its mass in its first phase. */
const heightsOf = (
  staging: IAutoMovieStaging,
  observe?: (props: Parameters<IPasses["sweepTree"]>[0]) => void,
): readonly [number, number] | null => widestOf(reachesOf(staging, observe));

/** The chains that bound the mass of a body in its first phase. */
const reachesOf = (
  staging: IAutoMovieStaging,
  observe?: (props: Parameters<IPasses["sweepTree"]>[0]) => void,
): readonly Reach[] => {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const step: number = [...timed.steps.keys()].find((one) => ledInStep(timed, one).length > 0)!;
  const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
  const { groups } = valueOf(
    findMassGroups(timed, pieces, step, ledInStep(timed, step).map(({ body, interval }) => ({ body, interval, isLed: true }))),
  );
  const reading: ITimed = observe ? {
    ...timed,
    passes: {
      ...passes,
      sweepTree: (props: Parameters<IPasses["sweepTree"]>[0]): ReturnType<IPasses["sweepTree"]> => {
        observe(props);
        return passes.sweepTree(props);
      },
    },
  } : timed;
  return valueOf(reachMass(reading, pieces, groups[0]!, groups[0]!.phases[0]!, { x: 0, y: 1, z: 0 }));
};

describe("The chains between a root and its contacts", (): void => {
  test("they go from the first joint to the last one that the contact places", (): void => {
    // The soles hold their attitude. Between hip and ankle lie 0.375 and 0.5 m, and 30 of 70 kg are 0.5 m over the hips.
    const legs = reachesOf(standing(supportRig(), 1, 0, [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]]));
    assert.equal(legs.length, 2);
    const [left, right] = legs;
    assert.ok(left && right && "branch" in left && "branch" in right);
    assert.notEqual(left.branch, right.branch);
    assert.deepEqual(legs.map(({ bars }) => bars), [[0.375, 0.5], [0.375, 0.5]]);
    for (const { middle, span, folded, fixed } of legs) {
      near(span, 0.875, 1e-9, "Thigh and shank");
      // The hip is over the ankle, and the knee folds one bar onto the other.
      near(folded!, 0.125, 1e-9, "Shank without thigh");
      assert.ok(fixed);
      // With no length between them the ankle at 0.125 m is the hip, whose own side the foot stands on.
      const [x, , , , y, , , , z] = middle.coefficients;
      near(x!, 0, 1e-9, "across");
      near(y!, 0.125 + (0.5 * 30) / 70, 1e-9, "up");
      near(z!, 0, 1e-9, "ahead");
    }
  });

  test("only the planted hinge supplies the limits of its own branch", () => {
    const source = supportRig();
    const rig: IAutoMovieRig = {
      ...source,
      joints: source.joints!.map((joint) => joint.child !== "leftShank" || joint.motion.type !== "axes"
        ? joint
        : {
            ...joint,
            motion: {
              ...joint.motion,
              axes: joint.motion.axes.map((axis) => ({ ...axis, speed: 180, acceleration: 900 })),
            },
          }),
    };
    const legs = reachesOf(standing(rig, 1, 0, [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]]));
    assert.equal(legs[0]!.bendSpeed, 180);
    assert.equal(legs[0]!.bendAcceleration, 900);
    assert.equal(legs[1]!.bendSpeed, undefined);
    assert.equal(legs[1]!.bendAcceleration, undefined);
  });

  test("a bounded turn about the ankle keeps its hinge even when the opposite leg is coupled", () => {
    const planted = reachesOf(standing({
      ...supportRig(),
      couplings: [{
        type: "sum", id: "rightStop",
        terms: [{ coordinate: { of: "rightShank", axis: "x" }, factor: 1 }],
        range: { least: -90, most: 90 },
      }],
    }, 1, 0, [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]], {
      turnY: { type: "bounded", least: -10, most: 10 },
    }));
    assert.equal(planted.length, 2);
    assert.deepEqual(planted[0]!.bars, [0.375, 0.5]);
    assert.equal(planted[1]!.bars, undefined);
    near(planted[0]!.span, 0.875, 1e-10, "the ankle-to-sole offset cannot extend a straight knee");
    const high = reachedHeights(
      planted.slice(0, 1), 1, "left", { x: 0, y: 0, z: 0.25 }, prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    );
    assert.ok(high);
    near(high[1], 0.125 + 15 / 70 + Math.sqrt(0.875 ** 2 - 0.25 ** 2), 1e-10, "moving past the ankle");
  });

  test.each([false, true])("the offset pivot sweeps only the permitted arc (reverse %s)", (reverse) => {
    const base = standing(supportRig(), 1, 0, [["leftBall", 0.125, 0.125]], {
      turnY: { type: "bounded", least: 0, most: 60 },
    });
    const [leg] = reachesOf({
      ...base,
      statements: base.statements.map((one) => one.type === "relation" && reverse
        ? { ...one, a: one.b, b: one.a }
        : one),
    });
    assert.ok(leg);
    const radius = 0.125 * 0.5;
    near(leg.span, 0.875 + radius, 1e-10, "the arc lies in a ball of half the chord length");
    near(leg.folded!, 0.125 - radius, 1e-10, "the same uncertainty shortens the folded limit");
    assert.equal(leg.bars, undefined, "the ankle itself is not pinned");
    const [x, , , , y, , , , z] = leg.middle.coefficients;
    near(x!, (reverse ? 1 : -1) * 0.125 * Math.sqrt(3) / 4, 1e-10, "the turn is relative to the first frame");
    near(y!, 0.125 + 15 / 70, 1e-10, "the axial distance stays fixed");
    near(z!, 0.125 / 4, 1e-10, "chord midpoint along the foot");
  });

  test("two pinned links bound a free ankle only while the pins stretch the chain straight", (): void => {
    const source = supportRig();
    const rig: IAutoMovieRig = {
      ...source,
      joints: source.joints!.map((joint) => joint.child !== "leftToes" ? joint : {
        ...joint,
        frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.125, z: 0.125 } },
        motion: {
          type: "axes",
          axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -60, most: 60 }, rest: 0 }],
        },
      }),
      sites: source.sites!.map((site) => site.id !== "leftToe" ? site : {
        ...site,
        on: { type: "link", id: "leftToes", frame: { position: { x: 0, y: 0, z: 0.0625 }, rotation: turnBy("z", 180) } },
      }),
    };
    const open = { type: "open" } as const;
    const base = standing(rig, 1, 0, [["leftHeel", 0.125, -0.125], ["leftToe", 0.125, 0.1875]], {
      turnX: open, turnY: open, turnZ: open,
    });
    const read = (free: boolean): readonly Reach[] => reachesOf({
      ...base,
      statements: base.statements.map((one) => one.type !== "relation" ? one : {
        ...one,
        a: { type: "held", frame: one.b, at: atMoment("begin") },
        ...(free && one.id === "leftToe" ? { hold: { ...one.hold, z: open } } : {}),
      }),
    });
    // The joint lies 0.25 m ahead of the heel and 0.0625 m behind the other pin.
    // The ankle can turn about their line on a circle of radius 0.125 m.
    const before = read(false);
    const released = read(true);
    const restored = read(false);
    assert.deepEqual(restored, before);
    near(before[0]!.span, 1, 1e-12, "Two bars and the radius about the pins");
    near(before[0]!.middle.coefficients[8]!, 0, 1e-12, "The circle centre lies under the ankle");
    // An unconstrained chain includes the outward rounding of all its bars.
    const length = 0.875 + Math.hypot(0.125, 0.125);
    near(released[0]!.span, length + 1e-12 * length, 1e-12, "The heel can turn freely");
    const alone = reachesOf({ ...base, statements: base.statements.filter(
      (one) => one.type !== "relation" || one.id !== "leftToe",
    ) });
    assert.equal(released[0]!.span, alone[0]!.span);
  });

  test("a contact that may turn places only itself, on four legs as on two", (): void => {
    const hooves = reachesOf(standing(FOUR_LEGGED_RIG, 1.6, 180, [
      ["fore-left-hoof", 0.2, 1.3], ["fore-right-hoof", -0.2, 1.3], ["hind-left-hoof", 0.2, -0.3], ["hind-right-hoof", -0.2, -0.3],
    ]));
    const open = { type: "open" } as const;
    const points = reachesOf(standing(
      supportRig(), 1, 0, [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]], { turnX: open, turnY: open, turnZ: open },
    ));
    assert.equal(hooves.length, 4);
    assert.equal(points.length, 2);
    assert.deepEqual(points.map(({ bars }) => bars), [undefined, undefined]);
    for (const { span } of hooves.slice(2)) near(span, 1.1, 1e-9, "Both bars of a hind leg");
    for (const { span } of points) near(span, 1, 1e-9, "The whole leg");
  });
});

/** The root of a post is stationary. Its two hinges can follow a moving load. */
describe("Height bounds when the support has yet to follow the load", () => {
  for (const reverse of [false, true])
    test.each(["follower", "ready", "root", "open"] as const)(
      `reads a %s support in ${reverse ? "reversed" : "declared"} order`,
      (kind): void => {
        const dimensions = [[0.6, 0.5, 0.02], [-0.4, 0.9, 0.12]] as const;
        const cases = dimensions.map(([y, length, arm]) => {
          const anchor = kind === "root" || kind === "open";
          const rig: IAutoMovieRig = {
            type: "rig", id: "load", joints: [],
            materials: [{ id: "metal", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
            links: [{
              id: "centre", solids: [],
              mass: { mass: 1, centre: TRIAL_ORIGIN.position, moments: { x: 1, y: 1, z: 1 }, products: TRIAL_ORIGIN.position },
            }],
            sites: [{
              id: "edge", material: "metal", surface: { type: "point" },
              on: { type: "link", id: "centre", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: -arm } } },
            }],
          };
          const post = anchor ? offsetFrom(onBody("post"), { x: 0, y: 0, z: length }) : onBody("post", "tip");
          const edge = onBody("load", "edge");
          const free = { type: "open" } as const;
          const reach = y + (anchor ? 0 : length);
          return withTimed({
            ...TRIAL_SETTING, gravity: TRIAL_ORIGIN.position, id: "follow", end: atMoment("end"),
            bodies: [
              placeBody("post", createReachRig("post", ["x", "x"], length, 0), {
                place: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } },
                ...(kind === "ready" ? { values: [{ of: "h0", value: -90 }, { of: "h1", value: 90 }] } : {}),
              }, true),
              placeBody("load", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: reach, z: length + arm } } }),
            ],
            statements: [
              momentAt("begin", 0), momentAt("contact", 1), momentAt("end", 2),
              meetAt("hold", spanOf(atMoment("contact")), reverse ? edge : post, reverse ? post : edge, {
                lead: anchor !== reverse ? 1 : 0,
                hold: { turnX: free, turnY: free, turnZ: free, ...(kind === "open" ? { y: free } : {}) },
                begin: { over: 0, approach: { from: atMoment("begin") } },
              }),
            ],
          }, (timed) => {
            const { pieces } = valueOf(layBase(timed));
            const step = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
            assert.ok(step >= 0);
            const { groups } = valueOf(findMassGroups(timed, pieces, step, [
              { body: 1, interval: { start: 1, end: 2 }, isLed: true },
            ]));
            const phase = groups[0]!.phases[0]!;
            assert.equal(phase.contacts.length, 1);
            const bounds = widestOf(valueOf(reachMass(timed, pieces, groups[0]!, phase, { x: 0, y: 1, z: 0 })));
            return { y, arm, reach, bounds };
          });
        });
        const evidence = JSON.stringify({ kind, reverse, cases });
        for (const { y, arm, reach, bounds } of cases) {
          if (kind === "open") assert.equal(bounds, null, evidence);
          else if (kind === "root") {
            assert.ok(bounds, evidence);
            near(bounds[0], y - arm, TRIAL_SETTING.tolerance.distance, evidence);
            near(bounds[1], y + arm, TRIAL_SETTING.tolerance.distance, evidence);
          } else {
            // A quarter turn up and one back puts the tip one length up and one ahead.
            assert.ok(bounds && bounds[0] <= reach && reach <= bounds[1], evidence);
          }
        }
      },
    );
});

describe("The heights that the joints to the contacts allow a mass", (): void => {
  test("a footprint kept at the start holds a stated height but leaves an open one free", (): void => {
    const base: IAutoMovieStaging = lift(0.25);
    const kept = (y: IAutoMovieDirection): readonly [number, number] | null => heightsOf({
      ...base,
      statements: base.statements.map((one: IAutoMovieStagingStatement): IAutoMovieStagingStatement =>
        one.type === "relation" ? {
          ...one,
          a: { type: "held", frame: one.b, at: atMoment("begin") },
          hold: { y },
        } : one,
      ),
    });
    const raised: readonly [number, number] | null = kept({ type: "held", value: 0.08 });
    const freeFrame: readonly [number, number] | null = kept({ type: "open" });

    // The sole starts 8 cm above this parallel plane. Keeping that separation
    // at the start must reproduce the same height range as stating it.
    const overPlane = (y: IAutoMovieDirection): readonly [number, number] | null => heightsOf({
      ...base,
      statements: base.statements.map((one: IAutoMovieStagingStatement): IAutoMovieStagingStatement =>
        one.type === "relation" ? {
          ...one,
          a: offsetFrom(one.a, { x: 0, y: -0.08, z: 0 }),
          hold: { y },
        } : one,
      ),
    });
    const fixed: readonly [number, number] | null = overPlane({ type: "held", value: 0.08 });
    const entered: readonly [number, number] | null = overPlane({ type: "kept", at: atMoment("begin") });
    const free: readonly [number, number] | null = overPlane({ type: "open" });
    const report: string = JSON.stringify({ raised, freeFrame, fixed, entered, free });
    assert.ok(raised, report);
    near(raised[0], 0.085 + 0.08, 1e-3, report);
    near(raised[1], 0.485 + 0.08, 1e-3, report);
    assert.equal(freeFrame, null, report);
    assert.equal(free, null, report);
    assert.ok(fixed && entered, report);
    near(fixed[0], 0.085, 1e-3, report);
    near(fixed[1], 0.485, 1e-3, report);
    near(entered[0], fixed[0], 1e-12, report);
    near(entered[1], fixed[1], 1e-12, report);
  });

  test("a ground-relative footprint needs no second traversal of the rising mast", (): void => {
    let mass: number = 0;
    let sites: number = 0;
    const bounds: readonly [number, number] | null = heightsOf(lift(0.25), ({ rig, want }: Parameters<IPasses["sweepTree"]>[0]): void => {
      if (rig.rig.id !== "mast") return;
      if (want.mass) ++mass;
      else ++sites;
    });
    assert.ok(bounds);
    near(bounds[0], 0.085, 1e-3, "minimum at the low stop");
    near(bounds[1], 0.485, 1e-3, "maximum at the high stop");
    assert.ok(mass > 0);
    assert.equal(sites, 0, JSON.stringify({ mass, sites }));
  });

  test("they hold at every second of the phase and not only at its first one", (): void => {
    // The foot is 0.1 m long. The mass lies 0.185 m above the root, and 0.8 m higher for each metre of the weight.
    for (const rise of [0, 0.4]) {
      const [least, most] = heightsOf(lift(rise))!;
      near(least, 0.185 - 0.1, 1e-3, "The least height");
      near(most, 0.185 + 0.8 * rise + 0.1, 1e-3, "The greatest height");
    }
  });

  test("a contact whose translation along up is open does not bound mass height", (): void => {
    const base: IAutoMovieStaging = lift(0);
    const openUp: IAutoMovieStaging = {
      ...base,
      statements: base.statements.map((one) =>
        one.type === "relation"
          ? { ...one, hold: { y: { type: "open" as const } } }
          : one,
      ),
    };
    assert.equal(heightsOf(openUp), null);
  });

  test("a held offset raises the reach bounds even before the site has moved", (): void => {
    const base: IAutoMovieStaging = lift(0.4);
    const raised: IAutoMovieStaging = {
      ...base,
      statements: base.statements.map((one) =>
        one.type === "relation"
          ? { ...one, hold: { x: { type: "open" }, y: { type: "held", value: 0.08 } } }
          : one,
      ),
    };
    const [least, most] = heightsOf(raised)!;
    near(least, 0.08 + 0.185 - 0.1, 1e-3, "The least height over the support");
    near(most, 0.08 + 0.185 + 0.8 * 0.4 + 0.1, 1e-3, "The greatest height over the support");
  });
});
