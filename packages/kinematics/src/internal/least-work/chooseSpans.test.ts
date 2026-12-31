import type { IAutoMovieMotionInterval, IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { correctionRoots } from "../span-correcting/correctionRoots";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IFinding } from "./IFinding";
import { chooseSpans } from "./chooseSpans";

test("a lock or a base on one side leaves the other half of a missed joint open", () => {
  const interval = { start: 0, end: 4 };
  const during = spanOf(atMoment("start"), atMoment("end"));
  const tip = onBody("arm", "tip");
  const joint = { body: "arm", of: "joint-1" };
  const exclusion = {
    ...baseOf("seated", "arm", during, [
      { at: atMoment("start"), values: [{ of: "joint-2", value: 0 }] },
    ]),
    correction: { by: [] },
  };
  const free = baseOf("move", "arm", spanOf(atMoment("start"), atMoment("middle")), [
    { at: atMoment("start"), values: [{ of: "joint-1", value: 0 }] },
  ]);
  const lock = {
    type: "lock", id: "lock", during: spanOf(atMoment("middle"), atMoment("end")), coordinates: [joint],
  } as const;
  const conditional = {
    ...lock, during, while: {
      type: "within", within: { least: 0 },
      measure: { type: "distance", from: { type: "world" }, to: tip },
    },
  } as const;
  for (const rows of [[lock], [conditional], [free, exclusion], [exclusion, free]])
    withTimed({
      ...TRIAL_SETTING, id: "rights", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", [{ length: 1 }, { length: 1 }]), {}, true)],
      statements: [
        momentAt("start", 0), momentAt("middle", 2), momentAt("end", 4), ...rows,
        {
          ...goalOnPlace("wish", atMoment("start"), tip, { x: 0, y: 1, z: 1 }),
          when: during, by: [joint], roots: [],
        },
      ],
    }, ({ staging, schedule, reads }) => {
      const statement = staging.statements.findIndex((one) => one.statement.id === "wish");
      const opened = rows[0] === conditional
        ? [{ statement: staging.statements.findIndex((one) => one.statement.id === "lock"), interval: { start: 2, end: 4 } }]
        : [];
      const select = (time: IAutoMovieMotionInterval) => {
        const result = chooseSpans({
          staging, schedule, reads, interval, opened,
          pieces: [], masses: [], clearances: [], wanted: [], last: null,
        }, [{
          statement, of: { type: "statement", statement: staging.statements[statement]!.address },
          bodies: Int32Array.of(0), interval: time, worst: time.start,
          weight: 1, cells: { first: 0, weights: Float64Array.of(1) },
          remains: { value: 1, unit: "m" }, reads: [],
        }]);
        assert.ok(result.success);
        return result.value.flatMap((span) => span.unknowns);
      };
      const allowed = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      assert.deepEqual(select(interval), allowed);
      assert.deepEqual(select({ start: 1, end: 1 }), allowed);
      if (rows[0] === lock || rows[0] === conditional)
        assert.deepEqual(select({ start: 2, end: 2 }), allowed);
      assert.deepEqual(select({ start: 3, end: 3 }), []);
      assert.deepEqual(select({ start: 4, end: 4 }), []);
    });
});

test("a base at one moment never reverses the free interval of an overlapping joint", () => {
  const instant = atMoment("middle");
  const exclusion = {
    ...baseOf("seat", "arm", spanOf(instant, instant), [
      { at: instant, values: [{ of: "joint-2", value: 0 }] },
    ]),
    correction: { by: [] },
  };
  const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  const interval = { start: 0, end: 4 };
  for (const [from, to] of [["start", "end"], ["start", "middle"], ["middle", "end"]] as const) {
    const free = baseOf("move", "arm", spanOf(atMoment(from), atMoment(to)), [
      { at: atMoment(from), values: [{ of: "joint-1", value: 0 }] },
    ]);
    for (const rows of [[exclusion], [exclusion, free], [free, exclusion]]) {
      withTimed({
        ...TRIAL_SETTING, id: "instant", end: atMoment("end"),
        bodies: [placeBody("arm", drawChain("arm", [{ length: 1 }, { length: 1 }]), {}, true)],
        statements: [momentAt("start", 0), momentAt("middle", 2), momentAt("end", 4), ...rows],
      }, (timed) => {
        const rights = correctionRoots(timed, unknowns);
        assert.deepEqual(rights.open(unknowns, 2), rows.length > 1 ? unknowns : []);
        assert.deepEqual(rights.free(0, interval, 0), rows.length > 1
          ? [interval] : [{ start: 0, end: 2 }, { start: 2, end: 4 }]);
      });
    }
  }
});

