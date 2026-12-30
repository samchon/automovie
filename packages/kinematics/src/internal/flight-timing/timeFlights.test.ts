import type {
  IAutoMovieInstantReference,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { countRootReads } from "../test/trial/countRootReads";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { flightsOf } from "./flightsOf";
import { forcesOnFlight } from "./forcesOnFlight";
import { leavingSpeed } from "./leavingSpeed";
import { timeFlights } from "./timeFlights";
import { turnsOfFlight } from "./turnsOfFlight";

type Point = readonly [number, number, number];

const G: number = -TRIAL_SETTING.gravity.y;
const LIFE = { start: 0, end: 6 };
const SITES = [{ id: "top", frame: TRIAL_ORIGIN }];
const BALL: IAutoMovieRig = createBlockRig({ id: "ball", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: SITES });
const HAND: IAutoMovieRig = createBlockRig({ id: "hand", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: SITES });

/** Straight ways between some places at some seconds. */
function way(...knots: readonly (readonly [second: number, place: Point])[]): IAutoMovieStagedCurve {
  return {
    kind: "place", width: 3, times: Float64Array.from(knots, ([second]) => second),
    coefficients: Float64Array.from(knots.slice(1).flatMap(([second, place], piece) => {
      const [start, from] = knots[piece]!;
      return place.flatMap((value, axis) => [from[axis]!, (value - from[axis]!) / (second - start), 0, 0]);
    })),
  };
}
/** A moment that comes a tenth of a second behind another one, as long as nobody asks for more. */
const later = (id: string, after: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({ type: "instant", id, bounds: [{ after, least: 0.1 }] });
const HELD: IAutoMovieStagingStatement = {
  type: "relation", id: "holds", during: spanOf(atMoment("begin"), atMoment("lets")), a: onBody("hand", "top"), b: onBody("ball", "top"), meet: "frames",
};
const at = ([x, y, z]: Point): IAutoMovieVector3 => ({ x, y, z });

/** The seconds that a ball asks for, by the names of the moments between them. */
function ask(props: {
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly ball: IAutoMovieStagedCurve;
  readonly hand?: IAutoMovieStagedCurve;
  readonly velocity?: IAutoMovieVector3;
}): { readonly bounds: readonly (readonly [names: string, bound: IAskedDuration["bound"]])[]; readonly kinds: readonly string[] } {
  const { statements, ball, velocity, hand = standCurve("place", [0, 0, 0], LIFE) } = props;
  const all: readonly IAutoMovieStagingStatement[] = [momentAt("begin", 0), momentAt("lets", 1), ...statements];
  const start = velocity === undefined ? {} : { velocity: { linear: velocity } };
  const staging = { ...TRIAL_SETTING, id: "throws", end: { ...atMoment("begin"), offset: 6 }, bodies: [placeBody("hand", HAND, {}, true), placeBody("ball", BALL, start)], statements: all };
  return withTimed(staging, (timed) => {
    const pieces = [hand, ball].map((place, body) => ({ body, interval: LIFE, holder: -1, place, attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0) }));
    const { value, ...answer } = timeFlights(timed, pieces);
    const nameOf = (moment: number): string => all.find((one, statement) => one.type === "instant" && timed.staging.statements[statement]!.from === moment)?.id ?? `${moment}`;
    return {
      bounds: value.map(({ bound }) => [`${nameOf(bound.from)}-${nameOf(bound.to)}`, bound]),
      kinds: [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].map(({ kind }) => kind),
    };
  });
}

describe("The time of a flight that nobody states", (): void => {
  const { time } = TRIAL_SETTING.tolerance;

  test("two flights read each holder once after finding the open root", (): void => {
    withTimed({
      ...TRIAL_SETTING, id: "free", end: atMoment("end"), bodies: [placeBody("ball", BALL)],
      statements: [momentAt("begin", 0), momentAt("end", 6)],
    }, (timed) => {
      let visits: number = 0;
      const phases = Array.from({ length: 32 }, (_, phase) => ({
        ...timed.schedule.phases[0]!, from: phase, to: phase + 1,
        interval: { start: phase * 6 / 32, end: (phase + 1) * 6 / 32 },
      }));
      const holders = phases.flatMap((_, phase) => phase === 15 ? [] : [{
        ...timed.holders[0]!, phase, get body(): number { ++visits; return 0; },
      }]).reverse();
      const input = { ...timed, schedule: { ...timed.schedule, phases }, holders };
      assert.deepEqual(flightsOf(input, []), []);
      assert.equal(visits, 0);
      assert.deepEqual(flightsOf(input, [{ body: 0, interval: LIFE, by: "rest", holder: -1, depth: 0 }]), [
        { body: 0, phase: 0, from: 0, to: 15, interval: { start: 0, end: 15 * 6 / 32 } },
        { body: 0, phase: 16, from: 16, to: 32, interval: { start: 3, end: 6 } },
      ]);
      assert.equal(visits, 2 * holders.length);
    });
  });

  test.each([64, 128])("two short flights in %d phases share clipped moment names", (count) => {
    withTimed({
      ...TRIAL_SETTING, id: "clipped", end: atMoment("end"), bodies: [placeBody("ball", BALL)],
      statements: [
        momentAt("begin", 0), momentAt("end", count), momentAt("a", 2.25), momentAt("b", 2.75),
        momentAt("c", count - 1.5), momentAt("d", count - 1.25),
        goalOnPlace("leave", atMoment("a"), onBody("ball"), at([1, 0, 0])),
        goalOnPlace("again", atMoment("c"), onBody("ball"), at([2, 0, 0])),
      ],
    }, (timed) => {
      let visits = 0;
      let names = 0;
      const phases = Array.from({ length: count }, (_, phase) => ({
        ...timed.schedule.phases[0]!,
        get interval() { ++visits; return { start: phase, end: phase + 1 }; },
      }));
      const holders = [count - 2, 2].map((phase) => ({ ...timed.holders[0]!, phase }));
      const statements = timed.reads.statements.map((one) => ({
        ...one, get may() { ++names; return one.may; },
      }));
      const input = {
        ...timed, schedule: { ...timed.schedule, phases }, holders,
        reads: { ...timed.reads, statements },
      };
      const section = (start: number, end: number) => ({
        body: 0, interval: { start, end }, by: "rest" as const, holder: -1, depth: 0,
      });
      const { seconds } = timed.schedule;
      const from = (index: number): number => timed.staging.statements[index]!.from;
      assert.deepEqual(flightsOf(input, [section(2.25, 2.75), section(count - 1.5, count - 1.25)]), [
        { body: 0, phase: 2, from: from(6), to: seconds.indexOf(2.75), interval: { start: 2.25, end: 2.75 } },
        { body: 0, phase: count - 2, from: from(7), to: seconds.indexOf(count - 1.25), interval: { start: count - 1.5, end: count - 1.25 } },
      ]);
      // Each search needs at most eight probes, its own phase and the next one.
      // The open-root check also inspects both holders for each section.
      assert.ok(visits <= 2 * (8 + 2 + holders.length), String(visits));
      assert.equal(names, statements.length);
      names = 0;
      assert.deepEqual(flightsOf(input, [section(3, 4)]), []);
      assert.equal(names, 0);
    });
  });

  test.each([true, false])("root preparation follows the free clock (fixed %s)", (fixed): void => {
    const arrives = fixed ? momentAt("arrives", 1) : later("arrives", atMoment("begin"));
    const destination = at([3, 0, 0]);
    withTimed({
      ...TRIAL_SETTING, id: "crossing", end: atMoment("end"),
      bodies: [placeBody("cargo", BALL, { velocity: { linear: at([3, G / 2, 0]) } })],
      statements: [
        momentAt("begin", 0), momentAt("end", 6), arrives,
        goalOnPlace("there", atMoment("arrives"), onBody("cargo"), destination),
      ],
    }, (timed) => {
      const pieces = [{
        body: 0, holder: -1, interval: LIFE, coordinates: [], still: new Float64Array(0),
        place: way([0, [0, 0, 0]], [0.1, [3, 0, 0]], [6, [3, 0, 0]]),
        attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      }];
      const { value, reads, once } = countRootReads(timed, (input) => timeFlights(input, pieces));
      assert.deepEqual(value, timeFlights(timed, pieces));
      assert.ok(value.success);
      assert.equal(value.value.length, fixed ? 0 : 1);
      if (!fixed) near(value.value[0]!.bound.prefers as number, 1, time, "time to the destination");
      assert.ok(once > 0);
      assert.equal(reads, fixed ? 0 : once);
    });
  });

  test("a stated speed tells when it is at the wanted place", (): void => {
    const { bounds, kinds } = ask({
      statements: [later("lands", atMoment("begin")), goalOnPlace("there", atMoment("lands"), onBody("ball"), at([3, 0, 0]))],
      ball: way([0, [0, 0, 0]], [0.1, [3, 0, 0]], [6, [3, 0, 0]]), velocity: at([3, G / 2, 0]),
    });
    assert.deepEqual([bounds.length, kinds], [1, []]);
    near(bounds[0]![1].prefers as number, 1, time, "the seconds up and down again");
  });

  test("from the hand it leaves with the least speed that gets there", (): void => {
    const { bounds } = ask({
      statements: [HELD, later("lands", atMoment("lets")), goalOnPlace("there", atMoment("lands"), onBody("ball"), at([4, 0, 0]))],
      ball: way([0, [0, 0, 0]], [1, [0, 0, 0]], [1.1, [4, 0, 0]], [6, [4, 0, 0]]),
    });
    assert.deepEqual(bounds.map(([names, { least, most }]) => [names, least, most]), [["lets-lands", 0, Infinity]]);
    near(bounds[0]![1].prefers as number, Math.sqrt((2 * 4) / G), time, "at 45 degrees");
  });

  test("a speed that is stated where it is let go counts", (): void => {
    const leaves: IAutoMovieStagingStatement = {
      type: "goal", id: "leaves", when: { type: "moment", at: atMoment("lets") },
      aim: { type: "frame", in: onBody("hand", "top"), frame: onBody("ball", "top"), velocity: { linear: at([8, G / 4, 0]) }, speedTolerance: 0.01 },
    };
    const { bounds } = ask({
      statements: [HELD, leaves, later("lands", atMoment("lets")), goalOnPlace("there", atMoment("lands"), onBody("ball"), at([4, 0, 0]))],
      ball: way([0, [0, 0, 0]], [1, [0, 0, 0]], [1.1, [4, 0, 0]], [6, [4, 0, 0]]),
    });
    near(bounds[0]![1].prefers as number, 0.5, time, "the way at this speed");
  });

  test("a place above both ends is the highest one and tells both times", (): void => {
    const { bounds } = ask({
      statements: [
        HELD, later("tops", atMoment("lets")), later("lands", atMoment("tops")),
        goalOnPlace("high", atMoment("tops"), onBody("ball"), at([1.5, G / 8, 0])), goalOnPlace("there", atMoment("lands"), onBody("ball"), at([3, 0, 0])),
      ],
      ball: way([0, [0, 0, 0]], [1, [0, 0, 0]], [1.1, [1.5, G / 8, 0]], [1.2, [3, 0, 0]], [6, [3, 0, 0]]),
    });
    assert.deepEqual(bounds.map(([names]) => names), ["lets-lands", "lets-tops"]);
    const [[, whole], [, rise]] = bounds as [(typeof bounds)[number], (typeof bounds)[number]];
    [whole.least, whole.most, whole.prefers as number].forEach((seconds) => near(seconds, 1, time, "the whole flight"));
    near(rise.prefers as number, 0.5, time, "the rise");
  });

  test("a place that moves is met where it is by then", (): void => {
    const goal = goalOnPlace("caught", atMoment("lands"), onBody("ball"), at([0, 0, 0]));
    const { bounds } = ask({
      statements: [later("lands", atMoment("begin")), { ...goal, aim: { ...goal.aim, in: onBody("hand") } as typeof goal.aim }],
      hand: way([0, [4, 0, 0]], [6, [10, 0, 0]]), ball: way([0, [0, 0, 0]], [0.1, [4.1, 0, 0]], [6, [4.1, 0, 0]]), velocity: at([5, G / 2, 0]),
    });
    near(bounds[0]![1].prefers as number, 1, time, "the hand goes on by a metre in a second");
  });

  test("nothing is asked where the seconds are stated or nothing tells them", (): void => {
    const there = goalOnPlace("there", atMoment("lands"), onBody("ball"), at([4, 0, 0]));
    const ball = way([0, [0, 0, 0]], [1, [0, 0, 0]], [2, [4, 0, 0]], [6, [4, 0, 0]]);
    assert.deepEqual(ask({ statements: [HELD, momentAt("lands", 2), there], ball }).bounds, []);
    // Both places are still the same one as far as the movement is known.
    assert.deepEqual(ask({ statements: [HELD, later("lands", atMoment("lets")), there], ball: standCurve("place", [0, 0, 0], LIFE) }).bounds, []);
  });

  test("leavingSpeed skips placeStarts without a start and scans only statements touching the flying body", (): void => {
    const bystanders = Array.from({ length: 10 }, (_, i) => placeBody(`bystander${i}`, BALL));
    const noise: IAutoMovieStagingStatement[] = Array.from({ length: 20 }, (_, i) =>
      goalOnPlace(`noise${i}`, atMoment("lets"), onBody(`bystander${i % 10}`), at([i + 1, 0, 0])),
    );
    withTimed({
      ...TRIAL_SETTING, id: "leaving-indexed", end: atMoment("end"),
      bodies: [placeBody("ball", BALL), ...bystanders],
      statements: [momentAt("begin", 0), momentAt("lets", 1), momentAt("end", 6), ...noise],
    }, (timed) => {
      let startsCalls: number = 0;
      let statementReads: number = 0;
      const instrumented = {
        ...timed,
        passes: {
          ...timed.passes,
          startsOf: () => {
            ++startsCalls;
            throw new Error("placeStarts should not be called when start is null");
          },
        },
        staging: {
          ...timed.staging,
          bodies: timed.staging.bodies.map((one, index) => (index === 0 ? { ...one, start: null } : one)),
          statements: timed.staging.statements.map((one) => new Proxy(one, {
            get(target, prop, receiver) {
              if (prop === "statement") ++statementReads;
              return Reflect.get(target, prop, receiver);
            },
          })),
        },
      };
      const pieces = timed.staging.bodies.map((_, body) => ({
        body, interval: LIFE, holder: -1,
        place: standCurve("place", [0, 0, 0], LIFE),
        attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
        coordinates: [], still: new Float64Array(0),
      }));
      const result = leavingSpeed(instrumented, pieces, { body: 0, phase: 0, from: 0, to: 1, interval: { start: 0, end: 6 } }, at([0, 0, 0]));
      assert.ok(result.success);
      assert.deepEqual(result.value, { linear: null, angular: null });
      assert.equal(startsCalls, 0);
      assert.equal(statementReads, 0);
    });
  });

  test("turnsOfFlight poses only needed bodies instead of all bystanders in the staging", (): void => {
    const bystanders = Array.from({ length: 12 }, (_, i) => placeBody(`crowd${i}`, BALL));
    withTimed({
      ...TRIAL_SETTING, id: "flight-turns", end: atMoment("end"),
      bodies: [placeBody("ball", BALL), ...bystanders],
      statements: [
        momentAt("begin", 0), momentAt("mid", 1), momentAt("end", 2),
        {
          type: "goal", id: "spin", when: { type: "moment", at: atMoment("mid") },
          aim: { type: "frame", in: { type: "world" }, frame: onBody("ball"), turns: { axis: { x: 0, y: 1, z: 0 }, count: 1 } },
        },
      ],
    }, (timed) => {
      const posedBodies = new Set<number>();
      const pieces = timed.staging.bodies.map((_, body) => new Proxy({
        body, interval: { start: 0, end: 2 }, holder: -1,
        place: standCurve("place", [0, 0, 0], { start: 0, end: 2 }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 2 }),
        coordinates: [], still: new Float64Array(0),
      }, {
        get(target, prop, receiver) {
          if (prop === "place" || prop === "attitude") posedBodies.add(body);
          return Reflect.get(target, prop, receiver);
        },
      }));
      let unrelated = 0;
      let selected = 0;
      const statements = timed.staging.statements.map((row) => ({
        ...row,
        get frames() {
          if (row.statement.id === "spin") ++selected;
          else ++unrelated;
          return row.frames;
        },
      }));
      const input = { ...timed, staging: { ...timed.staging, statements } };
      assert.deepEqual(turnsOfFlight(input, { pieces }, 0, { start: 1, end: 2 }), { success: true, value: null });
      assert.equal(selected, 0);
      const { value: result, reads, once } = countRootReads(input, (asked) =>
        turnsOfFlight(asked, { pieces }, 0, { start: 0, end: 2 }));
      assert.ok(once > 0 && reads <= once, JSON.stringify({ reads, once }));
      assert.ok(result.success);
      assert.deepEqual(result.value, { axis: { x: 0, y: 1, z: 0 }, count: 1 });
      assert.deepEqual([...posedBodies], [0]);
      assert.equal(unrelated, 0);
      assert.ok(selected > 0);
    });
  });

  test("forcesOnFlight tracks only links referenced by active laws", (): void => {
    const chainLinks = Array.from({ length: 8 }, (_, i) => ({
      id: `link${i}`,
      mass: { mass: 1, centre: TRIAL_ORIGIN.position, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: TRIAL_ORIGIN.position },
      solids: [],
    }));
    const chainJoints = Array.from({ length: 7 }, (_, i) => ({
      id: `j${i}`, parent: `link${i}`, child: `link${i + 1}`, frame: TRIAL_ORIGIN,
      motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, speed: 90, acceleration: 180 }] },
    }));
    const chainRig: IAutoMovieRig = {
      type: "rig", id: "chain",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: chainLinks, joints: chainJoints, sites: [],
    };
    withTimed({
      ...TRIAL_SETTING, id: "flight-force-links", end: atMoment("end"),
      bodies: [placeBody("chain", chainRig)],
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        {
          type: "influence", id: "push", when: spanOf(atMoment("begin"), atMoment("end")),
          law: { type: "force", at: onBody("chain", "link2"), in: { type: "world" }, force: { x: 1, y: 0, z: 0 } },
        },
      ],
    }, (timed) => {
      let maxLinksSwept: number = 0;
      const instrumented = {
        ...timed,
        passes: {
          ...timed.passes,
          sweepTree: (props: Parameters<typeof timed.passes.sweepTree>[0]) => {
            maxLinksSwept = Math.max(maxLinksSwept, props.want.links?.length ?? 0);
            return timed.passes.sweepTree(props);
          },
        },
      };
      const pieces = [{
        body: 0, interval: { start: 0, end: 2 }, holder: -1,
        place: standCurve("place", [0, 0, 0], { start: 0, end: 2 }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 2 }),
        coordinates: Array.from({ length: 7 }, () => standCurve("scalar", [0], { start: 0, end: 2 })),
        still: new Float64Array(7),
      }];
      const reader = forcesOnFlight({
        timed: instrumented,
        pieces,
        flight: { body: 0, phase: 0, from: 0, to: 1, interval: { start: 0, end: 2 } },
        root: TRIAL_ORIGIN,
        centre: TRIAL_ORIGIN.position,
        carried: [],
        tell: () => {},
      });
      assert.ok(reader !== null);
      // Only link2 (plus root link0 for the base frame) is swept, not all 8 links.
      assert.ok(maxLinksSwept <= 2, `expected <= 2 links swept, got ${maxLinksSwept}`);
    });
  });
});
