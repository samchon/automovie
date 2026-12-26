import type {
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingRelation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { foldAll } from "../leg-solving/foldAll";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { liftOverEdges } from "./liftOverEdges";
import { openForLift } from "./openForLift";

const OPEN = { type: "open" } as const;
const TOLERANCE: number = TRIAL_SETTING.tolerance.distance;

/** A gantry: a pad that slides along Z and up and down below a fixed beam. */
const gantry = (most: number): IAutoMovieRig => ({
  type: "rig", id: "gantry",
  links: [{ id: "beam", mass: null, solids: [] }, { id: "pad", mass: null, solids: [] }],
  joints: [{
    id: "slide", parent: "beam", child: "pad", frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [
        { id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -5, most: 5 }, rest: 0 },
        { id: "up", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -1, most }, rest: 0 },
      ],
    },
  }],
  sites: [{
    id: "face", on: { type: "link", id: "pad", frame: { position: TRIAL_ORIGIN.position, rotation: turnBy("z", 180) } }, surface: { type: "point" },
  }],
});

interface IStage {
  readonly clear: number;

  /** Metres that the pad goes between both contacts. */
  readonly way: number;

  /** Metres that the base lifts the pad half way. */
  readonly own?: number;

  /** The end of the range of the upright slide, metres. */
  readonly most?: number;

  /** Whether the pad comes down again. */
  readonly lands?: boolean;

  /** Clearance at the end of the first contact, defaults to `clear`. */
  readonly firstClear?: number;

  /** Named moment where the approach to the second contact begins. */
  readonly approachFrom?: string;

  /** What the pad touches. The ground if it is absent. */
  readonly on?: { readonly body: IAutoMovieStagingBody; readonly site: string };
}

/** A cord along X at the height of the ground, with a spot in its middle, on a post that stands turned about X. */
const lineOf = (turn: number): NonNullable<IStage["on"]> => ({
  site: "spot",
  body: placeBody("line", {
    type: "rig", id: "line", materials: [{ id: "stuff" }], links: [{ id: "post", mass: null, solids: [] }],
    loose: [{
      type: "cord", id: "cord", material: "stuff", fixed: [{ link: "post", points: Uint32Array.of(0, 2) }], closed: false, radius: 0.01,
      density: 0.2, stretch: null, bend: 0, twist: 0, rest: Float64Array.of(-1, 0, 0, 0, 0, 0, 1, 0, 0),
    }],
    sites: [{ id: "spot", on: { type: "loose", id: "cord", points: [{ index: 1, weight: 1 }] }, surface: { type: "point" } }],
  }, { place: { position: TRIAL_ORIGIN.position, rotation: turnBy("x", turn) } }, true),
});

