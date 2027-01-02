import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagingBody,
  IAutoMovieStagingChangeRelease,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { movesIn } from "../frame-owners/movesIn";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import type { ILooseRun } from "../loose-running/ILooseRun";
import { drivesOfLoose } from "../loose-running/drivesOfLoose";
import { groupLoose } from "../loose-running/groupLoose";
import { holdsOfLoose } from "../loose-running/holdsOfLoose";
import { looseLinks } from "../loose-running/looseLinks";
import { freeSpans } from "../root-carrying/freeSpans";
import { keepHolders } from "../root-carrying/keepHolders";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { withTimed } from "../test/trial/withTimed";
import { endReleases } from "./endReleases";
import { isRated } from "./isRated";
import { jointRows } from "./jointRows";
import { releaseLocks } from "./releaseLocks";
import { releaseJoints } from "./releaseJoints";
import { releasedMembers } from "./releasedMembers";

const LIFE = { start: 0, end: 4 };
/** Degrees per second of the first hinge, which its statements turn evenly for the whole time. */
const SPEED: number = 10;

/** An arm of two hinges about the level line whose parts weigh something. Its first hinge states a strength. */
const REACH: IAutoMovieRig = createReachRig("crane", ["x", "x"], 1, 0);
const STRENGTH = {
  raising: { most: 80, bySpeed: [{ at: 0, factor: 1 }, { at: 2 * SPEED, factor: 0.5 }] },
  lowering: { most: 40 },
} as const;
const CRANE: IAutoMovieRig = {
  ...REACH,
  links: REACH.links.map((link) => ({
    ...link,
    mass: {
      mass: 2,
      centre: { x: 0, y: 0, z: 0.5 },
      moments: { x: 0.1, y: 0.1, z: 0.1 },
      products: { x: 0, y: 0, z: 0 },
    },
  })),
  joints: REACH.joints!.map((joint) =>
    joint.motion.type === "axes" && joint.id === "h0"
      ? {
          ...joint,
          motion: {
            ...joint.motion,
            axes: joint.motion.axes.map((axis) => ({
              ...axis,
              strength: STRENGTH,
            })),
          },
        }
      : joint,
  ),
};

const release = (
  id: string,
  from: string,
  to: string,
  more: Partial<IAutoMovieStagingChangeRelease> = {},
): IAutoMovieStagingStatement => ({
  type: "release",
  id,
  during: spanOf(atMoment(from), atMoment(to)),
  body: "crane",
  ...more,
});
const time = (
  statements: readonly IAutoMovieStagingStatement[],
  bodies: readonly IAutoMovieStagingBody[] = [placeBody("crane", CRANE)],
): ITimed =>
  timeStaging({
    ...TRIAL_SETTING,
    id: "releases",
    end: atMoment("4"),
    bodies,
    statements: [
      ...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)),
      ...statements,
    ],
  });
/** The first hinge turns evenly and the second one stands, on a root that stands. */
const PIECES: readonly IAutoMovieResolvedPieces[] = [
  {
    body: 0,
    interval: LIFE,
    holder: -1,
    place: standCurve("place", [0, 0, 0], LIFE),
    attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
    coordinates: [lineCurve("scalar", 0, 4, [0], [4 * SPEED]), null],
    still: new Float64Array(2),
  },
];
const secondsOf = (
  { schedule: { seconds } }: ITimed,
  { from, to, joints }: ILooseRequest.IMember,
) => [seconds[from], seconds[to], joints];