test("a narrowed correction discards the sole root permission beyond a met target", (): void => {
  const tip = onBody("chain", "tip");
  const place = { x: 0, y: 1, z: 0 };
  for (const permitted of [false, true]) {
    // The two earlier goals share the joint. Only the one at the final
    // boundary can still grant the root when the window narrows to [2,4].
    const boundary = goalOnPlace("boundary", atMoment("edge"), tip, place);
    withTimed({
      ...TRIAL_SETTING,
      id: "narrow",
      end: atMoment("end"),
      bodies: [placeBody("chain", drawChain("chain", [{ length: 1 }]))],
      statements: [
        momentAt("start", 0), momentAt("past", 1), momentAt("edge", 2),
        momentAt("miss", 3), momentAt("end", 4),
        goalOnPlace("earlier", atMoment("past"), tip, place),
        permitted ? boundary : { ...boundary, roots: [] },
        { ...goalOnPlace("target", atMoment("miss"), tip, { x: 0, y: 0, z: 1 }), roots: [] },
      ],
    }, ({ staging, schedule, reads }) => {
      const number = (id: string): number => staging.statements.findIndex((one) => one.statement.id === id);
      const statement: number = number("target");
      const result = chooseSpans({
        staging, schedule, reads, interval: { start: 0, end: 4 },
        pieces: [], masses: [], clearances: [], wanted: [], last: null,
      }, [{
        statement, of: { type: "statement", statement: staging.statements[statement]!.address },
        bodies: Int32Array.of(0), interval: { start: 3, end: 3 }, worst: 3,
        weight: 1, cells: { first: 0, weights: Float64Array.of(1) },
        remains: { value: 1, unit: "m" }, reads: [],
      }]);
      assert.ok(result.success);
      assert.equal(result.value.length, 1);
      const span = result.value[0]!;
      assert.deepEqual(span.interval, { start: 2, end: 4 });
      assert.deepEqual(span.statements, Int32Array.of(number("boundary"), statement));
      assert.deepEqual(span.unknowns, [{ body: 0, root: permitted, coordinates: Int32Array.of(0) }]);
    });
  }
});

test("a span keeps a movable root only while some of the missed hold lies outside the declared bases", () => {
  const interval = { start: 0, end: 4 };
  for (const [first, last, free] of [
    ["start", "end", false],
    ["enter", "leave", true],
  ] as const) {
    const base = (id: string, begin: string, end: string) =>
      baseOf(id, "arm", spanOf(atMoment(begin), atMoment(end)), [], {
        root: { in: { type: "world" }, keys: [{ at: atMoment(begin), place: TRIAL_ORIGIN }] },
      });
    withTimed({
      ...TRIAL_SETTING, id: "joined", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", [{ length: 1 }]))],
      statements: [
        momentAt("start", 0), momentAt("enter", 1), momentAt("middle", 2),
        momentAt("leave", 3), momentAt("end", 4),
        base("right", "middle", last), base("left", first, "middle"),
        {
          ...goalOnPlace("hold", atMoment("start"), onBody("arm", "tip"), { x: 1, y: 0, z: 0 }),
          when: spanOf(atMoment("start"), atMoment("end")),
        },
      ],
    }, ({ staging, schedule, reads }) => {
      const statement = staging.statements.findIndex((one) => one.statement.id === "hold");
      const missed: IFinding = {
        statement, of: { type: "statement", statement: staging.statements[statement]!.address },
        bodies: Int32Array.of(0), interval, worst: 2,
        weight: 2, cells: { first: 0, weights: Float64Array.of(2) },
        remains: { value: 1, unit: "m" }, reads: [],
      };
      const props = { staging, schedule, reads, interval, pieces: [], masses: [], clearances: [], wanted: [], last: null };
      const result = chooseSpans(props, [missed]);
      assert.ok(result.success);
      assert.deepEqual(result.value.map((span) => span.unknowns),
        [[{ body: 0, root: free, coordinates: Int32Array.of(0) }]]);
      for (const at of [1, 2, 3]) {
        const point = chooseSpans(props, [{ ...missed, worst: at, interval: { start: at, end: at } }]);
        assert.ok(point.success);
        assert.deepEqual(point.value.map((span) => span.unknowns),
          [[{ body: 0, root: false, coordinates: Int32Array.of(0) }]]);
      }
    });
  }
});

