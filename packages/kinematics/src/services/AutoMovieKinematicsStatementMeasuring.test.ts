import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { holdRest } from "../internal/contact-resting/holdRest";
import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawChain } from "../internal/test/drawChain";
import { drawRig } from "../internal/test/drawRig";
import { drawWheel } from "../internal/test/drawWheel";
import { movingTrack } from "../internal/test/movingTrack";
import { nudgePose } from "../internal/test/nudgePose";
import { prepareSolids } from "../internal/test/prepareSolids";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stateBodies } from "../internal/test/stateBodies";
import { measureMotion } from "../internal/motion-measuring/measureMotion";
import { measureStatement } from "../internal/statement-measuring/measureStatement";
import type { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("A statement on a pose", (): void => {
  const measure = (
    declared: IAutoMovieStaging, id: string, lift: number, moved: readonly Omit<AutoMovieKinematicsStatementMeasuring.IMoved, "statement">[] = [],
  ): AutoMovieKinematicsStatementMeasuring.IMeasured => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    // Where a contact comes to rest is chosen before a pose is asked, and then it is held.
    const staging: IAutoMovieResolvedStaging = {
      ...read,
      statements: read.statements.map((one) => {
        if (one.statement.type !== "relation" || one.statement.hold === undefined) return one;
        const hold = Object.fromEntries(Object.entries(one.statement.hold).map(([name, direction]) => [name, direction.type === "rested" ? { type: "held" as const, value: 0 } : direction]));
        return { ...one, statement: { ...one.statement, hold } };
      }),
    };
    const statement: number = staging.statements.findIndex((one) => one.address.path.at(-1) === id);
    const unknowns = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })).statements[statement]?.unknowns ?? [];
    const pose: IAutoMovieResolvedPose = {
      bodies: staging.bodies.map((body, index) => {
        const start = declared.bodies[index]?.start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        const root = index === 1 ? { ...start, position: { ...start.position, y: start.position.y + lift } } : start;
        return { body: index, root, values: Float64Array.from(body.rig.coordinates, (one) => one.rest), velocity: null, rates: null };
      }),
    };
    return acceptStaged(AutoMovieKinematicsStatementMeasuring.measure({
      staging, statement, pose, second: 0, side: "right", seconds: new Float64Array(staging.moments.length), kept: [], ways: [], bases: null, unknowns,
      moved: moved.map((one) => ({ ...one, statement })), solids: null,
    }));
  };

  test("a contact is off by the height that was added", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, id: string])[] = [
      [PERSON_LIFTS_STAGING, "left-stands"], [HORSE_TROTS_STAGING, "fore-left-bears"], [EXCAVATOR_DIGS_STAGING, "left-bears"],
    ];
    for (const [declared, id] of cases) {
      const [low, high] = [measure(declared, id, 0), measure(declared, id, 0.25)].map((one) => one.rows.find((row) => row.part === "y"));
      assert.ok(low && high);
      assert.equal(high.unit, "m");
      assert.ok(Math.abs(high.value - low.value - 0.25) < 1e-9);
    }
  });

  test("a frame that an addition moves is off by what it adds", (): void => {
    const sway: IAutoMovieStagingAddition = {
      type: "addition", id: "sways", ramp: 0, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0.25 }] },
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      on: [{ type: "frame", frame: { type: "body", body: "horse" }, in: { type: "world" }, move: { x: 0, y: 0.1, z: 0 } }],
    };
    const place = HORSE_TROTS_STAGING.bodies[1]?.start?.place;
    assert.ok(place);
    const at = { ...place, position: { ...place.position, y: place.position.y + 0.1 } };
    const { rows } = measure(
      { ...HORSE_TROTS_STAGING, statements: [...HORSE_TROTS_STAGING.statements, sway] }, "sways", 0, [{ target: 0, at, velocity: null, shift: true, turn: false }],
    );
    assert.equal(rows.length, 3);
    const upward = rows.find((row) => row.part === "y");
    assert.ok(upward && Math.abs(upward.least - upward.value - 0.1) < 1e-9);
  });

  test("the derivative agrees with the difference", (): void => {
    const [base, moved] = [measure(HORSE_TROTS_STAGING, "fore-left-bears", 0), measure(HORSE_TROTS_STAGING, "fore-left-bears", 1e-4)];
    const row: number = base.rows.findIndex((one) => one.part === "y");
    const width: number = base.derivative.length / base.rows.length;
    // The horse is the only body whose root is read and may move; its second shift is upward.
    const columns = Array.from({ length: width }, (_, column) => base.derivative[row * width + column] ?? 0);
    const slope: number = ((moved.rows[row]?.value ?? 0) - (base.rows[row]?.value ?? 0)) / 1e-4;
    assert.ok(columns.some((value) => Math.abs(value - slope) < 1e-6));
  });

  const at = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });
  const { fromAxisAngleVector, normalize } = AutoMovieGeometryQuaternion;
  const { scale } = AutoMovieGeometryVector3;
  const degrees = (x: number, y: number, z: number): IAutoMovieRigidTransform["rotation"] => fromAxisAngleVector(scale({ x, y, z }, Math.PI / 180));
  const place = (x: number, y: number, z: number, rotation: IAutoMovieRigidTransform["rotation"] = degrees(0, 0, 0)): IAutoMovieRigidTransform => ({ position: { x, y, z }, rotation });
  const frame = (body: string, name?: string): IAutoMovieFrameReference => ({ type: "body", body, ...(name === undefined ? {} : { frame: name }) });
  const WORLD: IAutoMovieFrameReference = { type: "world" };
  const from: IAutoMovieStagingRelation["during"] = { type: "interval", from: at("start"), to: null };

  /** The frame `of` shall stand in the frame `around` as `hold` says. */
  const wish = (around: IAutoMovieFrameReference, of: IAutoMovieFrameReference, hold: NonNullable<Extract<IAutoMovieStagingGoal["aim"], { type: "frame" }>["hold"]> = {}, id: string = "asked"): IAutoMovieStagingStatement =>
    ({ type: "goal", id, when: { type: "moment", at: at("start") }, aim: { type: "frame", in: around, frame: of, hold } });
  const wishFor = (measured: IAutoMovieStagingMeasure, within: { readonly least?: number; readonly most?: number } = { least: 0, most: 0 }, tolerance?: number): IAutoMovieStagingStatement =>
    ({ type: "goal", id: "asked", when: { type: "moment", at: at("start") }, aim: { type: "measure", measure: measured, within, ...(tolerance === undefined ? {} : { tolerance }) } });
  const relate = (a: IAutoMovieFrameReference, b: IAutoMovieFrameReference, more: Partial<IAutoMovieStagingRelation> = {}): IAutoMovieStagingStatement =>
    ({ type: "relation", id: "asked", during: from, a, b, meet: "frames", hold: {}, ...more });

  const ask = (stated: stateBodies.IStated, more: Partial<AutoMovieKinematicsStatementMeasuring.IProps> = {}, id: string = "asked") =>
    AutoMovieKinematicsStatementMeasuring.measure({
      staging: stated.staging, statement: stated.numbers.get(id)!, pose: stated.pose, second: 0, side: "right", seconds: stated.seconds,
      kept: [], ways: [], moved: [], solids: null, bases: null, unknowns: [], ...more,
    });
  const valueOf = ({ rows }: AutoMovieKinematicsStatementMeasuring.IMeasured, part: string): number => rows.find((row) => row.part === part)!.value;
  const near = (value: number, wanted: number, error: number, name: string = ""): void => assert.ok(Math.abs(value - wanted) <= error, `${name}: ${value} in place of ${wanted}`);

  /** A box of 0.6 by 0.2 by 0.4 metres with a flat face below and one above. */
  const BLOCK: IAutoMovieRig = {
    type: "rig", id: "block", materials: [{ id: "steel", friction: 0.4 }],
    links: [{ id: "block", mass: null, solids: [{ kind: "box", id: "box", material: "steel", halfExtents: { x: 0.3, y: 0.1, z: 0.2 }, transform: place(0, 0, 0) }] }],
    sites: [["under", -0.1, 180], ["above", 0.1, 0]].map(([id, y, turn]) => ({
      id: String(id), on: { type: "link", id: "block", frame: place(0, Number(y), 0, degrees(Number(turn), 0, 0)) }, material: "steel",
      surface: { type: "patch", outline: [{ x: -0.3, z: -0.2 }, { x: 0.3, z: -0.2 }, { x: 0.3, z: 0.2 }, { x: -0.3, z: 0.2 }] },
    })),
  };
  const BALL: IAutoMovieRig = {
    type: "rig", id: "ball", materials: [{ id: "steel", friction: 0.4 }],
    links: [{ id: "ball", mass: null, solids: [{ kind: "sphere", id: "round", material: "steel", radius: 0.15, transform: place(0, 0, 0) }] }],
    sites: [{ id: "skin", on: { type: "link", id: "ball", frame: place(0, 0, 0) }, material: "steel", surface: { type: "solid", solid: "round" } }],
  };
  /** A drum of 0.4 metres along its axis with a radius of 0.1. */
  const DRUM: IAutoMovieRig = {
    type: "rig", id: "drum", materials: [{ id: "steel", friction: 0.4 }],
    links: [{ id: "drum", mass: null, solids: [{ kind: "cylinder", id: "round", material: "steel", radius: 0.1, halfLength: 0.2, transform: place(0.05, 0, 0, degrees(0, 0, 90)) }] }],
    sites: [{ id: "tread", on: { type: "link", id: "drum", frame: place(0, 0, 0) }, material: "steel", surface: { type: "solid", solid: "round" } }],
  };
  const ARM: IAutoMovieRig = drawChain("arm", [
    { length: 0.5 }, { length: 0.4, direction: { x: 0, y: 0, z: 1 } },
    { length: 0.3, direction: { x: 0, y: 1, z: 0 }, solids: [{ kind: "box", id: "plate", material: "steel", halfExtents: { x: 0.05, y: 0.15, z: 0.08 }, transform: place(0, 0.15, 0) }] },
  ]);
  /** A tree with a ball and a slide, a chain, a tilted box and a sphere, all turned and none at rest. */
  const mixed = (statement: IAutoMovieStagingStatement): stateBodies.IStated => stateBodies({
    statements: [statement], instants: { start: 0, touch: 0.5, leave: 0.8, last: 1 },
    bodies: [
      { rig: GROUND_RIG, fixed: true },
      {
        rig: BALL_AND_SLIDE_RIG, place: place(0, 1, 0.2, degrees(10, 25, -8)),
        values: [
          { of: "carriage", axis: "swivel", value: 20 }, { of: "carriage", axis: "travel", value: 0.1 },
          { of: "neck", axis: "x", value: 25 }, { of: "neck", axis: "y", value: -15 }, { of: "neck", axis: "twist", value: 10 },
        ],
      },
      { rig: ARM, place: place(0.9, 0.5, 0.3, degrees(-20, 5, 12)), values: [{ of: "joint-1", value: 30 }, { of: "joint-2", value: -40 }, { of: "joint-3", value: 20 }] },
      { rig: BLOCK, place: place(-1, 0.4, 0, degrees(12, 30, -7)) }, { rig: BALL, place: place(1.4, 1.1, 0.5) },
      { rig: DRUM, place: place(-0.4, 0.9, 1.2, degrees(5, 40, 25)) },
    ],
  });
  const shade: IAutoMovieFrameReference = frame("lamp", "shade");
  const tip: IAutoMovieFrameReference = frame("arm", "tip");
  const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const KINDS: Readonly<Record<string, IAutoMovieStagingStatement>> = {
    frames: wish(shade, tip),
    offset: wish({ type: "offset", from: shade, by: place(0.2, -0.1, 0.3, degrees(0, 40, 10)) }, tip),
    between: wish(WORLD, { type: "between", members: [{ frame: shade, weight: 1 }, { frame: tip, weight: 2 }] }),
    aimed: wish(WORLD, { type: "aimed", from: shade, axis: Z, toward: tip, upright: { axis: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 1, z: 0 } } }),
    distance: wishFor({ type: "distance", from: shade, to: tip }),
    along: wishFor({ type: "distance", from: shade, to: tip, along: { x: 0.6, y: 0, z: 0.8 } }),
    angle: wishFor({ type: "angle", a: shade, axisA: Z, b: tip, axisB: { x: 0, y: 1, z: 0 } }),
    signed: wishFor({ type: "angle", a: shade, axisA: Z, b: tip, axisB: { x: 0, y: 1, z: 0 }, about: { x: 1, y: 0, z: 0 } }),
    coordinate: wishFor({ type: "coordinate", coordinate: { body: "arm", of: "joint-2" } }),
    cover: wishFor({ type: "cover", of: { type: "body", body: "block", frame: "under" }, on: { type: "body", body: "ground", frame: "top" } }, { least: 0 }, 0.01),
    volume: wishFor({ type: "volume", of: { body: "block", part: "box" }, plane: { type: "offset", from: frame("ground", "top"), by: place(0, 0.42, 0, degrees(5, 0, 3)) } }, { least: 0 }, 1e-4),
    surfaces: relate(frame("ground", "top"), frame("block", "under"), { meet: "surfaces" }),
    round: relate(frame("ball", "skin"), frame("block", "above"), { meet: "surfaces", hold: { x: { type: "open" }, z: { type: "open" } } }),
    drum: relate(frame("block", "above"), frame("drum", "tread"), { meet: "surfaces", hold: { x: { type: "open" }, z: { type: "open" } } }),
    rollingBall: relate(frame("ball", "skin"), frame("block", "above"), { meet: "surfaces" }),
    rollingDrum: relate(frame("block", "above"), frame("drum", "tread"), { meet: "surfaces" }),
    bothRound: relate(frame("ball", "skin"), frame("drum", "tread"), { meet: "surfaces" }),
    keys: { type: "keys", id: "asked", body: "arm", pace: { type: "keyed" }, keys: [{ at: at("start"), values: [{ of: "joint-1", value: 0 }, { of: "joint-3", value: 0 }] }, { at: at("last"), values: [{ of: "joint-1", value: 5 }, { of: "joint-3", value: 0 }] }] },
    solids: { type: "meeting", id: "asked", during: from, a: { bodies: ["arm"] }, b: { bodies: ["ball"] }, law: { type: "clear" } },
  };
  /** Surfaces count their slip from another pose, and solids need their shapes. */
  const inputs = (stated: stateBodies.IStated): Partial<AutoMovieKinematicsStatementMeasuring.IProps> => ({
    second: 0.5, unknowns: stated.unknowns, kept: [{ moment: stated.staging.statements[stated.numbers.get("asked")!]!.from, pose: stated.pose }],
    rolled: [{ statement: stated.numbers.get("asked")!, at: place(0.4, 0.3, 0.2, degrees(10, 20, 30)), slip: [0.01, -0.02] }],
    solids: prepareSolids(stated.staging, [{ a: ["arm", "link-3"], b: ["ball", "ball"], gap: 0.02, statement: stated.numbers.get("asked")! }]),
  });

  test("the derivative of every kind of row is what a small step changes", (): void => {
    const step: number = 1e-4;
    for (const [name, statement] of Object.entries(KINDS)) {
      const stated: stateBodies.IStated = mixed(statement);
      const more = inputs(stated);
      const { rows, derivative } = acceptStaged(ask(stated, more));
      assert.ok(rows.length > 0, name);
      const width: number = stated.unknowns.reduce((sum, one) => sum + 6 + one.coordinates.length, 0);
      assert.equal(derivative.length, width * rows.length);
      for (let column: number = 0; column < width; ++column) {
        const [behind, ahead] = [-step, step].map((size) => acceptStaged(ask(stated, {
          ...more, pose: nudgePose(stated.pose, stated.unknowns, Array.from({ length: width }, (_, index) => (index === column ? size : 0))),
        })).rows);
        rows.forEach((_, row) => near(derivative[row * width + column]!, (ahead![row]!.value - behind![row]!.value) / (2 * step), 1e-5, `${name} ${row} ${column}`));
      }
    }
  });

  test("a row drifts as fast as its columns and the rates of the pose together say", (): void => {
    for (const [name, statement] of Object.entries(KINDS)) {
      const stated: stateBodies.IStated = mixed(statement);
      const speeds: number[] = [];
      const pose: IAutoMovieResolvedPose = {
        bodies: stated.pose.bodies.map((one) => {
          if (one.body === 0) return { ...one, velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(one.values.length) };
          const linear: IAutoMovieVector3 = { x: 0.3 * one.body, y: -0.2, z: 0.5 };
          const angular: IAutoMovieVector3 = { x: 7, y: 11 - 4 * one.body, z: -9 };
          const rates: Float64Array = one.values.map((_, index) => 5 - 3 * index);
          speeds.push(linear.x, linear.y, linear.z, angular.x, angular.y, angular.z, ...rates);
          return { ...one, velocity: { linear, angular }, rates };
        }),
      };
      const [all, none] = [acceptStaged(ask(stated, { ...inputs(stated), pose })), acceptStaged(ask(stated, { ...inputs(stated), pose, unknowns: [] }))];
      assert.ok(all.drift && none.drift, name);
      all.rows.forEach((_, row) => {
        const sum: number = speeds.reduce((total, speed, column) => total + speed * all.derivative[row * speeds.length + column]!, 0);
        near(none.drift![row]!, sum, 1e-9, `${name} ${row}`);
        near(all.drift![row]!, 0, 1e-12, `${name} ${row} without an unknown`);
      });
      assert.equal(acceptStaged(ask(stated, inputs(stated))).drift, null);
    }
  });

  test("a turn goes on beyond half a turn and does not jump away from its bound", (): void => {
    const chain: IAutoMovieRig = drawChain("chain", [{ length: 1, freedom: { range: { least: -400, most: 400 } } }]);
    const turned = (value: number) => acceptStaged(ask(stateBodies({
      bodies: [{ rig: chain, values: [{ of: "joint-1", value }] }],
      statements: [wish(frame("chain"), frame("chain", "tip"), { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "held", value: 179 } })],
    })));
    for (const value of [170, 175, 179, 180, 181, 185, 190]) {
      near(valueOf(turned(value), "turnX"), value, 1e-9);
      near(valueOf(turned(value), "turnY"), 0, 1e-9);
    }
  });

  test("a signed angle takes the turn that is nearest to its bounds", (): void => {
    const chain: IAutoMovieRig = drawChain("chain", [{ length: 1, freedom: { range: { least: -400, most: 400 } } }]);
    const measured: IAutoMovieStagingMeasure = {
      type: "angle", a: frame("chain"), axisA: { x: 0, y: 1, z: 0 }, b: frame("chain", "tip"), axisB: { x: 0, y: 1, z: 0 }, about: { x: 1, y: 0, z: 0 },
    };
    for (const [value, least, most, wanted] of [[190, 170, 170, 190], [190, -170, -170, -170], [350, 0, 10, -10], [90, 80, 100, 90]] as const) {
      const { rows } = acceptStaged(ask(stateBodies({ bodies: [{ rig: chain, values: [{ of: "joint-1", value }] }], statements: [wishFor(measured, { least, most })] })));
      near(rows[0]!.value, wanted, 1e-9);
    }
  });

  test("the axes are those of the first frame", (): void => {
    const { rows } = acceptStaged(ask(stateBodies({
      bodies: [{ rig: ARM, place: place(0, 0, 0, degrees(0, 90, 0)) }, { rig: BALL, place: place(0.2, 0.3, 0, degrees(0, 90, 0)) }],
      statements: [wish(frame("arm"), frame("ball"))],
    })));
    // After a quarter turn about +Y the world's +X is the +Z of the frame.
    [0, 0.3, 0.2, 0, 0, 0].forEach((wanted, index) => near(rows[index]!.value, wanted, 1e-12));
  });

  test("a scene that is turned and moved as a whole has the same values", (): void => {
    const carry = AutoMovieGeometryRigidTransform.prepareCompose(place(3, -2, 5, normalize({ x: 0.3, y: 0.8, z: -0.2, w: 0.5 })));
    for (const [name, statement] of Object.entries(KINDS)) {
      // These two name directions of the world, and an upright one does as well.
      if (["between", "aimed"].includes(name)) continue;
      const stated: stateBodies.IStated = mixed(statement);
      const more = inputs(stated);
      const pose: IAutoMovieResolvedPose = { bodies: stated.pose.bodies.map((one) => ({ ...one, root: carry(one.root) })) };
      const [here, there] = [acceptStaged(ask(stated, more)), acceptStaged(ask(stated, { ...more, pose }))];
      // The mass has the axes of the world.
      here.rows.forEach((row, index) => {
        if (name === "mass" && index > 2) return;
        near(there.rows[index]!.value, row.value, row.unit === "m" ? 1e-12 : 1e-10, `${name} ${index}`);
      });
    }
  });

  test("both sides of a relation can be exchanged", (): void => {
    const held = degrees(20, 0, 0);
    const [there, back] = [place(0.1, 0.2, 0.3, held), AutoMovieGeometryRigidTransform.inverse(place(0.1, 0.2, 0.3, held))];
    const hold = ({ position: { x, y, z } }: IAutoMovieRigidTransform, turn: number): NonNullable<IAutoMovieStagingRelation["hold"]> => ({
      x: { type: "held", value: x }, y: { type: "held", value: y }, z: { type: "held", value: z }, turnX: { type: "held", value: turn },
    });
    const error = (root: IAutoMovieRigidTransform, exchanged: boolean): number => {
      const [a, b] = [frame("block"), frame("ball")];
      const { rows } = acceptStaged(ask(stateBodies({
        bodies: [{ rig: BLOCK }, { rig: BALL, place: root }], statements: [exchanged ? relate(b, a, { hold: hold(back, -20) }) : relate(a, b, { hold: hold(there, 20) })],
      })));
      return Math.max(...rows.map((row) => Math.max(row.least - row.value, row.value - row.most)));
    };
    for (const exchanged of [false, true]) {
      near(error(there, exchanged), 0, 1e-12);
      assert.ok(error(place(0.1, 0.25, 0.3, held), exchanged) > 0.01);
      assert.ok(error(place(0.1, 0.2, 0.3, degrees(20, 3, 0)), exchanged) > 1);
    }
    // A round surface stands over the flat one from either side.
    for (const [a, b] of [[frame("ground", "top"), frame("ball", "skin")], [frame("ball", "skin"), frame("ground", "top")]] as const) {
      const { rows } = acceptStaged(ask(stateBodies({
        bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: BALL, place: place(1, 0.4, 2, degrees(30, 40, 50)) }],
        statements: [relate(a, b, { meet: "surfaces", hold: { x: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } })],
      })));
      near(rows[0]!.value, 0.25, 1e-12);
    }
  });

  test("a tilted box stands over a plane with its lowest corner", (): void => {
    for (const tilt of [0, 5, 17, 30]) {
      const { rows } = acceptStaged(ask(stateBodies({
        bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: BLOCK, place: place(0.7, 0.5, -0.2, degrees(0, 0, tilt)) }],
        statements: [relate(frame("ground", "top"), frame("block", "under"), { meet: "surfaces" })],
      })));
      const angle: number = (tilt * Math.PI) / 180;
      near(rows.find((row) => row.part === "y")!.value, 0.5 - 0.1 * Math.cos(angle) - 0.3 * Math.sin(angle), 1e-12);
      near(Math.abs(rows.find((row) => row.part === "turnZ")!.value), tilt, 1e-9);
      // Wherever it touches first, it has not slipped there.
      assert.ok(rows.every((row) => row.part !== "x" && row.part !== "z"));
    }
  });

  test("a drum stands over a plane with the rim of its lower end", (): void => {
    const hold: IAutoMovieStagingRelation["hold"] = { x: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
    for (const tilt of [0, 1e-7, 20, 60, 90]) {
      const { rows } = acceptStaged(ask(stateBodies({
        bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: DRUM, place: place(0.7, 0.5, -0.2, degrees(0, 0, tilt)) }],
        statements: [relate(frame("ground", "top"), frame("drum", "tread"), { meet: "surfaces", hold })],
      })));
      // Its middle lies 0.05 along its axis from the frame, and it reaches 0.2 along the axis and 0.1 across it.
      const angle: number = (tilt * Math.PI) / 180;
      near(rows[0]!.value, 0.5 + 0.05 * Math.sin(angle) - 0.2 * Math.sin(angle) - 0.1 * Math.cos(angle), 1e-12);
    }
  });

  test("a round surface slips by its way without the way of its turn, on from a known place", (): void => {
    const radius: number = 0.25;
    // The axle goes 0.3 m and 0.05 m, and its turn alone would give 0.2 m along +X.
    const cart = { rig: drawWheel({ kind: "cylinder", radius }), place: place(0.3, radius, 0.05), values: [{ of: "hub", value: ((-0.2 / radius) * 180) / Math.PI }] };
    for (const [first, x, z] of [[false, 0.1, 0.05], [true, -0.05, -0.1]] as const) {
      const [ground, tread] = [frame("ground", "top"), frame("cart", "tread")];
      const stated: stateBodies.IStated = stateBodies({
        bodies: [{ rig: GROUND_RIG, fixed: true }, cart],
        statements: [relate(first ? tread : ground, first ? ground : tread, { meet: "surfaces", hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } })],
      });
      const rolled = [{ statement: stated.numbers.get("asked")!, at: place(0, radius, 0, degrees(0, -90, 0)), slip: [0.01, -0.02] as const }];
      const measured = acceptStaged(ask(stated, { second: 0.5, rolled }));
      // Seen from the wheel, x runs along its own axis and the ground passes along z.
      near(valueOf(measured, "x"), x + 0.01, 1e-12);
      near(valueOf(measured, "z"), z - 0.02, 1e-12);
      near(valueOf(measured, "y"), 0, 1e-12);
      // Without a known place the slip alone is left out. Where the contact begins, there is none.
      const without = ask(stated, { second: 0.5 });
      assert.deepEqual([refuseStaged(without).map(({ kind }) => kind), without.value.rows.map(({ part }) => part)], [["missing"], ["y"]]);
      assert.deepEqual(acceptStaged(ask(stated)).rows.map(({ part }) => part), ["y"]);
    }
  });

  test("a slip counts from the pose in which the contact began", (): void => {
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: BLOCK, place: place(0.7, 0.1, -0.2) }],
      statements: [relate(frame("ground", "top"), frame("block", "under"), { meet: "surfaces" })],
    });
    const { from: moment } = stated.staging.statements[stated.numbers.get("asked")!]!;
    const pose: IAutoMovieResolvedPose = nudgePose(stated.pose, stated.unknowns, [0.02, 0, -0.03, 0, 0, 0]);
    const measured = acceptStaged(ask(stated, { pose, second: 0.4, kept: [{ moment, pose: stated.pose }] }));
    near(valueOf(measured, "x"), 0.02, 1e-12);
    near(valueOf(measured, "z"), -0.03, 1e-12);
    // Without that pose only the slip is left out, and everything else is read as before.
    const without = ask(stated, { pose, second: 0.4 });
    assert.deepEqual(refuseStaged(without).map(({ kind }) => kind), ["missing"]);
    assert.deepEqual(without.value.rows, measured.rows.filter(({ part }) => part !== "x" && part !== "z"));
  });

  test("surfaces that rest ask for their place where they begin to meet, and from then on for no slip", (): void => {
    const read: stateBodies.IStated = stateBodies({
      bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: BLOCK, place: place(1.5, 0.1, -1) }],
      statements: [relate(frame("ground", "top"), frame("block", "under"), { meet: "surfaces", hold: { x: { type: "rested" }, z: { type: "rested" } } })],
    });
    const statement: number = read.numbers.get("asked")!;
    const staging: IAutoMovieResolvedStaging = {
      ...read.staging,
      statements: read.staging.statements.map((one, index) => (index === statement ? holdRest(one, Float64Array.of(2, 0, -1, 0, 0, 0)) : one)),
    };
    const stated: stateBodies.IStated = { ...read, staging };
    const missed = (more: Partial<AutoMovieKinematicsStatementMeasuring.IProps>): readonly number[] => {
      const { rows } = acceptStaged(ask(stated, more));
      return ["x", "z"].map((part) => rows.find((row) => row.part === part)!).map(({ value, least }) => value - least);
    };
    missed({}).forEach((value, index) => near(value, [-0.5, 0][index]!, 1e-12, `at the begin ${index}`));
    // Half a metre beside its place it stands as well as in it, as long as it stays there.
    const kept = [{ moment: staging.statements[statement]!.from, pose: read.pose }];
    missed({ second: 0.4, kept }).forEach((value, index) => near(value, 0, 1e-12, `later ${index}`));
    const pose: IAutoMovieResolvedPose = nudgePose(read.pose, read.unknowns, [0.02, 0, -0.03, 0, 0, 0]);
    missed({ second: 0.4, kept, pose }).forEach((value, index) => near(value, [0.02, -0.03][index]!, 1e-12, `slipped ${index}`));
  });

  test("a frame of another movement is read where that has it, at each second that counts", (): void => {
    const alone: IAutoMovieFrameReference = { type: "base", frame: { type: "body", body: "block" } };
    const stated: stateBodies.IStated = stateBodies({
      instants: { start: 0, touch: 0.2, last: 1 }, bodies: [{ rig: BLOCK }, { rig: BALL, place: place(0.5, 0, 0) }],
      statements: [wish(alone, frame("ball")), relate(alone, frame("ball"), { id: "stays", hold: { x: { type: "kept", at: at("touch") } } })],
    });
    const read = stated.staging.statements[stated.numbers.get("asked")!]!.frames[0]!;
    const tracks = [movingTrack(read, { x: 1, y: 0, z: 0 }, { start: 0, end: 1 })];
    const none = { x: 0, y: 0, z: 0 };
    const pose: IAutoMovieResolvedPose = {
      bodies: stated.pose.bodies.map((one) => ({ ...one, velocity: { linear: none, angular: none }, rates: new Float64Array(one.values.length) })),
    };
    const measured = acceptStaged(ask(stated, { pose, second: 0.3, tracks }));
    near(valueOf(measured, "x"), 0.2, 1e-12);
    near(measured.drift![0]!, -1, 1e-12);

    // It went on by half a metre since the moment from which the place is kept.
    const { rows } = acceptStaged(ask(stated, { pose, second: 0.7, tracks, kept: [{ moment: stated.seconds.indexOf(0.2), pose: stated.pose }] }, "stays"));
    const kept = rows.find(({ part }) => part === "x")!;
    near(kept.value - kept.least, -0.5, 1e-12);
    assert.deepEqual(refuseStaged(ask(stated, { pose, second: 0.3 })).map(({ kind }) => kind), ["missing"]);
  });

  test("what is kept stays 0 off while both sides move as one", (): void => {
    const kept = { type: "kept", at: at("touch") } as const;
    const stated: stateBodies.IStated = stateBodies({
      instants: { start: 0, touch: 0.2, last: 1 }, bodies: [{ rig: ARM }, { rig: BLOCK, place: place(0.2, 1.3, 0.1, degrees(10, 20, 30)) }],
      statements: [relate(tip, frame("block"), { hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept } })],
    });
    const moment: number = stated.seconds.indexOf(0.2);
    const tipOf = (pose: IAutoMovieResolvedPose): IAutoMovieRigidTransform => {
      const { rig } = stated.staging.bodies[0]!;
      const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose.bodies[0]!, want: {} }));
      const [x, y, z, qx, qy, qz, qw] = Array.from(frames.subarray(7 * (rig.links.length - 1)));
      return { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } };
    };
    const seen: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(tipOf(stated.pose))(stated.pose.bodies[1]!.root);
    for (const steps of [[0, 0, 0, 0, 0, 0, 30, 10, -20], [0.3, 0.1, -2, 40, 0, 80, -60, 90, 15]]) {
      const arm: IAutoMovieResolvedPose = nudgePose(stated.pose, stated.unknowns.slice(0, 1), steps);
      const pose: IAutoMovieResolvedPose = { bodies: [arm.bodies[0]!, { ...arm.bodies[1]!, root: AutoMovieGeometryRigidTransform.prepareCompose(tipOf(arm))(seen) }] };
      const { rows } = acceptStaged(ask(stated, { pose, second: 0.7, kept: [{ moment, pose: stated.pose }] }));
      assert.equal(rows.length, 6);
      for (const row of rows) near(row.value, row.least, row.unit === "m" ? 1e-12 : 1e-9, row.part ?? "");
    }
    // At its own moment it is whatever it is, so it asks for nothing.
    assert.equal(acceptStaged(ask(stated, { second: 0.2 })).rows.length, 0);
    const without = ask(stated, { second: 0.7 });
    assert.deepEqual([refuseStaged(without).map(({ kind }) => kind), without.value.rows], [["missing"], []]);
  });

  test("a side closes in before a relation begins and parts after it has ended, each with its stated speed", (): void => {
    const stated: stateBodies.IStated = mixed(relate(frame("ground", "top"), frame("block", "under"), {
      meet: "surfaces", during: { type: "interval", from: at("touch"), to: at("leave") },
      begin: { over: 0.1, speed: 0.3, speedTolerance: 0.05 }, end: { over: 0.1, speed: 0.7, speedTolerance: 0.05 },
    }));
    const { from: moment } = stated.staging.statements[stated.numbers.get("asked")!]!;
    const cases = [["left", 0.5, -0.3], ["right", 0.5, 0], ["left", 0.8, 0], ["right", 0.8, 0.7]] as const;
    for (const [side, second, wanted] of cases) {
      const { rows } = acceptStaged(ask(stated, { side, second, kept: [{ moment, pose: stated.pose }] }));
      assert.equal(rows.find((row) => row.part === "y")!.rate, wanted);
      assert.ok(rows.every((row) => row.part === "y" || row.rate === 0));
    }
  });

  test("a frame on a way is compared with its place, and moves as fast as the way", (): void => {
    const stated: stateBodies.IStated = mixed({
      type: "path", id: "asked", during: from, pace: { type: "even", ramp: 0 },
      course: { type: "points", frame: tip, in: shade, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 0 } }], attitude: { type: "along", axis: Z, upright: { x: 0, y: 1, z: 0 } } },
    });
    const { rows: plain } = acceptStaged(ask(mixed(wish(shade, tip))));
    const [x, y, z, ...turns] = plain.map((row) => row.value);
    const way: AutoMovieKinematicsStatementMeasuring.IWay = {
      statement: stated.numbers.get("asked")!, at: place(x! + 0.1, y!, z!, degrees(turns[0]!, turns[1]!, turns[2]!)), velocity: { linear: { x: 1, y: 2, z: 3 }, angular: { x: 4, y: 5, z: 6 } },
    };
    const { rows } = acceptStaged(ask(stated, { ways: [way] }));
    [-0.1, 0, 0, 0, 0, 0].forEach((wanted, index) => near(rows[index]!.value - rows[index]!.least, wanted, index < 3 ? 1e-12 : 1e-9));
    assert.deepEqual(rows.map((row) => row.rate), [1, 2, 3, 4, 5, 6]);
    const without = ask(stated);
    assert.deepEqual([refuseStaged(without).map(({ kind }) => kind), without.value.rows], [["missing"], []]);
  });

  test("keys ask at their moments, and between them only where they are joined", (): void => {
    const keys = (pace: "keyed" | "eased"): stateBodies.IStated => stateBodies({
      bodies: [{ rig: ARM, values: [{ of: "joint-2", value: 12 }] }],
      statements: [{ type: "keys", id: "asked", body: "arm", pace: { type: pace }, keys: [["start", 10], ["last", 30]].map(([id, value]) => ({ at: at(String(id)), values: [{ of: "joint-2", value: Number(value) }] })) }],
    });
    for (const pace of ["keyed", "eased"] as const)
      for (const [second, wanted] of [[0, 10], [1, 30]] as const) {
        const { rows } = acceptStaged(ask(keys(pace), { second }));
        assert.deepEqual([rows.length, rows[0]!.value, rows[0]!.unit], [1, 12, "deg"]);
        near(rows[0]!.least, wanted, 1e-12);
        assert.equal(rows[0]!.least, rows[0]!.most);
      }
    const [between] = acceptStaged(ask(keys("keyed"), { second: 0.5 })).rows;
    assert.ok(between!.least > 10 && between!.least < 30);
    assert.equal(acceptStaged(ask(keys("eased"), { second: 0.5 })).rows.length, 0);
  });

  test.each([8, 16])("inactive keys skip the pose and %i measured axes share its index after retiming", (count) => {
    const rig: IAutoMovieRig = drawChain("chain", Array.from({ length: count }, () => ({ length: 0.2 })));
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [{
        type: "keys", id: "asked", body: "chain", pace: { type: "eased" },
        keys: ["start", "last"].map((id, index) => ({
          at: at(id),
          values: Array.from({ length: count }, (_, i) => ({ of: "joint-" + (i + 1), value: index * (i + 1) })),
        })),
      }],
    });
    const statement = stated.numbers.get("asked")!;
    const row = stated.staging.statements[statement]!;
    const changed = stated.seconds.slice();
    changed[row.moments[1]!] = 0.5;
    let visits: number = 0;
    const pose = {
      bodies: new Proxy(stated.pose.bodies, {
        get(target, field, receiver) {
          if (field === "0") ++visits;
          return Reflect.get(target, field, receiver);
        },
      }),
    };
    const measure = measureStatement.prepare();
    for (const seconds of [stated.seconds, changed, stated.seconds]) {
      for (const side of ["right", "left"] as const) {
        const props: AutoMovieKinematicsStatementMeasuring.IProps = {
          staging: stated.staging, statement, pose, second: 0.5, seconds, side,
          kept: [], ways: [], moved: [], solids: null, bases: null, unknowns: stated.unknowns,
        };
        visits = 0;
        const result = measure(props);
        const measured = acceptStaged(result);
        const active: boolean = seconds === changed;
        assert.ok(active ? visits > 0 && visits <= 2 : visits === 0, String(visits));
        assert.deepEqual(result, ask(stated, { seconds, second: 0.5, side, unknowns: stated.unknowns }));
        assert.deepEqual(measured.rows.map(({ least, most }) => [least, most]),
          active ? Array.from({ length: count }, (_, i) => [i + 1, i + 1]) : []);
        const derivative = new Float64Array(active ? count * count : 0);
        if (active) for (let i = 0; i < count; ++i) derivative[i * (count + 1)] = 1;
        assert.deepEqual(measured.derivative, derivative);
      }
    }
  });

  test("two solids are as far apart as their nearest points", (): void => {
    const chain: IAutoMovieRig = drawChain("chain", [{
      length: 0.5, direction: Z, solids: [{ kind: "box", id: "post", material: "steel", halfExtents: { x: 0.05, y: 0.25, z: 0.05 }, transform: place(0, 0.25, 0) }],
    }]);
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig: chain }, { rig: BALL, place: place(0.4, 0.25, 0) }],
      statements: [
        { type: "meeting", id: "asked", during: from, a: { bodies: ["chain"] }, b: { bodies: ["ball"] }, law: { type: "clear" } },
        { type: "keys", id: "drive", body: "chain", pace: { type: "keyed" },
          keys: ["start", "last"].map((id, i) => ({ at: at(id), values: [{ of: "joint-1", value: i }] })) },
      ],
    });
    const solids = prepareSolids(stated.staging, [{ a: ["chain", "link-1"], b: ["ball", "ball"], gap: 0.03, statement: stated.numbers.get("asked")! }, { a: ["chain", "link-1"], b: ["ball", "ball"], gap: 0.5 }], 0.01);
    let visits: number = 0;
    const counted = { ...solids, get pairs() { ++visits; return solids.pairs; } };
    assert.deepEqual(ask(stated, { solids: counted }, "drive"), ask(stated, {}, "drive"));
    assert.equal(visits, 0);
    const { rows, derivative } = acceptStaged(ask(stated, { solids: counted, unknowns: stated.unknowns }));
    assert.ok(visits > 0);
    assert.equal(rows.length, 1);
    const [row] = rows;
    near(row!.value, 0.2, 1e-9);
    // The slack belongs to the solve, so a judge compares with the gap itself.
    assert.deepEqual([row!.pair, row!.part, row!.least, row!.most], [0, null, 0.03, Infinity]);
    // The hinge turns the nearest point of the post, 0.25 m above it, away from the ball.
    near(derivative[6]!, (0.25 * Math.PI) / 180, 1e-9);
    near(derivative[7]!, 1, 1e-9);
    const without = ask(stated);
    assert.deepEqual([refuseStaged(without).map(({ kind }) => kind), without.value.rows], [["missing"], []]);
  });

  test("ids say nothing, and a scene of another size has the same turns", (): void => {
    const build = (size: number, name: string): stateBodies.IStated => stateBodies({
      bodies: [
        { rig: drawChain(name, [{ length: 0.5 * size }, { length: 0.4 * size, direction: Z }]), place: place(0.2 * size, 0, 0, degrees(5, 6, 7)), values: [{ of: "joint-1", value: 30 }, { of: "joint-2", value: 50 }] },
        { rig: drawChain(`other-${name}`, [{ length: 0.3 * size }]), place: place(0.4 * size, 0.1 * size, 0.3 * size) },
      ],
      statements: [wish(frame(name, "tip"), frame(`other-${name}`, "tip"))],
    });
    const { rows } = acceptStaged(ask(build(1, "one")));
    for (const size of [0.01, 1, 100])
      acceptStaged(ask(build(size, "two"))).rows.forEach((row, index) => near(row.value, rows[index]!.value * (row.unit === "m" ? size : 1), 1e-12 * Math.max(size, 100)));
  });

  test("an axis along the one that an angle is measured about has no angle", (): void => {
    const stated: stateBodies.IStated = mixed(wishFor({ type: "angle", a: shade, axisA: Z, b: tip, axisB: Z, about: Z }));
    const none = ask(stated);
    assert.deepEqual([refuseStaged(none).map(({ kind }) => kind), none.value.rows], [["undecided"], []]);
  });

  test("a direction that rests at no known value is left open and told", (): void => {
    const free = { type: "open" } as const;
    const hold = { x: free, z: free, turnX: free, turnY: free, turnZ: free };
    const stated: stateBodies.IStated = mixed(relate(frame("ground", "top"), frame("block", "under"), { meet: "surfaces", hold: { ...hold, turnY: { type: "rested" } } }));
    const answer = ask(stated);
    assert.ok(answer.success);
    assert.deepEqual(answer.value.rows.map(({ part }) => part), ["y"]);
    assert.deepEqual(answer.warnings?.map(({ kind, severity }) => [kind, severity]), [["missing", "warning"]]);
  });

  const TURNS_FREE = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

  test("two balls are as far apart as their middles without both radii, however they are turned", (): void => {
    for (const [x, y, z] of [[0.6, 0.3, -0.2], [0, 0.3, 0], [0.1, 0.1, 0.1]] as const) for (const exchanged of [false, true]) {
      const [one, other] = [frame("ball", "skin"), frame("other", "skin")];
      const { rows } = acceptStaged(ask(stateBodies({
        bodies: [{ rig: BALL, place: place(1, 2, 3, degrees(30, 40, 50)) }, { id: "other", rig: BALL, place: place(1 + x, 2 + y, 3 + z, degrees(-10, 70, 5)) }],
        statements: [relate(exchanged ? other : one, exchanged ? one : other, { meet: "surfaces", hold: TURNS_FREE })],
      })));
      assert.deepEqual(rows.map(({ part }) => part), ["y"]);
      near(rows[0]!.value, Math.sqrt(x * x + y * y + z * z) - 0.3, 1e-9);
    }
  });

  test("a ball that turns on another one slips by the way of its own point there", (): void => {
    // It stands on the top, and a turn about +Z carries its lowest point along +X.
    const turn: number = 0.02;
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig: BALL, fixed: true }, { id: "other", rig: BALL, place: place(0.001, 0.3, 0.002, degrees(0, 0, (turn * 180) / Math.PI)) }],
      statements: [relate(frame("ball", "skin"), frame("other", "skin"), { meet: "surfaces", hold: { ...TURNS_FREE, z: { type: "kept", at: at("touch") } } })],
      instants: { start: 0, touch: 0.25, last: 1 },
    });
    const statement: number = stated.numbers.get("asked")!;
    const rolled: AutoMovieKinematicsStatementMeasuring.IRolled = { statement, at: place(0, 0.3, 0), slip: [0.01, -0.02] };
    const moment: number = stated.staging.statements[stated.numbers.get("touch")!]!.from;
    const measured = acceptStaged(ask(stated, { second: 0.5, rolled: [{ ...rolled, kept: [{ moment, slip: [3, 0.004] }] }] }));
    near(valueOf(measured, "x"), 0.001 + 0.15 * turn + 0.01, 1e-9);
    near(valueOf(measured, "z"), 0.002 - 0.02, 1e-9);
    const kept = measured.rows.find(({ part }) => part === "z")!;
    assert.deepEqual([kept.least, kept.most], [0.004, 0.004]);
    // What is kept needs the slip of its moment, and everything else goes on without it.
    const without = ask(stated, { second: 0.5, rolled: [rolled] });
    assert.deepEqual([refuseStaged(without).map(({ kind }) => kind), without.value.rows.map(({ part }) => part)], [["missing"], ["x", "y"]]);
  });

  test("a ball stands over a slope that a rule gives in the world, wherever the body of the ground is", (): void => {
    const HILL: IAutoMovieRig = {
      type: "rig", id: "hill", materials: [{ id: "steel", friction: 0.4 }],
      links: [{
        id: "hill", mass: null,
        solids: [{
          kind: "terrain", id: "slope", material: "steel",
          ground: {
            kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", holes: [],
            rule: { kind: "plane", originHeight: 0.2, slopeX: 0.75, slopeZ: 0 }, boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
          },
        }],
      }],
      sites: [{ id: "slope", on: { type: "link", id: "hill", frame: place(0, 0, 0) }, material: "steel", surface: { type: "solid", solid: "slope" } }],
    };
    for (const ground of [place(0, 0, 0), place(3, 1, -2, degrees(0, 40, 0))]) for (const first of [false, true]) {
      const [slope, skin] = [frame("hill", "slope"), frame("ball", "skin")];
      const { rows } = acceptStaged(ask(stateBodies({
        bodies: [{ rig: HILL, place: ground, fixed: true }, { rig: BALL, place: place(1, 1.95, 0.5, degrees(30, 40, 50)) }],
        statements: [relate(first ? skin : slope, first ? slope : skin, { meet: "surfaces", hold: TURNS_FREE })],
      })));
      // Its middle is 1 m above the slope, whose normal leans by 3 in 5.
      near(rows[0]!.value, 0.8 - 0.15, 1e-9);
    }
  });

  test("a frame without a surface stands for it", (): void => {
    // A reader admits only sites here, so the statement is changed after it was read.
    const stated: stateBodies.IStated = mixed(relate(frame("ground", "top"), frame("block")));
    const statements = stated.staging.statements.map((one) =>
      (one.statement.type === "relation" ? { ...one, statement: { ...one.statement, meet: "surfaces" as const } } : one));
    const answer = ask({ ...stated, staging: { ...stated.staging, statements } });
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["unsupported"]);
    near(valueOf(answer.value, "y"), 0.4, 1e-12);
  });

  test("a covered area, a volume below a plane and a comfort change as they do by hand", (): void => {
    const column = ({ rows, derivative }: AutoMovieKinematicsStatementMeasuring.IMeasured, index: number): readonly [value: number, change: number] => {
      assert.equal(rows.length, 1);
      return [rows[0]!.value, derivative[index]!];
    };
    // The upper block of 0.6 m stands out by 0.15 m along x, and a shift of its own root is the first column.
    const blocks: stateBodies.IStated = stateBodies({
      bodies: [{ rig: BLOCK, id: "low", fixed: true }, { rig: BLOCK, id: "high", place: place(0.15, 0.2, 0) }],
      statements: [wishFor({ type: "cover", of: { type: "body", body: "high", frame: "under" }, on: { type: "body", body: "low", frame: "above" } }, { least: 1 }, 0.01)],
    });
    const [share, out] = column(acceptStaged(ask(blocks, { unknowns: blocks.unknowns })), 0);
    near(share, 0.75, 1e-9);
    near(out, -1 / 0.6, 1e-6);
    // Half of a ball lies below a plane through its centre, and the plane cuts it in a full circle.
    const sunk: stateBodies.IStated = stateBodies({
      bodies: [{ rig: BALL, place: place(3, 1, 2) }],
      statements: [wishFor({ type: "volume", of: { body: "ball", part: "round" }, plane: { type: "offset", from: WORLD, by: place(0, 1, 0) } }, { most: 0 }, 1e-4)],
    });
    const [below, rise] = column(acceptStaged(ask(sunk, { unknowns: sunk.unknowns })), 1);
    near(below, (2 * Math.PI * 0.15 ** 3) / 3, 1e-12);
    near(rise, -Math.PI * 0.15 ** 2, 1e-8);
    // A square costs its factor times the square of the radians beyond rest, on either side its own.
    const rig: IAutoMovieRig = drawRig([-1, 0, 1], () => ({ comfort: { type: "square", below: 5, above: 2 } }));
    const bent: stateBodies.IStated = stateBodies({
      bodies: [{ rig, values: [{ of: "j1", value: 20 }, { of: "j2", value: -30 }] }],
      statements: [wishFor({ type: "comfort", body: rig.id }, { most: 0.5 }, 0.01)],
    });
    const measured = acceptStaged(ask(bent, { unknowns: bent.unknowns }));
    const degree: number = Math.PI / 180;
    const [cost, first] = column(measured, 6);
    near(cost, 2 * (20 * degree) ** 2 + 5 * (30 * degree) ** 2, 1e-12);
    near(first, 4 * 20 * degree ** 2, 1e-12);
    near(measured.derivative[7]!, -10 * 30 * degree ** 2, 1e-12);
  });

  test("a wish for a power asks nothing of a pose, and a comfort that no rig states is told", (): void => {
    const power = ask(mixed(wishFor({ type: "power", body: "arm" }, { most: 10 }, 1)));
    assert.ok(power.success);
    assert.deepEqual([power.value.rows, power.warnings ?? []], [[], []]);
    const comfort = ask(mixed(wishFor({ type: "comfort", body: "ball" }, { most: 1 }, 0.1)));
    assert.deepEqual([refuseStaged(comfort).map(({ kind }) => kind), comfort.value.rows], [["missing"], []]);
  });

  test("a wish for balance leaves the pose free and is no fault of it", (): void => {
    const answer = ask(mixed(wishFor({ type: "support", bodies: ["arm"] }, { least: 0.01 })));
    assert.ok(answer.success);
    assert.deepEqual([answer.value.rows, answer.warnings ?? []], [[], []]);
  });

  test("a mass frame declaration is rejected as unsupported during staging reading", (): void => {
    const read = readStaged({
      type: "staging",
      id: "mass-frame-rejected",
      end: at("last"),
      gravity: { x: 0, y: -9.80665, z: 0 },
      clearance: null,
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      bodies: [{ id: "ball", rig: BALL, start: { in: WORLD, place: place(1.4, 1.1, 0.5) } }],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "last", at: { type: "second", second: 1 } },
        wish(WORLD, { type: "mass", bodies: ["ball"] }),
      ],
    });
    assert.equal(read.success, false);
    if (!read.success) assert.ok(read.errors.some((e) => e.kind === "unsupported"));
  });

  test("bounds that cross on their way count as the least one", (): void => {
    const keys = (first: number, last: number) => ({ keys: [{ at: at("start"), value: first }, { at: at("last"), value: last }] });
    const stated: stateBodies.IStated = mixed({
      type: "relation", id: "asked", during: { type: "interval", from: at("start"), to: at("last") }, a: shade, b: tip, meet: "frames",
      hold: { x: { type: "bounded", least: keys(0, 1), most: keys(0.5, 0.5) } },
    });
    const [before, behind] = [0.1, 0.9].map((second) => ask(stated, { second }));
    assert.ok(before!.success);
    assert.deepEqual(refuseStaged(behind!).map(({ kind }) => kind), ["conflict"]);
    const [row] = behind!.value.rows;
    assert.ok(row!.least === row!.most && row!.least > 0.5);
    // The lower bound is the rest-to-rest cubic 3t² - 2t³ on [0, 1].
    near(row!.least, 0.972, 1e-12);
    near(row!.rate, 0.54, 1e-12);
  });

  test("a pose of a motion has the values that the judge of the motion reads", (): void => {
    const steps: readonly number[] = [40, 0.5, 60, -50, 70, 90, -60, 110];
    for (const name of ["frames", "between", "distance", "along", "angle", "coordinate"]) {
      const { staging, pose, seconds, numbers } = mixed(KINDS[name]!);
      const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
      const line = (kind: IAutoMovieStagedCurve["kind"], values: readonly (readonly [value: number, rate: number])[]): IAutoMovieStagedCurve => ({
        kind, width: values.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, 1), coefficients: Float64Array.from(values.flatMap(([value, rate]) => [value, rate, 0, 0])),
      });
      let taken: number = 0;
      const rates: readonly Float64Array[] = pose.bodies.map(({ values }) => values.map(() => steps[taken++]!));
      assert.equal(taken, steps.length);
      const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({
        staging, schedule, loose: [], events: [],
        pieces: pose.bodies.map(({ body, root: { position, rotation }, values }) => ({
          body, interval: { start: 0, end: 1 }, holder: -1, still: values,
          place: line("place", [[position.x, 0], [position.y, 0], [position.z, 0]]), attitude: line("attitude", [[rotation.x, 0], [rotation.y, 0], [rotation.z, 0], [rotation.w, 0]]),
          coordinates: Array.from(values, (value, index) => line("scalar", [[value, rates[body]![index]!]])),
        })),
      }));
      const statement: number = numbers.get("asked")!;
      for (let index: number = 0; index <= 100; ++index) {
        const second: number = index / 100;
        const now: IAutoMovieResolvedPose = { bodies: pose.bodies.map((one) => ({ ...one, values: one.values.map((value, coordinate) => value + second * rates[one.body]![coordinate]!) })) };
        for (const { part, value, unit } of acceptStaged(ask({ staging, pose, seconds, numbers, unknowns: [] }, { pose: now, second: 0 })).rows) {
          const { spans: [span] } = acceptStaged(measureMotion({
            staging, schedule, motion, statement, measure: (part ?? 0) as AutoMovieKinematicsMotionMeasuring.IProps["measure"], interval: { start: second, end: second }, side: index < 100 ? "right" : "left", question: null, resolution: 1,
          }));
          assert.ok(span?.type === "known");
          near(value, span.first, unit === "m" ? 1e-9 : 1e-7, `${name} ${part} at ${second}`);
        }
      }
    }
  });

  test("measureStatement.prepare reuses kept-moment sweeps and sweep plans across repeated samples and invalidates on kept edits", (): void => {
    const heldGoal: IAutoMovieStagingGoal = {
      type: "goal",
      id: "asked",
      when: { type: "interval", from: at("start"), to: null },
      aim: {
        type: "frame",
        in: { type: "held", frame: frame("horse", "fore-left-hoof"), at: at("start") },
        frame: frame("horse", "fore-left-hoof"),
        hold: { x: { type: "bounded", most: 0.1 }, y: { type: "bounded", most: 0.1 }, z: { type: "bounded", most: 0.1 } },
      },
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...HORSE_TROTS_STAGING,
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        heldGoal,
      ],
      end: at("end"),
    }));
    const statement: number = staging.statements.findIndex((one) => one.address.path.at(-1) === "asked");
    const startMoment: number = staging.statements[statement]!.from;
    const seconds = Float64Array.from(staging.moments, (m, i) => (i === 0 ? 0 : m.second ?? 2));
    const basePose: IAutoMovieResolvedPose = {
      bodies: staging.bodies.map((body, index) => ({
        body: index,
        root: HORSE_TROTS_STAGING.bodies[index]?.start?.place ?? place(0, 0, 0),
        values: Float64Array.from(body.rig.coordinates, (c) => c.rest),
        velocity: null,
        rates: null,
      })),
    };
    const makeKept = (pose: IAutoMovieResolvedPose, counter: () => void): readonly AutoMovieKinematicsStatementMeasuring.IKept[] => [{
      moment: startMoment,
      pose: {
        bodies: pose.bodies.map((b) => ({
          ...b,
          values: new Proxy(b.values, {
            get(target, prop) {
              if (typeof prop === "string" && /^\d+$/.test(prop)) counter();
              const v = Reflect.get(target, prop, target);
              return typeof v === "function" ? v.bind(target) : v;
            },
          }),
        })),
      },
    }];
    let preparedKeptReads: number = 0;
    let plainKeptReads: number = 0;
    const keptPrepared = makeKept(basePose, () => { ++preparedKeptReads; });
    const keptPlain = makeKept(basePose, () => { ++plainKeptReads; });
    const preparedMeasure = measureStatement.prepare();
    for (const [second, side] of [[0, "right"], [0.5, "right"], [1.0, "left"], [1.5, "right"], [2.0, "left"]] as const) {
      const movedPose: IAutoMovieResolvedPose = {
        bodies: basePose.bodies.map((b) => (b.body === 1
          ? { ...b, root: { ...b.root, position: { ...b.root.position, x: b.root.position.x + 0.02 * second } } }
          : b)),
      };
      const shared = { staging, statement, pose: movedPose, second, side, seconds, ways: [], moved: [], solids: null, bases: null, unknowns: [] };
      const gotPrepared = preparedMeasure({ ...shared, kept: keptPrepared });
      const gotPlain = AutoMovieKinematicsStatementMeasuring.measure({ ...shared, kept: keptPlain });
      assert.deepEqual(gotPrepared, gotPlain);
    }
    // Prepared measurer sweeps the kept moment pose once across all 5 samples (5x fewer kept value reads).
    assert.ok(preparedKeptReads > 0 && preparedKeptReads * 4 <= plainKeptReads, `prepared=${preparedKeptReads} plain=${plainKeptReads}`);

    // Editing kept invalidates the cached kept scene; restoring matches plain measure.
    const shiftedBase: IAutoMovieResolvedPose = {
      bodies: basePose.bodies.map((b) => (b.body === 1
        ? { ...b, root: { ...b.root, position: { ...b.root.position, x: b.root.position.x + 0.5 } } }
        : b)),
    };
    const editedKept = makeKept(shiftedBase, () => {});
    const common = { staging, statement, pose: basePose, second: 1, side: "right" as const, seconds, ways: [], moved: [], solids: null, bases: null, unknowns: [] };
    assert.deepEqual(preparedMeasure({ ...common, kept: editedKept }), AutoMovieKinematicsStatementMeasuring.measure({ ...common, kept: editedKept }));
    assert.deepEqual(preparedMeasure({ ...common, kept: keptPrepared }), AutoMovieKinematicsStatementMeasuring.measure({ ...common, kept: keptPlain }));
  });
});
