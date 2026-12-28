import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieResolvedStaging, IAutoMovieRig, IAutoMovieStagingMeeting } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { viewPieces } from "../motion-measuring/viewPieces";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";

/** One body, the parts of it that keep apart, and the way its joints move. */
interface ISubject {
  readonly rig: IAutoMovieRig;
  readonly pairs: readonly (readonly [readonly string[], readonly string[]])[];
  readonly values: Readonly<Record<string, readonly number[]>>;
}

const END: number = 2;

/** Limbs that swing past each other once to and fro, and a shovel that turns and digs. */
const SUBJECTS: Readonly<Record<string, ISubject>> = {
  "two legs": {
    rig: TWO_LEGGED_RIG,
    pairs: [[["left-thigh", "left-shank", "left-foot"], ["right-thigh", "right-shank", "right-foot"]]],
    values: {
      "left-thigh.x": [-30, 120, -60], "right-thigh.x": [30, -120, 60],
      "left-shank": [10, 80, -40], "right-shank": [50, -80, 40],
    },
  },
  "four legs": {
    rig: FOUR_LEGGED_RIG,
    pairs: [
      [["fore-left-upper", "fore-left-lower"], ["hind-left-upper", "hind-left-lower"]],
      [["fore-left-upper", "fore-left-lower"], ["fore-right-upper", "fore-right-lower"]],
    ],
    values: {
      "fore-left-upper.swing": [-20, 80, -40], "hind-left-upper.swing": [20, -80, 40],
      "fore-right-upper.swing": [20, -80, 40], "fore-left-lower": [10, 60, -30],
    },
  },
  "a machine": {
    rig: EXCAVATOR_RIG,
    pairs: [[["base", "house"], ["stick", "bucket"]]],
    values: { slew: [0, 30], boom: [-20, 10], stick: [70, 15], bucket: [30, 20] },
  },
};

/** The same body with other names for all links and whatever is called like them. */
function renamed({ rig, pairs, values }: ISubject): ISubject {
  const ids: ReadonlySet<string> = new Set(rig.links.map(({ id }) => id));
  const nameOf = (name: string): string => ids.has(name.split(".")[0]!) ? `part-${name}` : name;
  return {
    rig: JSON.parse(JSON.stringify(rig), (_, value: unknown) => typeof value === "string" ? nameOf(value) : value) as IAutoMovieRig,
    pairs: pairs.map(([a, b]) => [a.map(nameOf), b.map(nameOf)] as const),
    values: Object.fromEntries(Object.entries(values).map(([name, value]) => [nameOf(name), value])),
  };
}

/**
 * Measure what a body keeps between its own parts while all of it travels.
 *
 * @param speed Metres per second along z.
 * @param post Where another body stands beside the way, metres along x, or nowhere.
 * @returns What was found, and how often the body was placed for it.
 */
function measure({ rig, pairs, values }: ISubject, speed: number, { post, reversed = false }: {
  readonly post?: number;
  readonly reversed?: boolean;
} = {}): {
  readonly poses: number;
  readonly own: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
  readonly other: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
} {
  const during: IAutoMovieStagingMeeting["during"] = { type: "interval", from: { type: "instant", id: "start" }, to: null };
  const side = (parts: readonly string[]): IAutoMovieStagingMeeting["a"] =>
    ({ bodies: ["one"], only: parts.map((part) => ({ body: "one", part })) });
  const meetings = pairs.map(([a, b], index): IAutoMovieStagingMeeting => ({
    type: "meeting", id: `keeps-${index}`, during, a: side(a), b: side(b), law: { type: "clear", margin: 0.02 },
  }));
  const { staging: played, schedule, motion } = playStated({
    end: END, tolerance: { distance: 0.005, angle: 0.5, time: 0.001 },
    ...(post === undefined ? {} : { clearance: { margin: 0.02 } }),
    bodies: [
      { id: "one", rig, place: [0, 0, [0, speed]], values },
      ...(post === undefined ? [] : [{ id: "post", rig: TWO_LEGGED_RIG, fixed: true, place: [post, 0, 4] }]),
    ],
    statements: reversed ? meetings.reverse() : meetings,
  });
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: played.bodies.map((body) => body.rig) }));
  // Whoever places a link asks once where its joint sits on the link before it.
  const placed: number[] = [];
  const [first, ...others] = played.bodies;
  const { rig: own } = first!;
  const joints = own.rig.joints!.map((joint, index) => {
    placed.push(0);
    return { ...joint, get frame() { ++placed[index]!; return joint.frame; } };
  });
  const counted: IAutoMovieResolvedRig = { ...own, rig: { ...own.rig, joints } };
  const staging: IAutoMovieResolvedStaging = { ...played, bodies: [{ ...first!, rig: counted }, ...others] };
  AutoMovieKinematicsTreeSweep.sweep({
    rig: counted, want: {},
    pose: {
      body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      values: new Float64Array(counted.coordinates.length), velocity: null, rates: null,
    },
  });
  assert.deepEqual(placed, joints.map(() => 1));
  placed.fill(0);
  const measured = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
    staging, schedule, pieces: viewPieces(staging, motion), prepared,
    moving: [{ body: 0, interval: motion.interval }], later: [], last: null,
  }));
  const isOwn = ({ clearance: { a, b } }: AutoMovieKinematicsClearanceMeasuring.IMeasured): boolean => a.body === b.body;
  return { poses: Math.max(...placed), own: measured.filter(isOwn), other: measured.filter((one) => !isOwn(one)) };
}

/** Which links keep what, whatever statement asks for it. */
const answersOf = (measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]): readonly string[] =>
  measured.map(({ clearance: { a, answer, b } }) => `${a.link} ${b.link} ${answer}`).sort();

describe.each(Object.entries(SUBJECTS))("the parts of %s on their common carrier", (_, subject): void => {
  test("are proven in as many poses however fast it travels, and in fewer than a film shows", (): void => {
    const [still, moved] = [measure(subject, 0), measure(subject, 4)];
    assert.ok(still.poses > 0);
    assert.equal(moved.poses, still.poses);
    assert.deepEqual(answersOf(moved.own), answersOf(still.own));
    assert.ok(still.poses < END / AutoMovieGeometryMotionSampling.FRAME_STEP);
  });

  test("keep their answers and their poses under other names and in another order", (): void => {
    const [one, other] = [measure(subject, 4), measure(renamed(subject), 4, { reversed: true })];
    assert.equal(other.poses, one.poses);
    assert.deepEqual(answersOf(other.own), answersOf(one.own));
  });

  test("keep their answers beside a body that stands in the way, which itself is found", (): void => {
    const [near, far] = [measure(subject, 4, { post: 0 }), measure(subject, 4, { post: 50 })];
    assert.deepEqual(near.own, far.own);
    assert.ok(near.other.some(({ clearance }) => clearance.answer === "below"));
    assert.ok(far.other.every(({ clearance }) => clearance.answer === "clear"));
  });
});