/** The pad lies on the ground until 1 s and again from 3 s on. A base leads it there. */
const stage = ({ clear, way, own = 0, most = 1, lands = true, firstClear = clear, approachFrom, on = { body: placeGround(), site: "floor" } }: IStage): IAutoMovieStaging => {
  const contact = (id: string, from: string, to: string, z: number) =>
    meetAt(id, spanOf(atMoment(from), atMoment(to)), {
      type: "offset", from: onBody(on.body.id, on.site), by: { position: { x: 0, y: 0, z }, rotation: TRIAL_ORIGIN.rotation },
    }, onBody("gantry", "face"), {
      hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      begin: {
        over: 0,
        clear: id === "first" ? firstClear : clear,
        ...(id === "second" && approachFrom !== undefined ? { approach: { from: atMoment(approachFrom) } } : {}),
      },
      end: { over: 0, clear: id === "first" ? firstClear : clear },
    });
  const key = (at: string, along: number, up: number) =>
    ({ at: atMoment(at), values: [{ of: "slide", axis: "along", value: along }, { of: "slide", axis: "up", value: up }] });
  return {
    ...TRIAL_SETTING, id: "lifts", end: atMoment("end"),
    bodies: [on.body, placeBody("gantry", gantry(most), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("leaves", 1), momentAt("half", 2), momentAt("lands", 3), momentAt("end", 4),
      baseOf("goes", "gantry", spanOf(atMoment("begin"), atMoment("end")), [
        key("begin", 0, 0), key("leaves", 0, 0), key("half", way / 2, own), key("lands", way, 0), key("end", way, 0),
      ]),
      contact("first", "begin", "leaves", 0),
      ...(lands ? [contact("second", "lands", "end", way)] : []),
    ],
  };
};

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

interface ILifted {
  readonly laid: ReturnType<typeof liftOverEdges>;
  readonly before: (second: number) => IMoving;
  readonly after: (second: number) => IMoving;
}

const lift = <Value>(props: IStage, work: (lifted: ILifted) => Value): Value =>
  withTimed(stage(props), (timed: ITimed) => {
    const movement: Pick<IMovement, "pieces" | "runs"> = valueOf(layBase(timed));
    const body: number = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
    const laid = liftOverEdges(timed, movement, step);
    const lifted = valueOf(foldAll(timed.passes, movement.pieces, laid.value, timed.staging.staging.tolerance));
    const face = timed.staging.statements.find(({ statement }) => statement.type === "relation")!.frames[1]!;
    const read = (pieces: IMovement["pieces"]) => (second: number): IMoving => valueOf(frameMotion(timed, pieces, [face], second, "left"))[0]!;
    return work({ laid, before: read(movement.pieces), after: read(lifted) });
  });

describe("The way that keeps clear of a surface just outside a contact", (): void => {
  for (const [clear, way] of [[0.03, 0.6], [0.2, 1.5]] as const)
    test(`it is ${clear} m high from a quarter of the time after one contact to a quarter before the other`, (): void => {
      lift({ clear, way }, ({ laid, before, after }) => {
        assert.ok(laid.success);
        for (let look: number = 0; look <= 200; ++look) {
          const at: number = 1 + look / 100;
          const there: IMoving = after(at);
          near(there.at.position.z, before(at).at.position.z, 1e-6, `the way along at ${at} s`);
          if (at < 1.5 || at > 2.5) continue;
          assert.ok(there.at.position.y >= clear - TOLERANCE, `${there.at.position.y} m at ${at} s`);
        }
      });
    });

  test("both contacts keep their places and speeds, and nothing outside of the gap moves", (): void => {
    lift({ clear: 0.1, way: 1 }, ({ before, after }) => {
      for (const second of [0.5, 1, 3, 3.5]) {
        const [one, other] = [before(second), after(second)];
        near(other.at.position.y, one.at.position.y, 1e-6, `height at ${second} s`);
        near(other.velocity.linear.y, one.velocity.linear.y, 1e-6, `speed at ${second} s`);
      }
    });
  });

  test("one that is lifted on the spot is highest in the middle", (): void => {
    lift({ clear: 0.1, way: 0 }, ({ after }) => {
      near(after(2).at.position.y, 0.1, TOLERANCE, "the middle");
      near(after(2).velocity.linear.y, 0, 1e-6, "its speed there");
      near(after(1.25).at.position.y, 0.05, TOLERANCE, "half of the way up");
    });
  });

  test("one that nothing decides behind the contact stays lifted", (): void => {
    lift({ clear: 0.1, way: 0, lands: false }, ({ after }) => {
      for (const second of [2.6, 3, 4]) near(after(second).at.position.y, 0.1, TOLERANCE, `height at ${second} s`);
    });
  });

  test("over a place on a loose part it is lifted from where the contact has that place", (): void => {
    lift({ clear: 0.1, way: 0, on: lineOf(0) }, ({ laid, after }) => {
      assert.ok(laid.success);
      assert.ok(laid.value.length > 0, JSON.stringify(laid.warnings));
      near(after(2).at.position.y, 0.1, TOLERANCE, "the middle");
      near(after(1).at.position.y, 0, 1e-6, "the contact");
    });
    // The contact leaves every turn open, so the normal is the one of the part itself.
    lift({ clear: 0.1, way: 0, on: lineOf(60) }, ({ laid, after }) => {
      assert.ok(laid.success);
      const { y, z } = after(2).at.position;
      near(y / 2 + (z * Math.sqrt(3)) / 2, 0.1, TOLERANCE, "along its normal");
      near(z / 2 - (y * Math.sqrt(3)) / 2, 0, TOLERANCE, "beside it");
    });
  });

  test("a way that is high enough gets nothing", (): void => {
    // It has gone 0.1 m along only half way, where its base has it at 0.9 m.
    lift({ clear: 0.1, way: 0.2, own: 0.9 }, ({ laid }) => assert.deepEqual(laid, { success: true, value: [] }));
  });

  test("what a range forbids is played as high as it goes, and the rest is told at both contacts", (): void => {
    lift({ clear: 0.3, way: 1, most: 0.1 }, ({ laid, after }) => {
      assert.ok(!laid.success);
      const missed = laid.errors.filter(({ kind }) => kind === "missed");
      assert.deepEqual(missed.map(({ segments }) => segments.slice(2)), [["end", "clear"], ["begin", "clear"]]);
      for (const { value } of missed) near(value as number, 0.2, TOLERANCE, "missing");
      near(after(2).at.position.y, 0.1, TOLERANCE, "height");
    });
  });

  test("begin clearance stays inside the contact's approach window", (): void => {
    lift({ clear: 0.1, way: 1, firstClear: 0, approachFrom: "half" }, ({ before, after }) => {
      near(after(1.5).at.position.y, before(1.5).at.position.y, 1e-6, "before approach starts");
      assert.ok(after(2.75).at.position.y >= 0.1 - TOLERANCE, `lifted inside approach: ${after(2.75).at.position.y}`);
      near(after(3).at.position.y, before(3).at.position.y, 1e-6, "at landing");
    });
  });

  test("a direct branch lifts against a load carried by its sibling in either declaration order", (): void => {
    const chain: IAutoMovieRig = createReachRig("fork", ["x", "x", "x", "x"], 1, 0);
    const fork: IAutoMovieStagingBody = placeBody("fork", {
      ...chain,
      joints: chain.joints!.map((joint, index) => index < 2 ? joint : { ...joint, parent: "h0Link" }),
    }, {}, true);
    const load: IAutoMovieStagingBody = placeBody("load", createBlockRig({
      id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 0.5, sites: [],
    }));
    const contact = (id: string, link: string, from: string, to: string): IAutoMovieStagingRelation => ({
      type: "relation", id, meet: "frames", during: spanOf(atMoment(from), atMoment(to)),
      a: onBody("load"),
      b: { type: "offset", from: onBody("fork", link), by: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } },
    });
    for (const held of [true, false]) {
      const carry: IAutoMovieStagingRelation = contact("carry", "h1Link", "begin", held ? "end" : "free");
      const lift: IAutoMovieStagingRelation = { ...contact("lift", "h2Link", "meet", "end"), begin: { over: 0, clear: 0.05 } };
      for (const bodies of [[fork, load], [load, fork]])
        for (const contacts of [[carry, lift], [lift, carry]])
          withTimed({
            ...TRIAL_SETTING, id: "relay", end: atMoment("end"), bodies,
            statements: [
              momentAt("begin", 0), momentAt("free", 0.25), momentAt("meet", 1), momentAt("end", 2),
              ...contacts,
              goalOnValue({
                id: "level", at: atMoment("begin", 0.5), body: "fork", of: "h0", axis: "turn", value: 0, spread: 0,
              }),
            ],
          }, (timed: ITimed): void => {
            const { staging } = timed;
            const body: number = staging.bodies.findIndex(({ id }) => id === "fork");
            const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
            const base = valueOf(layBase(timed));
            const start: IMovement = { ...base, led: [], corrections: [], masses: [] };
            const movement: IMovement = valueOf(firstWay(timed, start, step));
            const index: number = staging.statements.findIndex(({ statement }) => statement.type === "relation" && statement.id === "lift");
            const axesAt = (second: number): readonly string[] => {
              const { moved } = openForLift(timed, movement.pieces, index, second);
              const opened = moved.find((one) => one.body === body)!;
              return Array.from(opened.coordinates, (axis) => staging.bodies[body]!.rig.coordinates[axis]!.of);
            };
            assert.deepEqual(axesAt(0.5), ["h0", "h2"], "the independent goal keeps the shared hinge open");
            assert.deepEqual(axesAt(0.75), held ? ["h2"] : ["h0", "h2"]);
            const corrections = valueOf(liftOverEdges(timed, held ? movement : base, step));
            const played = valueOf(playMovement(timed, { ...movement, corrections }));
            const gap = (second: number): number => {
              const [a, b] = valueOf(frameMotion(timed, played.pieces, staging.statements[index]!.frames, second, "left"));
              return relativeMotion(a!, b!).place.values[1]!;
            };
            near(gap(0.75), 0.05, TOLERANCE, "height above the load");
            near(gap(1), 0, 1e-6, "return to contact");
          });
    }
  });
});