describe("Index release starts and active rates by body and coordinate", () => {
  for (const count of [16, 32]) {
    test(`${count} unrelated rates are indexed once, including edits and undo`, () => {
      const timed = time([]);
      const rate = standCurve("scalar", [5], LIFE);
      let reads = 0;
      const rates = Array.from({ length: count }, (_, coordinate) => ({
        statement: coordinate, body: 0, rate, ramp: 0, interval: { start: 1, end: 2 },
        get coordinate() { ++reads; return coordinate + count; },
      }));
      const before = { ...timed, rates };
      assert.equal(reads, 0);
      for (let i = 0; i < count; ++i) assert.equal(isRated(before, 0, i, 1.5), false);
      const first = reads;
      const edited = { ...timed, rates: [
        { ...rates[0]!, coordinate: 0, interval: { start: 1.5, end: 2.5 } },
        { ...rates[0]!, coordinate: 0, interval: { start: 1, end: 2 } },
        { ...rates[0]!, coordinate: 0, interval: { start: 3, end: 4 } },
      ] };
      for (const runs of [edited.rates, [...edited.rates].reverse()])
        for (const t of [1, 1 + Number.EPSILON, 1.5, 2, 2.5, 3, 3.5, 4])
          assert.equal(isRated({ ...edited, rates: runs }, 0, 0, t), (t > 1 && t <= 2.5) || (t > 3 && t <= 4));
      assert.equal(isRated(before, 0, 0, 1.5), false);
      assert.equal(isRated(before, 0, count, 2), true);
      assert.equal(isRated(before, 1, count, 2), false);
      assert.ok(first <= count, `visited ${first} rate coordinates`);
      assert.ok(reads <= 2 * count + 3);
    });

    test(`${count} distinct releases preserve endpoint values without scans of earlier locks or fades`, () => {
      const rig = createReachRig("crane", Array.from({ length: count }, () => "x" as const), 1, 0);
      const timed = time([], [placeBody("crane", rig, {}, true)]);
      const pieces = [{
        ...PIECES[0]!, still: new Float64Array(count),
        coordinates: Array.from({ length: count }, () => lineCurve("scalar", 0, 4, [0], [4 * SPEED])),
      }];
      const locks = Array.from({ length: count }, (_, coordinate) => {
        const start = 1 + coordinate / count;
        return { body: 0, coordinate, statement: coordinate, value: start * SPEED, rate: SPEED,
          interval: { start, end: start + 0.5 / count } };
      });
      const intervals = new Set(locks.map((lock) => lock.interval));
      const merge = vi.spyOn(Array.prototype, "findIndex");
      const starts = vi.spyOn(Array.prototype, "filter");
      const fades = vi.spyOn(Array.prototype, "find");
      const result = (() => {
        try {
          const laid = releaseLocks(timed, pieces, [...locks].reverse());
          const stands = (list: unknown) => {
            if (!Array.isArray(list)) return false;
            const item: unknown = list[0];
            return !!item && typeof item === "object" && "interval" in item &&
              intervals.has(item.interval as typeof LIFE);
          };
          const counts = [
            merge.mock.contexts.filter(stands).length,
            starts.mock.contexts.filter(stands).length,
            fades.mock.contexts.filter((list) => {
              if (!Array.isArray(list)) return false;
              const item: unknown = list[0];
              return item && "coordinates" in Object(item) && "interval" in Object(item) && !("body" in Object(item));
            }).length,
          ];
          return { laid, counts };
        } finally {
          fades.mockRestore();
          starts.mockRestore();
          merge.mockRestore();
        }
      })();
      assert.ok(result.laid.success);
      const next = result.laid.value[0]!;
      const values = new Float64Array(1);
      const rates = new Float64Array(1);
      for (const lock of locks) {
        const one = next.coordinates[lock.coordinate]!;
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(one, lock.interval.end, "right", values, rates);
        near(values[0]!, lock.value, TRIAL_SETTING.tolerance.angle, "the locked angle");
        near(rates[0]!, 0, TRIAL_SETTING.tolerance.angle, "a released hinge begins at rest");
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(one, LIFE.end, "left", values, rates);
        near(values[0]!, LIFE.end * SPEED, TRIAL_SETTING.tolerance.angle, "the angle at the next read");
        near(rates[0]!, SPEED, TRIAL_SETTING.tolerance.angle, "the rate at the next read");
      }
      assert.deepEqual(result.counts, [0, 0, 0]);
    });
  }
});