/** A rig with two independent articulated branches (`leftBranch` and `rightBranch`) off its root `base`. */
function createTwoBranchRig(id: string): IAutoMovieRig {
  const still = TRIAL_ORIGIN.rotation;
  const axis = { x: 1, y: 0, z: 0 } as const;
  return {
    type: "rig",
    id,
    materials: [{ id: "steel", friction: 0.4 }],
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "leftLink", mass: null, solids: [] },
      { id: "rightLink", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "leftJoint",
        parent: "base",
        child: "leftLink",
        frame: { position: { x: -0.3, y: 0, z: 0 }, rotation: still },
        motion: {
          type: "axes",
          axes: [{ id: "bend", motion: "turn", direction: axis, range: { least: -120, most: 120 }, rest: 0 }],
        },
      },
      {
        id: "rightJoint",
        parent: "base",
        child: "rightLink",
        frame: { position: { x: 0.3, y: 0, z: 0 }, rotation: still },
        motion: {
          type: "axes",
          axes: [{ id: "bend", motion: "turn", direction: axis, range: { least: -120, most: 120 }, rest: 0 }],
        },
      },
    ],
    sites: [
      { id: "leftTip", surface: { type: "point" }, on: { type: "link", id: "leftLink", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: still } } },
      { id: "rightTip", surface: { type: "point" }, on: { type: "link", id: "rightLink", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: still } } },
    ],
  };
}