describe("A release", (): void => {
  test("an attached phase still reads the release index but skips the joint list", (): void => {
    const timed: ITimed = time([
      release("first", "0", "1", { joints: ["h1"] }),
      release("again", "3", "4", { joints: ["h1"] }),
    ]);
    const body: ITimed["staging"]["bodies"][number] = timed.staging.bodies[0]!;
    let visits: number = 0;
    const rig: IAutoMovieRig = {
      ...body.rig.rig,
      joints: body.rig.rig.joints!.map((joint) => ({
        ...joint,
        get id(): string {
          ++visits;
          return joint.id;
        },
      })),
    };
    const staging: ITimed["staging"] = {
      ...timed.staging, bodies: [{ ...body, rig: { ...body.rig, rig } }],
    };
    const index: ReturnType<typeof jointRows.prepare> = jointRows.prepare();
    const reads: number[] = [];
    const members: readonly ILooseRequest.IMember[] = releasedMembers({
      staging,
      schedule: timed.schedule,
      jointIndex: (statements) => {
        reads.push(visits);
        return index(statements);
      },
    });
    assert.deepEqual(members.map((member) => secondsOf(timed, member)), [
      [0, 1, ["h1"]], [3, 4, ["h1"]],
    ]);
    assert.deepEqual(reads, timed.schedule.phases
      .filter(({ interval }) => interval.start < interval.end)
      .map(({ interval }) => interval.start === 0 ? 0 : 2));
    assert.equal(visits, 4);
  });

  test("frees its joints for its time, in a loose part behind those of the rig", (): void => {
    const timed: ITimed = time([
      release("second", "1", "3", { joints: ["h1"] }),
      release("first", "2", "3", { joints: ["h0"] }),
    ]);
    const members = releasedMembers(timed);
    assert.deepEqual(
      members.map((member) => secondsOf(timed, member)),
      [
        [1, 2, ["h1"]],
        [2, 3, ["h0", "h1"]],
      ],
    );
    assert.ok(members.every(({ part }) => part.loose === 0));

    const [declared] = timed.staging.bodies;
    const [free] = releaseJoints(timed.staging, [members[0]!]).bodies;
    assert.deepEqual(looseLinks(declared!.rig), []);
    assert.deepEqual(looseLinks(free!.rig), [2]);
    assert.notEqual(free!.rig.digest, declared!.rig.digest);
    assert.equal(releaseJoints(timed.staging, []), timed.staging);
    // The first link stays led, and what hangs on a released joint goes with it.
    const moves = movesIn(timed.staging, [members[0]!]);
    assert.deepEqual(
      [0, 1, 2].map((link) => moves({ body: 0, link, loose: null })),
      [false, false, true],
    );
  });

  test("without joints it frees the root too, whatever is stated for that", (): void => {
    const goes: IAutoMovieStagingStatement = {
      type: "path",
      id: "goes",
      during: spanOf(atMoment("0"), atMoment("4")),
      course: {
        type: "points",
        in: TRIAL_WORLD,
        frame: onBody("crane"),
        attitude: { type: "free" },
        points: [{ place: { x: 1, y: 0, z: 0 } }],
      },
      pace: { type: "eased" },
    };
    const whole: ITimed = time([goes, release("falls", "1", "2")]);
    const members = freeSpans(whole);
    assert.deepEqual(
      members.map((member) => secondsOf(whole, member)),
      [[1, 2, undefined]],
    );
    assert.deepEqual(freeSpans(time([goes])), []);
    const limb: ITimed = time([
      goes,
      release("hangs", "1", "2", { joints: ["h1"] }),
    ]);
    assert.deepEqual(freeSpans(limb), []);

    const { value } = groupLoose(whole, { pieces: PIECES });
    assert.deepEqual(
      value.map((one) => one.members.map(({ part }) => part.loose)),
      [[0, null]],
    );
  });

  test("a shorter drive takes over and ends without attaching the hinge again", () => {
    const timed = time([
      release("held", "0", "4", { joints: ["h0"], toward: {} }),
      release("soft", "1", "2", { joints: ["h0"], toward: { stiffness: 50, damping: 5 } }),
      release("limp", "2", "3", { joints: ["h0"] }),
    ]);
    const members = releasedMembers(timed);
    assert.equal(members.length, 1);
    const drives = drivesOfLoose(timed, PIECES, members, LIFE);
    assert.deepEqual(drives.map(({ during, yields }) => [during.start, during.end, yields]),
      [[0, 1, null], [1, 2, { stiffness: 50, damping: 5 }], [3, 4, null]]);
    for (const drive of drives) {
      const [one] = drivesOfLoose(timed, PIECES, members, drive.during);
      assert.deepEqual([one!.raising, one!.lowering, one!.yields], [drive.raising, drive.lowering, drive.yields]);
    }
  });

  test("the later change says how firmly a joint works toward its value, and the rig how strongly", (): void => {
    const timed: ITimed = time([
      release("limp", "1", "3"),
      release("held", "1", "3", { joints: ["h0"], toward: {} }),
      release("soft", "1", "3", {
        joints: ["h1"],
        toward: { stiffness: 50, damping: 5 },
      }),
    ]);
    const drives = drivesOfLoose(timed, PIECES, releasedMembers(timed), {
      start: 1,
      end: 3,
    });
    assert.deepEqual(
      drives.map(({ coordinate, raising, lowering, yields }) => [
        coordinate,
        raising,
        lowering,
        yields,
      ]),
      [
        // At 10 degrees per second a quarter of what it can raise is gone.
        [0, 60, 40, null],
        [1, Infinity, Infinity, { stiffness: 50, damping: 5 }],
      ],
    );
    assert.equal(drives[0]!.wanted, PIECES[0]!.coordinates[0]);
    const limp: ITimed = time([release("limp", "1", "3")]);
    assert.deepEqual(
      drivesOfLoose(limp, PIECES, releasedMembers(limp), { start: 1, end: 3 }),
      [],
    );
  });

  test("at its end the joints and the root go on from where they are, back to their statements", (): void => {
    const { angle, distance } = TRIAL_SETTING.tolerance;
    const seconds = [0, 1, 2, 3, 4];
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "returns",
        end: atMoment("4"),
        bodies: [placeBody("crane", CRANE)],
        statements: [
          ...seconds.map((second) => momentAt(`${second}`, second)),
          baseOf("stays", "crane", spanOf(atMoment("0"), atMoment("4")), [], {
            root: { keys: [{ at: atMoment("0"), place: TRIAL_ORIGIN }] },
          }),
          release("falls", "1", "2"),
        ],
      },
      (read) => {
        const rootsReleased = freeSpans(read);
        assert.deepEqual(
          rootsReleased.map(({ from, to }) => [read.schedule.seconds[from], read.schedule.seconds[to]]),
          [[1, 2]],
        );
        const requests: ITimed["requests"] = [
          {
            members: [...releasedMembers(read), ...rootsReleased],
            leaders: new Int32Array(0),
            readers: new Int32Array(0),
            from: rootsReleased[0]!.from,
            to: rootsReleased[0]!.to,
          },
        ];
        const timed: ITimed = { ...read, requests };
        const run = {
          interval: { start: 1, end: 2 },
          pieces: [{ ...PIECES[0]!, interval: { start: 1, end: 2 } }],
          loose: [],
          loads: [],
          events: [],
          end: [],
          fits: "",
          parted: [],
          kept: [],
        } satisfies ILooseRun;
        const runs = [{ members: "", run }];
        const { coordinates } = PIECES[0]!;
        /** What fell stands 1 m lower at the end and has turned its first hinge to 50 degrees. */
        const fallen: readonly IAutoMovieResolvedPieces[] = [
          {
            ...PIECES[0]!,
            interval: { start: 0, end: 2 },
            place: lineCurve("place", 0, 2, [0, 0, 0], [0, -1, 0]),
            coordinates: [lineCurve("scalar", 0, 2, [0], [50]), null],
          },
          { ...PIECES[0]!, interval: { start: 2, end: 4 }, coordinates },
        ];
        const valueAt = (
          pieces: readonly IAutoMovieResolvedPieces[],
          of: (one: IAutoMovieResolvedPieces) => ReturnType<typeof lineCurve>,
          second: number,
          side: AutoMovieCompilerSide,
          axis: number,
        ): number => {
          const own = pieces.find(({ interval: { start, end } }) =>
            side === "left"
              ? start < second && second <= end
              : start <= second && second < end,
          )!;
          const curve = of(own);
          const values: Float64Array = new Float64Array(curve.width);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(
            curve,
            second,
            side,
            values,
          );
          return values[axis]!;
        };
        const joints = endReleases(timed, fallen, runs, false);
        assert.ok(joints.success);
        const hinge = (one: IAutoMovieResolvedPieces) => one.coordinates[0]!;
        near(valueAt(joints.value, hinge, 2, "right", 0), 50, angle, "it goes on from there");
        near(valueAt(joints.value, hinge, 4, "left", 0), 4 * SPEED, angle, "it is back at the end");
        const roots = endReleases(timed, fallen, runs, true);
        assert.ok(roots.success);
        const height = (one: IAutoMovieResolvedPieces) => one.place!;
        near(valueAt(roots.value, height, 2, "right", 1), -1, distance, "the root goes on from there");
        near(valueAt(roots.value, height, 4, "left", 1), 0, distance, "the root is back at the end");
        // A run that has not come so far ends nothing.
        assert.equal(endReleases(timed, fallen, [], true).value, fallen);
      },
    );
  });

  test("within a hold ends with the body on its way back to what bears it", (): void => {
    const { distance } = TRIAL_SETTING.tolerance;
    const post: IAutoMovieRig = createBlockRig({
      id: "post", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [],
    });
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "held",
        end: atMoment("4"),
        bodies: [placeBody("crane", CRANE), placeBody("post", post, {}, true)],
        statements: [
          ...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)),
          {
            type: "relation", id: "bears", during: spanOf(atMoment("0"), atMoment("4")),
            meet: "frames", a: onBody("post"), b: onBody("crane"),
          },
          release("falls", "1", "2"),
        ],
      },
      (read) => {
        const timed: ITimed = {
          ...read,
          requests: [
            {
              members: freeSpans(read), leaders: new Int32Array(0), readers: new Int32Array(0), from: 1, to: 2,
            },
          ],
        };
        const holder: number = timed.staging.statements.findIndex(
          ({ statement }) => statement.type === "relation",
        );
        const { still } = PIECES[0]!;
        const at = (
          body: number,
          bearer: number,
          [start, end]: readonly [number, number],
          from: readonly number[],
          to: readonly number[],
        ): IAutoMovieResolvedPieces => ({
          body,
          interval: { start, end },
          holder: bearer,
          place: lineCurve("place", start, end, from, to),
          attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }),
          coordinates: body === 0 ? [null, null] : [],
          still: body === 0 ? still : new Float64Array(0),
        });
        // What bears it stands 3 m aside, and the fall is stated in the world.
        const kept = keepHolders(
          timed,
          [
            at(0, holder, [0, 1], [0, 0, 0], [0, 0, 0]),
            at(0, -1, [1, 2], [3, 0, 0], [3, -1, 0]),
            at(0, holder, [2, 4], [0, 0, 0], [0, 0, 0]),
            at(1, -1, [0, 4], [3, 0, 0], [3, 0, 0]),
          ],
          [],
        );
        assert.ok(kept.success);
        const { place } = kept.value.pieces[2]!;
        const [value, rate] = [new Float64Array(3), new Float64Array(3)];
        const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
        readStagedCurve(place!, 2, "right", value, rate);
        near(value[0]!, 0, distance, "it is not moved aside");
        near(value[1]!, -1, distance, "it goes on from where it fell to");
        near(rate[1]!, -1, distance, "it goes on with the speed of the fall");
        readStagedCurve(place!, 4, "left", value, rate);
        near(value[1]!, 0, distance, "it is back at the end");
      },
    );
  });
});