describe("chooseSpans coordinate and attachment-chain target seeding", (): void => {
  test("a carried load in a common mass opens only its holder's branch", (): void => {
    const interval = { start: 0, end: 1 };
    const during = spanOf(atMoment("begin"), atMoment("end"));
    withTimed({
      ...TRIAL_SETTING, id: "shared-mass", end: atMoment("end"),
      bodies: [
        placeBody("carrier", createTwoBranchRig("carrier")),
        placeBody("load", createBlockRig({ id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] })),
        placeGround(),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        { type: "relation", id: "anchor", during, meet: "frames", a: onBody("ground", "floor"), b: onBody("carrier"), hold: {} },
        { type: "relation", id: "carry", during, meet: "frames", a: onBody("carrier", "leftTip"), b: onBody("load"), hold: {} },
        {
          type: "goal", id: "level", when: during,
          aim: {
            type: "frame", in: { type: "world" }, frame: onBody("load"),
            hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
          },
        },
      ],
    }, ({ staging, schedule, reads }) => {
      const statement: number = staging.statements.findIndex((one) => one.statement.id === "level");
      const result = chooseSpans({
        staging, schedule, reads, interval, pieces: [], clearances: [], wanted: [], last: null,
        masses: [{
          bodies: Int32Array.of(0, 1), phase: 0, interval, mass: 1, load: null,
          centre: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
        }],
      }, [{
        statement, of: { type: "statement", statement: staging.statements[statement]!.address },
        bodies: Int32Array.of(1), interval: { start: 0.25, end: 0.75 }, worst: 0.5,
        weight: 2, cells: { first: 15, weights: Float64Array.of(2) },
        remains: { value: 2, unit: "deg" }, reads: [],
      }]);
      assert.ok(result.success);
      assert.deepEqual(result.value.flatMap(({ unknowns }) => unknowns), [
        { body: 0, root: false, coordinates: Int32Array.of(0) },
      ]);
    });
  });

  test("a mass that leads its root keeps it from a span, and one that only shares the weight does not", (): void => {
    const interval = { start: 0, end: 1 };
    const during = spanOf(atMoment("begin"), atMoment("end"));
    withTimed({
      ...TRIAL_SETTING, id: "led-or-weighed", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", [{ length: 0.3 }]), { place: TRIAL_ORIGIN })],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        {
          ...baseOf("posture", "arm", during, [], { root: { in: { type: "world" }, keys: [{ at: atMoment("begin"), place: TRIAL_ORIGIN }] } }),
          correction: { root: true },
        },
        {
          type: "goal", id: "aim", when: during,
          aim: {
            type: "frame", in: { type: "world" }, frame: onBody("arm", "tip"),
            hold: { x: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        },
      ],
    }, ({ staging, schedule, reads }) => {
      const statement: number = staging.statements.findIndex((one) => one.statement.id === "aim");
      const opensRoot = (leads: boolean | undefined): boolean => {
        const result = chooseSpans({
          staging, schedule, reads, interval, pieces: [], clearances: [], wanted: [], last: null,
          masses: [{
            bodies: Int32Array.of(0), phase: 0, interval, mass: 1, load: null, ...(leads === undefined ? {} : { leads }),
            centre: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
          }],
        }, [{
          statement, of: { type: "statement", statement: staging.statements[statement]!.address },
          bodies: Int32Array.of(0), interval: { start: 0.25, end: 0.75 }, worst: 0.5,
          weight: 2, cells: { first: 0, weights: Float64Array.of(2) },
          remains: { value: 0.2, unit: "m" }, reads: [],
        }]);
        assert.ok(result.success);
        return result.value.some(({ unknowns }) => unknowns.some(({ body, root }) => body === 0 && root));
      };
      assert.deepEqual([undefined, true, false].map(opensRoot), [false, false, true]);
    });
  });

  test("excludes unrelated limb goals/keys on the same body while keeping affected-chain and decided-root turnarounds", (): void => {
    const rig: IAutoMovieRig = createTwoBranchRig("twin");
    const statements: readonly IAutoMovieStagingStatement[] = [
      momentAt("begin", 0),
      momentAt("tLeft", 0.7),
      momentAt("tRoot", 1.1),
      momentAt("tRightKey", 1.4),
      momentAt("tRightGoal", 1.8),
      momentAt("end", 3),
      // Active span relation on leftTip over [0, 3].
      {
        type: "goal",
        id: "holdLeft",
        when: spanOf(atMoment("begin"), atMoment("end")),
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("twin", "leftTip"),
          hold: {
            x: { type: "open" },
            y: { type: "open" },
            z: { type: "held", value: 0 },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      },
      // Non-open keys on leftJoint (same branch as holdLeft) at t=0.7 -> MUST be seeded.
      {
        type: "keys",
        id: "leftKey",
        body: "twin",
        pace: { type: "eased" },
        keys: [{ at: atMoment("tLeft"), values: [{ of: "leftJoint", axis: "bend", value: 15 }] }],
      },
      // Non-open root-only goal on base (link 0, decided by mass) at t=1.1 -> MUST be seeded.
      {
        type: "goal",
        id: "pelvisDip",
        when: { type: "moment", at: atMoment("tRoot") },
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("twin"),
          hold: {
            x: { type: "open" },
            y: { type: "held", value: 0.4 },
            z: { type: "open" },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      },
      // Non-open keys on rightJoint (unrelated branch) at t=1.4 -> MUST NOT be seeded.
      {
        type: "keys",
        id: "rightKey",
        body: "twin",
        pace: { type: "eased" },
        keys: [{ at: atMoment("tRightKey"), values: [{ of: "rightJoint", axis: "bend", value: 25 }] }],
      },
      // Non-open frame goal on rightTip (unrelated branch, non-root link on mass-decided body) at t=1.8 -> MUST NOT be seeded.
      {
        type: "goal",
        id: "rightReach",
        when: { type: "moment", at: atMoment("tRightGoal") },
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("twin", "rightTip"),
          hold: {
            x: { type: "open" },
            y: { type: "open" },
            z: { type: "held", value: 0.2 },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      },
    ];

    withTimed(
      {
        ...TRIAL_SETTING,
        id: "choose-spans-branch-filter",
        end: atMoment("end"),
        bodies: [placeBody("twin", rig, { place: TRIAL_ORIGIN })],
        statements,
      },
      (timed) => {
        const holdLeftIdx: number = timed.staging.statements.findIndex(
          ({ statement }) => statement.type === "goal" && statement.id === "holdLeft",
        );
        const props = {
          staging: timed.staging,
          schedule: timed.schedule,
          reads: timed.reads,
          // Mass decides twin's root over [0, 3], matching a mass-led person/character.
          masses: [{ bodies: Int32Array.of(0), interval: { start: 0, end: 3 } }],
          pieces: [],
          wanted: [],
          outside: [],
          touches: [],
          rolled: [],
          rates: [],
        } as unknown as AutoMovieKinematicsBaseChecking.IProps;
        const finding: IFinding = {
          statement: holdLeftIdx,
          of: { type: "statement", statement: timed.staging.statements[holdLeftIdx]!.address },
          bodies: Int32Array.of(0),
          interval: { start: 0, end: 3 },
          worst: 1.5,
          weight: 1,
          cells: { first: 0, weights: Float64Array.of(1) },
          remains: { value: 0.02, unit: "m" },
          reads: [],
        };
        const res = chooseSpans(props, [finding]);
        assert.equal(res.success, true);
        assert.equal(res.value.length, 1);
        const seconds = Array.from(res.value[0]!.seconds);
        assert.ok(seconds.includes(0.7), `affected-branch leftKey (0.7) must be seeded, got ${seconds}`);
        assert.ok(seconds.includes(1.1), `decided-root pelvisDip (1.1) must be seeded, got ${seconds}`);
        assert.ok(!seconds.includes(1.4), `unrelated-branch rightKey (1.4) must NOT be seeded, got ${seconds}`);
        assert.ok(!seconds.includes(1.8), `unrelated-branch rightReach (1.8) must NOT be seeded, got ${seconds}`);
      },
    );
  });

  test("the bends of a laid curve are told as bends, whoever has laid it", (): void => {
    const during = spanOf(atMoment("begin"), atMoment("end"));
    /** The spans of an arm whose tip is missed while its hinge zigzags at every quarter second, with other statements beside. */
    const spansOf = (others: readonly IAutoMovieStagingStatement[]) =>
      withTimed(
        {
          ...TRIAL_SETTING,
          id: "zigzag",
          end: atMoment("end"),
          bodies: [placeBody("arm", drawChain("arm", [{ length: 0.3 }]), { place: TRIAL_ORIGIN })],
          statements: [
            momentAt("begin", 0),
            momentAt("end", 2),
            {
              type: "goal",
              id: "aim",
              when: during,
              aim: {
                type: "frame",
                in: { type: "world" },
                frame: onBody("arm", "tip"),
                hold: { x: { type: "open" }, y: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
              },
            },
            ...others,
          ],
        },
        ({ staging, schedule, reads }) => {
          const interval = { start: 0, end: 2 };
          const statement: number = staging.statements.findIndex((one) => one.statement.id === "aim");
          const zigzag = chainCurves(
            Array.from({ length: 8 }, (_, index) =>
              lineCurve("scalar", index / 4, (index + 1) / 4, [index % 2 === 0 ? -20 : 20], [index % 2 === 0 ? 20 : -20])),
          );
          const result = chooseSpans(
            {
              staging, schedule, reads, interval, clearances: [], wanted: [], last: null, masses: [],
              pieces: [{
                body: 0, interval, holder: -1,
                place: standCurve("place", [0, 0, 0], interval),
                attitude: standCurve("attitude", [0, 0, 0, 1], interval),
                coordinates: [zigzag],
                still: new Float64Array(1),
              }],
            } as unknown as AutoMovieKinematicsBaseChecking.IProps,
            [{
              statement,
              of: { type: "statement", statement: staging.statements[statement]!.address },
              bodies: Int32Array.of(0),
              interval,
              worst: 1.1,
              weight: 1,
              cells: { first: 0, weights: Float64Array.of(1) },
              remains: { value: 0.02, unit: "m" },
              reads: [],
            }],
          );
          assert.ok(result.success);
          return result.value.map(({ seconds, bends }) => ({ seconds: [...seconds], bends: bends?.map(({ second }) => second) }));
        },
      );
    const plain = spansOf([]);
    assert.deepEqual(plain.map(({ bends }) => bends), [[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75]]);
    assert.ok(plain[0]!.seconds.every((second) => second === 0 || second === 2 || second === 1.1), JSON.stringify(plain));
    assert.deepEqual(
      spansOf([{
        type: "addition",
        id: "shakes",
        during,
        ramp: 0.25,
        law: { type: "wave", period: 0.5, sines: [{ amplitude: 20, phase: 90 }] },
        on: [{ type: "coordinate", coordinate: { body: "arm", of: "joint-1", axis: "turn" }, factor: 1 }],
      }]),
      plain,
    );
  });

  test("misses that overlap become one span whose readings grow with their number", (): void => {
    const count = 16;
    const during = spanOf(atMoment("begin"), atMoment("end"));
    withTimed(
      {
        ...TRIAL_SETTING, id: "chain", end: atMoment("end"),
        bodies: [placeBody("arm", drawChain("arm", [{ length: 0.3 }]), { place: TRIAL_ORIGIN })],
        statements: [
          momentAt("begin", 0), momentAt("end", count + 1),
          {
            type: "goal", id: "aim", when: during,
            aim: {
              type: "frame", in: { type: "world" }, frame: onBody("arm", "tip"),
              hold: { x: { type: "open" }, y: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
            },
          },
        ],
      },
      ({ staging, schedule, reads }) => {
        const statement: number = staging.statements.findIndex((one) => one.statement.id === "aim");
        const choose = (misses: number) => {
          let readings: number = 0;
          let others: number = 0;
          let named: number = 0;
          const watched = {
            ...staging,
            statements: staging.statements.map((one, number) => (number !== statement ? one : {
              ...one,
              get moments() {
                ++named;
                return one.moments;
              },
            })),
          };
          const counted = {
            ...reads,
            statements: reads.statements.map((one, number) => (number !== statement ? one : {
              ...one,
              get moves() {
                ++readings;
                return one.moves;
              },
              get may() {
                ++others;
                return one.may;
              },
            })),
          };
          const result = chooseSpans(
            {
              staging: watched, schedule, reads: counted, interval: { start: 0, end: count + 1 }, clearances: [], wanted: [], last: null, masses: [], pieces: [],
            } as unknown as AutoMovieKinematicsBaseChecking.IProps,
            Array.from({ length: misses }, (_, index): IFinding => ({
              statement, of: { type: "statement", statement: staging.statements[statement]!.address },
              bodies: Int32Array.of(0), interval: { start: index, end: index + 1.2 }, worst: index + 0.5, weight: 1 + index,
              cells: { first: 0, weights: Float64Array.of(1) }, remains: { value: 0.02, unit: "m" }, reads: [],
            })),
          );
          assert.ok(result.success);
          assert.equal(result.value.length, 1);
          // Its targets and its edges are the same for every miss, so each of them reads its moments once.
          assert.equal(named, 2);
          // The missed statement is already open. Only its moves seed the correction.
          assert.equal(others, 0);
          const [span] = result.value;
          assert.deepEqual([[...span!.violations], span!.worst], [Array.from({ length: misses }, (_, index) => index), misses - 0.5]);
          return readings;
        };
        const some: number = choose(count / 2);
        const all: number = choose(count);
        assert.ok(some > 0 && all > 0 && all <= 2 * some, `${some} readings of ${count / 2} misses, ${all} of ${count}`);
      },
    );
  });

  test("follows transitive carrier attachment chains while excluding unrelated branches of the carrier", (): void => {
    const carrier: IAutoMovieRig = createTwoBranchRig("carrier");
    // Articulated prop carried by carrier's leftTip: prop's own joint is open while prop's root is
    // decided by holdsProp (in heldByAll), so propAim must traverse heldByAll into carrier.leftJoint
    // (0.9) without seeding carrier's unrelated rightJoint (1.9).
    const prop: IAutoMovieRig = drawChain("prop", [{ length: 0.3 }]);
    const statements: readonly IAutoMovieStagingStatement[] = [
      momentAt("begin", 0),
      momentAt("tCarryBranch", 0.9),
      momentAt("tOtherBranch", 1.9),
      momentAt("end", 3),
      {
        type: "relation",
        id: "holdsProp",
        during: spanOf(atMoment("begin"), atMoment("end")),
        meet: "frames",
        lead: 1,
        a: onBody("carrier", "leftTip"),
        b: onBody("prop"),
        hold: {},
      },
      {
        type: "goal",
        id: "propAim",
        when: spanOf(atMoment("begin"), atMoment("end")),
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("prop", "tip"),
          hold: {
            x: { type: "open" },
            y: { type: "open" },
            z: { type: "held", value: 0.1 },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      },
      // Keys on leftJoint (attachment chain of holdsProp) at 0.9 -> MUST be seeded.
      {
        type: "keys",
        id: "carryKey",
        body: "carrier",
        pace: { type: "eased" },
        keys: [{ at: atMoment("tCarryBranch"), values: [{ of: "leftJoint", axis: "bend", value: 20 }] }],
      },
      // Keys on rightJoint (unrelated branch of carrier) at 1.9 -> MUST NOT be seeded.
      {
        type: "keys",
        id: "otherKey",
        body: "carrier",
        pace: { type: "eased" },
        keys: [{ at: atMoment("tOtherBranch"), values: [{ of: "rightJoint", axis: "bend", value: 20 }] }],
      },
    ];
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "choose-spans-carrier-chain",
        end: atMoment("end"),
        bodies: [
          placeBody("carrier", carrier, { place: TRIAL_ORIGIN }, true),
          placeBody("prop", prop, { place: { position: { x: -0.3, y: 0.5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
        ],
        statements,
      },
      (timed) => {
        const propAimIdx: number = timed.staging.statements.findIndex(
          ({ statement }) => statement.type === "goal" && statement.id === "propAim",
        );
        const props = {
          staging: timed.staging,
          schedule: timed.schedule,
          reads: timed.reads,
          masses: [],
          pieces: [],
          wanted: [],
          outside: [],
          touches: [],
          rolled: [],
          rates: [],
        } as unknown as AutoMovieKinematicsBaseChecking.IProps;
        const finding: IFinding = {
          statement: propAimIdx,
          of: { type: "statement", statement: timed.staging.statements[propAimIdx]!.address },
          bodies: Int32Array.of(1),
          interval: { start: 0, end: 3 },
          worst: 1.5,
          weight: 1,
          cells: { first: 0, weights: Float64Array.of(1) },
          remains: { value: 0.02, unit: "m" },
          reads: [],
        };
        const res = chooseSpans(props, [finding]);
        assert.equal(res.success, true);
        assert.equal(res.value.length, 1);
        const seconds = Array.from(res.value[0]!.seconds);
        assert.ok(seconds.includes(0.9), `carrier attachment-chain carryKey (0.9) must be seeded, got ${seconds}`);
        assert.ok(!seconds.includes(1.9), `unrelated carrier branch otherKey (1.9) must NOT be seeded, got ${seconds}`);
      },
    );
  });

  test("support finding writes separate writable freedoms from whole-body reads", (): void => {
    const rig: IAutoMovieRig = drawChain("person", [{ length: 1 }, { length: 1 }]);
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "support-writes",
        end: atMoment("end"),
        bodies: [placeBody("person", rig)],
        statements: [momentAt("start", 0), momentAt("end", 2)],
      },
      ({ staging, schedule, reads }) => {
        const whole = { body: 0, root: true, coordinates: Int32Array.of(0, 1) };
        const onlyLeg = { body: 0, root: true, coordinates: Int32Array.of(0) };
        const result = chooseSpans(
          {
            staging,
            schedule,
            reads,
            interval: { start: 0, end: 2 },
            opened: [],
            pieces: [],
            masses: [],
            clearances: [],
            wanted: [],
            last: null,
          },
          [
            {
              statement: -1,
              of: { type: "limit", body: "person", part: "link-0", field: "support", limit: { value: 0, unit: "m" } },
              bodies: Int32Array.of(0),
              interval: { start: 0.5, end: 1.0 },
              worst: 0.75,
              weight: 1,
              cells: { first: 0, weights: Float64Array.of(1) },
              remains: { value: -0.05, unit: "m" },
              reads: [whole],
              writes: [onlyLeg],
            },
          ],
        );
        assert.ok(result.success);
        assert.equal(result.value.length, 1);
        const coords = Array.from(result.value[0]!.unknowns[0]!.coordinates);
        assert.deepEqual(coords, [0], "only writable coordinate 0 should be recruited, not massless coordinate 1");
      },
    );
  });
});