describe("A hold on a cord", (): void => {
  const HANGER: IAutoMovieRig = {
    ...createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] }),
    loose: [
      {
        type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0,
        rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
      },
    ],
    sites: [
      {
        id: "end", material: "surface", surface: { type: "point" },
        on: { type: "loose", id: "line", points: [{ index: 2, weight: 1 }] },
      },
    ],
  };

  test("runs along it as the relation says, and draws its ends together in the stated time", (): void => {
    const timed: ITimed = time(
      [
        {
          type: "relation", id: "winds", during: spanOf(atMoment("0"), atMoment("4")), meet: "frames",
          a: TRIAL_WORLD, b: onBody("post", "end"), closes: 0.5,
          cord: { at: { keys: [{ at: atMoment("0"), value: 1 }, { at: atMoment("4"), value: 0.2 }] } },
        },
      ],
      [placeBody("post", HANGER, {}, true)],
    );
    const { holds } = holdsOfLoose({
      timed,
      interval: LIFE,
      moves: ({ loose }) => loose === 0,
      place: () => TRIAL_ORIGIN,
      kept: [],
      ends: {
        write: () => ({ type: "link", body: -1, link: -2, at: TRIAL_ORIGIN }),
      },
    });
    const [{ hold }] = holds as readonly [(typeof holds)[number]];
    assert.equal(hold.closes, 0.5);
    // The place on a cord has no axes, and the relation asks for no turn.
    assert.equal(hold.rows!.length, 0);
    // The simulation states the moving end in the axes of its second end.
    assert.ok(hold.a.type === "along" && hold.b.type === "link");
    const { at } = hold.a;
    const own: Float64Array = new Float64Array(1);
    for (const [second, metres] of [[0, 1], [4, 0.2]] as const) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, second, second === 0 ? "right" : "left", own);
      near(own[0]!, metres, TRIAL_SETTING.tolerance.distance, `the place at ${second} s`);
    }
  });
});
