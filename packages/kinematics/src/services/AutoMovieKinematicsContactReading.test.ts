import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieHeightRule,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigFreedom,
  IAutoMovieRigidTransform,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeContactAt } from "../internal/mass-movement/placeContactAt";
import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsContactReading } from "./AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** A plane that leans by 30 degrees about an edge that is no axis of the world. */
const LEANING: IAutoMovieRigidTransform = {
  position: { x: 3, y: 0.8, z: -2 },
  rotation: { x: 0.6 * Math.sin(Math.PI / 12), y: 0, z: 0.8 * Math.sin(Math.PI / 12), w: Math.cos(Math.PI / 12) },
};

function patch(...corners: readonly (readonly [number, number])[]): IAutoMovieRigSurface {
  return { type: "patch", outline: corners.map(([x, z]) => ({ x, z })) };
}

function square(half: number): IAutoMovieRigSurface {
  return patch([-half, -half], [half, -half], [half, half], [-half, half]);
}

/** A rig of one link with one site at its origin. */
function slab(id: string, surface: IAutoMovieRigSurface, material: IAutoMovieRigMaterial = { id }, more: Partial<IAutoMovieRigSite> = {}): IAutoMovieRig {
  return {
    type: "rig", id, materials: [material],
    links: [{ id: "slab", mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } }, solids: [] }],
    sites: [{ id: "face", on: { type: "link", id: "slab", frame: ORIGIN }, surface, material: material.id, ...more }],
  };
}

function curves(body: number, { position, rotation }: IAutoMovieRigidTransform, speed: IAutoMovieVector3 = ORIGIN.position, turning: number = 0): IAutoMovieResolvedPieces {
  const curve = (kind: "place" | "attitude", values: readonly number[], rates: readonly number[]): IAutoMovieStagedCurve => ({
    kind, width: kind === "place" ? 3 : 4, times: Float64Array.of(0, 2), coefficients: Float64Array.from(values.flatMap((value, index) => [value, rates[index]!, 0, 0])),
  });
  return {
    body, interval: { start: 0, end: 2 }, holder: -1, coordinates: [], still: new Float64Array(),
    place: curve("place", [position.x, position.y, position.z], [speed.x, speed.y, speed.z]),
    attitude: curve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], [0, turning, 0, 0]),
  };
}

const FACE: (body: number) => IAutoMovieResolvedFrame = (body) => ({ type: "fixed", body, link: 0, site: 0, transform: ORIGIN });

/** One slab on another one, with the faces toward each other. The first one bears. */
function lay(
  bearer: IAutoMovieRig,
  borne: IAutoMovieRig,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
  pieces: readonly IAutoMovieResolvedPieces[] = [curves(0, LEANING)],
  more: object = {},
): AutoMovieKinematicsContactReading.IProps {
  const { staging, schedule } = relateBodies({ bodies: [{ rig: bearer }, { rig: borne }], relations: [{ id: "bears", a: FACE(0), b: FACE(1) }], end: 2 });
  const [first] = staging.statements;
  const statement = { ...first!.statement, hold: { turnX: { type: "held", value: 180 }, ...hold }, ...more } as typeof first extends undefined ? never : NonNullable<typeof first>["statement"];
  return { staging: { ...staging, statements: [{ ...first!, statement }] }, schedule, pieces, bodies: Int32Array.of(1), phase: 0 };
}

/** Whether the corners are these places of a leaning plane, in any order. */
function same(corners: readonly IAutoMovieVector3[], expected: readonly (readonly [number, number])[], size: number, plane: IAutoMovieRigidTransform = LEANING): void {
  assert.equal(corners.length, expected.length);
  const place = AutoMovieGeometryRigidTransform.preparePoint(plane);
  for (const [x, z] of expected) {
    const wanted: IAutoMovieVector3 = place({ x, y: 0, z });
    assert.ok(corners.some((corner) => Math.hypot(corner.x - wanted.x, corner.y - wanted.y, corner.z - wanted.z) < 1e-9 * Math.max(1, size)), `${x} ${z}`);
  }
}

describe("Contacts of a phase", (): void => {
  const ask = (keep: boolean): AutoMovieKinematicsContactReading.IProps => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant" || (keep && statement.type === "relation")),
    }));
    return { staging, schedule: cutStaged(staging, 6), pieces: [], bodies: Int32Array.of(1), phase: 0 };
  };

  test("a machine stands on both tracks before its own place is known", (): void => {
    const contacts = acceptStaged(AutoMovieKinematicsContactReading.read(ask(true)));
    assert.equal(contacts.length, 2);
    const corners = contacts.flatMap(({ at }) => at.corners);
    for (const corner of corners) assert.ok(Math.abs(corner.y) < 1e-9);
    // Half the width over both tracks is 1.25 metres.
    assert.ok(Math.abs(Math.max(...corners.map(({ x }) => x)) - 1.25) < 1e-9);
    assert.ok(Math.abs(Math.min(...corners.map(({ x }) => x)) + 1.25) < 1e-9);
    for (const { at, moves } of contacts) {
      assert.ok(at.normal !== null && Math.abs(at.normal.y - 1) < 1e-9);
      assert.ok(at.friction !== null && at.friction > 0);
      assert.equal(moves, null);
    }
  });

  test("bodies that are borne together press on nothing between them", (): void => {
    assert.deepEqual(acceptStaged(AutoMovieKinematicsContactReading.read({ ...ask(true), bodies: Int32Array.of(0, 1) })), []);
  });

  test("a flight has no contact and is no error", (): void => {
    assert.deepEqual(acceptStaged(AutoMovieKinematicsContactReading.read(ask(false))), []);
  });

  test.each([0.01, 1, 100])("two faces press where both of them are, at size %s and on a plane that leans", (size): void => {
    const hold = { x: { type: "held", value: 0.4 * size } } as const;
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read(lay(slab("table", square(0.5 * size)), slab("box", square(0.2 * size)), hold)));
    same(contact!.at.corners, [[0.2 * size, -0.2 * size], [0.5 * size, -0.2 * size], [0.5 * size, 0.2 * size], [0.2 * size, 0.2 * size]], size);
    const up: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(LEANING)({ x: 0, y: 1, z: 0 });
    assert.ok(Math.hypot(contact!.at.normal!.x - up.x, contact!.at.normal!.y - up.y, contact!.at.normal!.z - up.z) < 1e-12);
    assert.equal(contact!.moves, null);
  });

  test("a folded frame keeps the original site normal on either side of a contact", (): void => {
    for (const plane of [ORIGIN, LEANING]) {
      const up: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(plane)({ x: 0, y: 1, z: 0 });
      for (const side of [0, 1]) for (const reverse of [false, true]) {
        const ends: IAutoMovieResolvedFrame[] = [0, 1].map((body): IAutoMovieResolvedFrame => ({
          type: "fixed", body, link: 0, site: body === side ? 0 : -1,
          transform: body === side ? { position: ORIGIN.position, rotation: { x: 0, y: 0, z: 1, w: 0 } } : ORIGIN,
        }));
        if (reverse) ends.reverse();
        const related = relateBodies({
          bodies: [{ rig: slab("base", { type: "point" }) }, { rig: slab("load", { type: "point" }) }],
          relations: [{ id: "rests", a: ends[0]!, b: ends[1]! }], end: 2,
        });
        const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({
          ...related, pieces: [curves(0, plane)], bodies: Int32Array.of(1), phase: 0,
        }));
        assert.ok(AutoMovieGeometryVector3.distance(contact!.at.normal!, up) < 1e-12);
        same(contact!.at.corners, [[0, 0]], 1, plane);
      }
    }
  });

  test("a translated frame clips the contact against the unshifted patch", (): void => {
    const asked = lay(slab("base", square(0.5)), slab("load", square(0.2)), {});
    const first = asked.staging.statements[0]!;
    const beside: IAutoMovieResolvedFrame = {
      type: "fixed", body: 0, link: 0, site: 0, transform: { position: { x: 0.4, y: 0, z: 0 }, rotation: ORIGIN.rotation },
    };
    const across: IAutoMovieResolvedFrame = {
      type: "derived", of: [beside], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
      rule: { type: "offset", from: { type: "world" }, by: { position: { x: -0.8, y: 0, z: 0 }, rotation: ORIGIN.rotation } },
    };
    const read = (frame: IAutoMovieResolvedFrame): readonly IAutoMovieVector3[] =>
      acceptStaged(AutoMovieKinematicsContactReading.read({
        ...asked, staging: { ...asked.staging, statements: [{ ...first, frames: [frame, FACE(1)] }] },
      }))[0]!.at.corners;
    same(read(beside), [[0.2, -0.2], [0.5, -0.2], [0.5, 0.2], [0.2, 0.2]], 1);
    same(read(across), [[-0.5, -0.2], [-0.2, -0.2], [-0.2, 0.2], [-0.5, 0.2]], 1);
  });

  test("which of two bodies is called the first one changes nothing", (): void => {
    const asked = lay(slab("table", square(0.5)), slab("box", square(0.2)), { x: { type: "held", value: 0.4 } });
    const [first] = asked.staging.statements;
    // Seen from the second face, which is turned by half a turn about its X axis, the first one lies at -0.4.
    const statement = { ...first!.statement, hold: { x: { type: "held", value: -0.4 }, turnX: { type: "held", value: 180 } } } as NonNullable<typeof first>["statement"];
    const turned = { ...asked, staging: { ...asked.staging, statements: [{ ...first!, statement, frames: [FACE(1), FACE(0)] }] } };
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read(turned));
    same(contact!.at.corners, [[0.2, -0.2], [0.5, -0.2], [0.5, 0.2], [0.2, 0.2]], 1);
  });

  test("an edge presses along a line, a point in one place and a tilted face with its edge", (): void => {
    const table: IAutoMovieRig = slab("table", square(0.5));
    const read = (surface: IAutoMovieRigSurface, hold: AutoMovieResolvedNumbers<IAutoMovieDirections>): readonly IAutoMovieVector3[] =>
      acceptStaged(AutoMovieKinematicsContactReading.read(lay(table, slab("thing", surface), hold)))[0]!.at.corners;
    same(read({ type: "line", points: [{ x: -0.3, y: 0, z: 0 }, { x: 0.9, y: 0, z: 0 }], closed: false, radius: 0.02 }, {}), [[-0.3, 0], [0.5, 0]], 1);
    same(read({ type: "point" }, { z: { type: "held", value: 0.1 } }), [[0, 0.1]], 1);
    // Turned by 150 degrees about X, the edge at z = 0.2 is the lowest and lies on the other side.
    const away: number = 0.2 * Math.cos((5 * Math.PI) / 6);
    same(read(square(0.2), { turnX: { type: "held", value: 150 } }), [[-0.2, away], [0.2, away]], 1);
  });

  test("a hollow outline bears only where it is", (): void => {
    const corner: IAutoMovieRigSurface = patch([0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]);
    const hold = { x: { type: "held", value: 1 }, z: { type: "held", value: 1 } } as const;
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read(lay(slab("corner", corner), slab("box", square(0.5)), hold)));
    same(contact!.at.corners, [[0.5, 0.5], [1.5, 0.5], [1.5, 1], [1, 1.5], [0.5, 1.5]], 1);
  });

  test("the part that is pressed by habit stays within what bears", (): void => {
    const box: IAutoMovieRig = slab("box", square(0.2), { id: "box" }, { habit: [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([x, z]) => ({ x: x!, y: 0, z: z! })) });
    const read = (x: number): readonly IAutoMovieVector3[] | null =>
      acceptStaged(AutoMovieKinematicsContactReading.read(lay(slab("table", square(0.5)), box, { x: { type: "held", value: x } })))[0]!.at.habit;
    same(read(0.45)!, [[0.35, -0.1], [0.5, -0.1], [0.5, 0.1], [0.35, 0.1]], 1);
    assert.equal(read(0.65), null);
  });

  test("friction comes from the relation, then from the pair, then from both, then from the one side that states it", (): void => {
    const read = (a: IAutoMovieRigMaterial, b: IAutoMovieRigMaterial, more: object = {}): number | null =>
      acceptStaged(AutoMovieKinematicsContactReading.read(lay(slab("table", square(1), a), slab("box", square(1), b), {}, undefined, more)))[0]!.at.friction;
    assert.equal(read({ id: "oak", friction: 0.4 }, { id: "wool", friction: 0.8 }, { friction: 0.1 }), 0.1);
    assert.equal(read({ id: "oak", friction: 0.4 }, { id: "wool", friction: 0.8, pairs: [{ with: "oak", friction: 0.3 }] }), 0.3);
    assert.ok(Math.abs(read({ id: "oak", friction: 0.4 }, { id: "wool", friction: 0.8 })! - 0.6) < 1e-12);
    assert.equal(read({ id: "oak", friction: 0.4 }, { id: "wool" }), 0.4);
    assert.equal(read({ id: "oak" }, { id: "wool" }), null);
  });

  test("the lesser limit of both sides counts, and a load as it is stated", (): void => {
    const table: IAutoMovieRig = slab("table", square(1), { id: "oak" }, { load: 900, pull: 50 });
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read(lay(table, slab("box", square(1), { id: "wool" }, { load: 400 }), {}, undefined, { load: { type: "share", share: 0.25 } })));
    const { most, pull, share, force } = contact!.at;
    assert.deepEqual({ most, pull, share, force }, { most: 400, pull: 50, share: 0.25, force: null });
  });

  test("a direction that is open is read from the movement, and without one it is missing", (): void => {
    const asked = lay(slab("table", square(1)), slab("box", square(0.2)), { x: { type: "open" } });
    assert.deepEqual(refuseStaged(AutoMovieKinematicsContactReading.read(asked)).map(({ kind }) => kind), ["missing"]);
    const over: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(LEANING)({ position: { x: 0.1, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } });
    const along: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(LEANING)({ x: 0.25, y: 0, z: 0 });
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ ...asked, pieces: [...asked.pieces, curves(1, over, along)], second: 2 }));
    same(contact!.at.corners, [[0.4, -0.2], [0.8, -0.2], [0.8, 0.2], [0.4, 0.2]], 1);
  });

  test("a contact goes with what bears it, and a bearer without a movement is missing", (): void => {
    const table: IAutoMovieRig = slab("table", square(1));
    const box: IAutoMovieRig = slab("box", square(0.2));
    const speed: IAutoMovieVector3 = { x: 0.5, y: -0.25, z: 1 };
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ ...lay(table, box, {}, [curves(0, ORIGIN, speed)]), second: 1 }));
    same(contact!.at.corners, [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], 1, { ...ORIGIN, position: speed });
    const { place, attitude } = contact!.moves!;
    assert.deepEqual(Array.from(place!.coefficients), [-0.5, 0.5, 0, 0, 0.25, -0.25, 0, 0, -1, 1, 0, 0]);
    assert.equal(attitude, null);
    assert.deepEqual(refuseStaged(AutoMovieKinematicsContactReading.read(lay(table, box, {}, []))).map(({ kind }) => kind), ["missing"]);
  });

  /** A box that lies face down on a table at the origin and goes along X by the pieces of a cubic, each one a second long. */
  const slideBox = (rows: readonly (readonly number[])[], half: number = 1, more: object = {}): AutoMovieKinematicsMassMovement.IContact => {
    const stuff = (id: string): IAutoMovieRigMaterial => ({ id, friction: 0.6, sliding: 0.4 });
    const over: IAutoMovieResolvedPieces = curves(1, { position: ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } });
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.from({ length: rows.length + 1 }, (_, second) => (2 * second) / rows.length),
      coefficients: Float64Array.from(rows.flatMap((row) => [...[0, 1, 2, 3].map((order) => row[order] ?? 0), 0, 0, 0, 0, 0, 0, 0, 0])),
    };
    const asked = lay(slab("table", square(half), stuff("oak")), slab("box", square(0.2), stuff("wool")), { x: { type: "open" } }, [curves(0, ORIGIN), { ...over, place }]);
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ ...asked, ...more }));
    return contact!;
  };

  test("a box slides until it comes to rest, its contact goes with it, and behind that it holds", (): void => {
    const { at, moves, slides } = slideBox([[0, 1, -0.5], [0.5]], 5);
    assert.ok(Math.abs(at.friction! - 0.6) < 1e-12);
    assert.deepEqual(slides?.map(({ interval }) => interval), [{ start: 0, end: 1 }]);
    const [{ against, friction }] = slides as readonly [AutoMovieKinematicsMassMovement.ISlide];
    assert.ok(Math.abs(friction - 0.4) < 1e-12);
    const [way, shift]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
    for (const second of [0, 0.3, 1]) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(against, second, "left", way);
      assert.ok(Math.hypot(way[0]! + 1, way[1]!, way[2]!) < 1e-9);
    }
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(moves!.place!, 2, "left", shift);
    assert.ok(Math.hypot(shift[0]! - 0.5, shift[1]!, shift[2]!) < 1e-9);
  });

  test("a way within twice the tolerance is no slip, nobody tells one who does not ask, and a direction that is open says nothing", (): void => {
    assert.equal(slideBox([[0, 0.0045]]).slides, undefined);
    assert.equal(slideBox([[0, 0.0055]]).slides?.length, 1);
    assert.equal(slideBox([[0, 0.5]], 5, { slips: false }).slides, undefined);
    assert.equal(slideBox([[0]]).slides, undefined);
  });

  test("a box that whirls round within a moment may slide unseen, which is told, and one that does not turn may not", (): void => {
    const stuff = (id: string): IAutoMovieRigMaterial => ({ id, friction: 0.6, sliding: 0.4 });
    // Its middle creeps by 0.2 micrometres, so every reading is slower than a slip that counts.
    const creeping: IAutoMovieResolvedPieces = curves(1, { position: ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } }, { x: 1e-7, y: 0, z: 0 });
    // Face down and turned about the vertical by atan2(1e-4, 1 - t) twice, which goes round near 1 s at up to 2e4 rad/s.
    const whirl: IAutoMovieStagedCurve = {
      ...creeping.attitude!, coefficients: Float64Array.of(1, -1, 0, 0, 0, 0, 0, 0, 1e-4, 0, 0, 0, 0, 0, 0, 0),
    };
    const open = (attitude: IAutoMovieStagedCurve): number => {
      const result = AutoMovieKinematicsContactReading.read(lay(
        slab("table", square(1), stuff("oak")), slab("box", square(0.2), stuff("wool")), { x: { type: "open" } },
        [curves(0, ORIGIN), { ...creeping, attitude }],
      ));
      assert.equal(acceptStaged(result)[0]!.slides, undefined);
      return (result.warnings ?? []).filter(({ kind, reason }) =>
        kind === "undecided" && reason.includes("a short slide between them is not ruled out")).length;
    };
    assert.equal(open(whirl), 1);
    assert.equal(open(creeping.attitude!), 0);
  });

  test("a box that slides over the edge leaves its contact where the table bears it", (): void => {
    const { moves, slides } = slideBox([[0.4, 0.2]], 0.5);
    assert.equal(slides?.length, 1);
    assert.ok(!moves?.place || moves.place.coefficients.every((value) => value === 0));
  });

  /** A wheel of 0.3 m that goes along X at 0.6 m/s for 2 seconds. */
  const roll = (turning: number, strength?: NonNullable<IAutoMovieRigFreedom["strength"]>, level: object = {}): AutoMovieKinematicsMassMovement.IContact => {
    const drawn: IAutoMovieRig = drawWheel({ kind: "cylinder", radius: 0.3 });
    const rig: IAutoMovieRig = !strength ? drawn : {
      ...drawn, joints: drawn.joints!.map((joint) => (joint.motion.type !== "axes" ? joint : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, strength })) } })),
    };
    const { staging, schedule, motion } = playStated({
      end: 2, bodies: [{ id: "ground", rig: GROUND_RIG, fixed: true }, { id: "cart", rig, place: [[0, 0.6], 0.3, 0], values: { hub: [0, turning] } }],
      statements: [{
        type: "relation", id: "tread", meet: "surfaces", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body: "cart", frame: "tread" },
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" }, ...level },
      }],
    });
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ staging, schedule, pieces: viewPieces(staging, motion), bodies: Int32Array.of(1), phase: 0 }));
    return contact!;
  };
  const ROLLS: number = (-2 * 180) / Math.PI;

  test("the contact of a wheel goes with the point below its middle, and slides where a wheel that may slip does not turn", (): void => {
    const rolls = roll(ROLLS);
    assert.equal(rolls.slides, undefined);
    const shift: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(rolls.moves!.place!, 2, "left", shift);
    assert.ok(Math.hypot(shift[0]! - 1.2, shift[1]!, shift[2]!) < 1e-6);
    assert.equal(rolls.moves!.attitude, null);
    // Held along the way, it has to roll. That it does not is a miss of its statement and no slide.
    assert.equal(roll(0).slides, undefined);
    const [skid] = roll(0, undefined, { x: { type: "open" } }).slides ?? [];
    assert.deepEqual(skid?.interval, { start: 0, end: 2 });
    // Rubber states 0.8 and the ground 0.9, and neither a number for motion.
    assert.ok(Math.abs(skid!.friction - 0.85) < 1e-12 && Math.abs(skid!.against.coefficients[0]! + 1) < 1e-9);
  });

  test("an axle passes on its strength over the radius, nothing when it is free, and an unknown one has no bound", (): void => {
    const read = (curve: IAutoMovieStagedCurve | null): number => curve!.coefficients[0]!;
    const driven = roll(ROLLS, { raising: { most: 30 }, lowering: { most: 60 } }).passes!;
    // A force along -X raises the turn about +Z, for the ground lies below.
    assert.ok(Math.abs(read(driven.along) + 1) < 1e-9);
    assert.ok(Math.abs(read(driven.most) - 100) < 1e-6 && Math.abs(read(driven.least) + 200) < 1e-6);
    const free = roll(ROLLS, { raising: { most: 0 }, lowering: { most: 0 } }).passes!;
    assert.ok(Math.abs(read(free.most)) < 1e-6 && Math.abs(read(free.least)) < 1e-6);
    const unknown = roll(ROLLS).passes!;
    assert.deepEqual([unknown.least, unknown.most], [null, null]);
  });

  /** The greatest distance of a corner from where the bearer has it, over the whole phase. */
  function strayed({ at, moves }: AutoMovieKinematicsMassMovement.IContact, second: number, frame: (second: number) => IAutoMovieRigidTransform): number {
    const locals: readonly IAutoMovieVector3[] = at.corners.map(AutoMovieGeometryRigidTransform.prepareLocalPoint(frame(second)));
    let most: number = 0;
    for (let step: number = 0; step <= 200; ++step) {
      const now: number = step / 100;
      const [place, turn]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(4)];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(moves!.place!, now, "right", place);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(moves!.attitude!, now, "right", turn);
      const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! });
      const follow = AutoMovieGeometryRigidTransform.preparePoint({ position: { x: place[0]!, y: place[1]!, z: place[2]! }, rotation });
      const truth = AutoMovieGeometryRigidTransform.preparePoint(frame(now));
      for (const [index, corner] of at.corners.entries()) most = Math.max(most, AutoMovieGeometryVector3.distance(follow(corner), truth(locals[index]!)));
    }
    return most;
  }

  test("a bearer that turns is followed within the tolerance", (): void => {
    const speed: IAutoMovieVector3 = { x: 0.5, y: -0.25, z: 1 };
    for (const [second, turning] of [[0, 0.1], [1, 1], [2, -3]] as const) {
      const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ ...lay(slab("table", square(1)), slab("box", square(0.2)), {}, [curves(0, ORIGIN, speed, turning)]), second }));
      const most: number = strayed(contact!, second, (now) => ({
        position: AutoMovieGeometryVector3.scale(speed, now), rotation: AutoMovieGeometryQuaternion.normalize({ x: 0, y: turning * now, z: 0, w: 1 }),
      }));
      assert.ok(most <= 0.005, `${turning}: ${most}`);
    }
  });

  test("a bearer that moves by a joint is followed about that joint", (): void => {
    const table: IAutoMovieRig = slab("table", square(1));
    const hinged: IAutoMovieRig = {
      ...table, links: [{ ...table.links[0]!, id: "post" }, table.links[0]!],
      joints: [{
        id: "hinge", parent: "post", child: "slab", frame: ORIGIN,
        motion: { type: "axes", axes: [{ id: "along", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      }],
    };
    const swing: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 30, -20, 5) };
    const root: IAutoMovieResolvedPieces = { ...curves(0, LEANING), coordinates: [swing], still: new Float64Array(1) };
    const asked = lay(hinged, slab("box", square(0.2)), {}, [root]);
    const [first] = asked.staging.statements;
    const on: IAutoMovieResolvedFrame = { type: "fixed", body: 0, link: 1, site: 0, transform: ORIGIN };
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ ...asked, staging: { ...asked.staging, statements: [{ ...first!, frames: [on, FACE(1)] }] } }));
    const most: number = strayed(contact!, 0, (now) => {
      const angle: number = ((30 * now - 20 * now * now + 5 * now * now * now) * Math.PI) / 360;
      return AutoMovieGeometryRigidTransform.prepareCompose(LEANING)({ position: ORIGIN.position, rotation: { x: 0, y: 0, z: Math.sin(angle), w: Math.cos(angle) } });
    });
    assert.ok(most <= 0.005, `${most}`);
  });

  /** A rig of one link whose only site is the whole surface of its solid. */
  function block(id: string, solid: IAutoMovieRigSolid): IAutoMovieRig {
    const plain: IAutoMovieRig = slab(id, { type: "solid", solid: solid.id }, { id: "stuff" });
    return { ...plain, links: [{ ...plain.links[0]!, solids: [solid] }] };
  }

  const base = { material: "stuff", transform: ORIGIN } as const;

  test("a wheel presses along its lowest line, a drum with its rim and a ball in one place", (): void => {
    const read = (solid: IAutoMovieRigSolid, y: number): readonly IAutoMovieVector3[] =>
      acceptStaged(AutoMovieKinematicsContactReading.read(lay(slab("table", square(0.5)), block("thing", solid), { x: { type: "held", value: 0.1 }, y: { type: "held", value: y } })))[0]!.at.corners;
    const lying: IAutoMovieRigidTransform = { position: ORIGIN.position, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } };
    same(read({ ...base, kind: "cylinder", id: "wheel", transform: lying, radius: 0.3, halfLength: 0.2 }, 0.3), [[-0.1, 0], [0.3, 0]], 1);
    same(read({ ...base, kind: "sphere", id: "ball", radius: 0.3 }, 0.3), [[0.1, 0]], 1);
    same(read({ ...base, kind: "box", id: "crate", halfExtents: { x: 0.2, y: 0.1, z: 0.3 } }, 0.1), [[-0.1, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.1, 0.3]], 1);
    const rim: readonly IAutoMovieVector3[] = read({ ...base, kind: "cylinder", id: "drum", radius: 0.3, halfLength: 0.2 }, 0.2);
    assert.ok(rim.length >= 8);
    const middle: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(LEANING)({ x: 0.1, y: 0, z: 0 });
    for (const corner of rim) assert.ok(Math.abs(AutoMovieGeometryVector3.distance(corner, middle) - 0.3) < 1e-9);
  });

  test("two solids without a flat site meet in what lies on the plane between them", (): void => {
    const table: IAutoMovieRig = block("table", { ...base, kind: "box", id: "top", halfExtents: { x: 0.5, y: 0.1, z: 0.5 } });
    const crate: IAutoMovieRig = block("crate", { ...base, kind: "box", id: "crate", halfExtents: { x: 0.2, y: 0.2, z: 0.2 } });
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read(lay(table, crate, { x: { type: "held", value: 0.4 }, y: { type: "held", value: 0.3 } })));
    const top: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(LEANING)({ position: { x: 0, y: 0.1, z: 0 }, rotation: ORIGIN.rotation });
    same(contact!.at.corners, [[0.2, -0.2], [0.5, -0.2], [0.5, 0.2], [0.2, 0.2]], 1000, top);
    const up: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(LEANING)({ x: 0, y: 1, z: 0 });
    assert.ok(AutoMovieGeometryVector3.distance(contact!.at.normal!, up) < 1e-6);
  });

  test.each([-1, 1])("the final displacement of a bearer stays relative to the contact anchor in direction %i", (sign) => {
    const bearer = curves(0, ORIGIN);
    const step = sign * 0.125;
    const place = {
      ...bearer.place!, times: Float64Array.of(0, 0.5),
      repeats: { count: 2, rise: new Float64Array(3) },
      terminal: Float64Array.of(step, 0, 0),
    };
    const props = {
      ...lay(slab("floor", square(1)), slab("crate", square(0.25)), {}, [{ ...bearer, place }]),
      slips: false,
    };
    const read = AutoMovieKinematicsContactReading.prepare(props);
    for (const second of [1.5, 0, 1, 0.5, 1.5]) {
      const prepared = read(second);
      assert.deepEqual(prepared, AutoMovieKinematicsContactReading.read({ ...props, second }));
      const { moves, at } = acceptStaged(prepared)[0]!;
      assert.ok(moves?.place);
      const anchor = second < 1 ? 0 : step;
      same(at.corners, [[-0.25, -0.25], [-0.25, 0.25], [0.25, -0.25], [0.25, 0.25]], 1,
        { ...ORIGIN, position: { x: anchor, y: 0, z: 0 } });
      const offset = new Float64Array(3);
      for (const [side, x] of [["left", 0], ["right", step]] as const) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(moves.place, 1, side, offset);
        assert.equal(anchor + offset[0]!, x);
      }
    }
  });

  test.each([8, 16])("%i solid contact anchors keep their own poses across seeks and a shape edit", (count) => {
    const deck = block("deck", { ...base, kind: "box", id: "top", halfExtents: { x: 0.5, y: 0.1, z: 0.5 } });
    const props = (width: number) => lay(
      deck,
      block("crate", { ...base, kind: "box", id: "crate", halfExtents: { x: width, y: 0.2, z: 0.2 } }),
      { y: { type: "held", value: 0.3 } },
      [curves(0, ORIGIN, { x: 0.25, y: 0, z: 0 })],
    );
    const original = props(0.2);
    const edit = props(0.125);
    const read = AutoMovieKinematicsContactReading.prepare(original);
    const changed = AutoMovieKinematicsContactReading.prepare(edit);
    const first = read(0);
    for (let i = 0; i < count; ++i) {
      const second = i % 2 ? i / count : 2 - i / count;
      for (const [reader, input, width] of [[read, original, 0.2], [changed, edit, 0.125]] as const) {
        const result = reader(second);
        assert.deepEqual(result, AutoMovieKinematicsContactReading.read({ ...input, second }));
        assert.ok(result.success);
        const x = second * 0.25;
        same(result.value[0]!.at.corners, [
          [x - width, -0.2], [x + width, -0.2], [x + width, 0.2], [x - width, 0.2],
        ], 1, { ...ORIGIN, position: { x: 0, y: 0.1, z: 0 } });
      }
    }
    assert.deepEqual(first, AutoMovieKinematicsContactReading.read(original));
    assert.deepEqual(read(0), first);
  });

  test("a sliding patch loses pressure over a terrain hole and beyond its border", (): void => {
    const ring = (half: number) => [
      { x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half },
    ];
    const ground = block("ground", {
      kind: "terrain", id: "earth", material: "stuff",
      ground: {
        kind: "ground", spaceId: "outside", surfaceId: "earth", key: "earth",
        rule: { kind: "constant", value: 0 }, boundary: ring(1), holes: [ring(0.25).reverse()],
      },
    });
    const pad = curves(1, {
      position: { x: -0.75, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 },
    }, { x: 1, y: 0, z: 0 });
    const read = AutoMovieKinematicsContactReading.prepare(lay(
      ground, slab("pad", square(0.125)), { x: { type: "open" } }, [curves(0, ORIGIN), pad],
    ));
    for (const anchor of [0, 1.5]) {
      const [contact] = acceptStaged(read(anchor));
      assert.ok(contact);
      for (const second of [0.75, 2]) {
        assert.equal(placeContactAt(contact, second, second === 2 ? "left" : "right"), null);
        assert.ok(refuseStaged(read(second)).some(({ kind }) => kind === "conflict"));
      }
      for (const [second, left, right] of [[0.5, -0.375, -0.25], [1, 0.25, 0.375], [1.75, 0.875, 1]] as const) {
        const expected = [[left, -0.125], [right, -0.125], [right, 0.125], [left, 0.125]] as const;
        same(placeContactAt(contact, second, "right")!.corners, expected, 1, ORIGIN);
        same(acceptStaged(read(second))[0]!.at.corners, expected, 1, ORIGIN);
      }
    }
  });

  test("a face stands on a ground that a height rule gives, and presses its highest places alone", (): void => {
    const ground = (rule: IAutoMovieHeightRule): IAutoMovieRig => block("ground", {
      kind: "terrain", id: "earth", material: "stuff",
      ground: { kind: "ground", spaceId: "outside", surfaceId: "earth", key: "earth", rule, boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }], holes: [] },
    });
    const read = (rule: IAutoMovieHeightRule): AutoMovieKinematicsMassMovement.IContact =>
      acceptStaged(AutoMovieKinematicsContactReading.read(lay(ground(rule), slab("box", square(0.2)), { x: { type: "held", value: 0.3 }, y: { type: "held", value: 0.5 } }, [curves(0, ORIGIN)])))[0]!;
    const above: IAutoMovieRigidTransform = { position: { x: 0, y: 0.5, z: 0 }, rotation: ORIGIN.rotation };
    const level = read({ kind: "constant", value: 0.5 });
    same(level.at.corners, [[0.1, -0.2], [0.5, -0.2], [0.5, 0.2], [0.1, 0.2]], 1, above);
    assert.ok(AutoMovieGeometryVector3.distance(level.at.normal!, { x: 0, y: 1, z: 0 }) < 1e-12);
    // It rises along X, so the face lies on the ground with the edge that is farthest along X.
    same(read({ kind: "plane", originHeight: 0.4, slopeX: 0.2, slopeZ: 0 }).at.corners, [[0.5, -0.2], [0.5, 0.2]], 1, above);
  });

  test("two edges press where they cross, and along their overlap when they are parallel", (): void => {
    const edge = (id: string, from: IAutoMovieVector3, to: IAutoMovieVector3, radius: number = 0): IAutoMovieRig => slab(id, { type: "line", points: [from, to], closed: false, radius });
    const beam: IAutoMovieRig = edge("beam", { x: -0.5, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 });
    const across = acceptStaged(AutoMovieKinematicsContactReading.read(lay(beam, edge("rail", { x: 0.1, y: 0, z: -1 }, { x: 0.1, y: 0, z: 1 }), {})))[0]!.at;
    same(across.corners, [[0.1, 0]], 1);
    const up: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(LEANING)({ x: 0, y: 1, z: 0 });
    assert.ok(AutoMovieGeometryVector3.distance(across.normal!, up) < 1e-9);
    same(acceptStaged(AutoMovieKinematicsContactReading.read(lay(beam, edge("rail", { x: 0, y: 0, z: 0 }, { x: 0.9, y: 0, z: 0 }), {})))[0]!.at.corners, [[0, 0], [0.5, 0]], 1);
    // Two round bars touch between their middles.
    const bars = acceptStaged(AutoMovieKinematicsContactReading.read(lay(
      edge("low", { x: -0.5, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }, 0.1), edge("high", { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }, 0.2), { y: { type: "held", value: 0.3 } },
    )))[0]!.at;
    same(bars.corners, [[0, 0]], 1, AutoMovieGeometryRigidTransform.prepareCompose(LEANING)({ position: { x: 0, y: 0.1, z: 0 }, rotation: ORIGIN.rotation }));
  });

  test("a frame between two others may be borne, and one between both sides has no side", (): void => {
    const asked = lay(slab("table", square(0.5)), slab("box", square(0.2)), { x: { type: "held", value: 0.2 } });
    const [first] = asked.staging.statements;
    const between = (...of: readonly IAutoMovieResolvedFrame[]): IAutoMovieResolvedFrame => ({
      type: "derived", of, bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
      rule: { type: "between", members: of.map(() => ({ frame: { type: "world" }, weight: 1 })) },
    });
    const read = (b: IAutoMovieResolvedFrame): ReturnType<typeof AutoMovieKinematicsContactReading.read> =>
      AutoMovieKinematicsContactReading.read({ ...asked, staging: { ...asked.staging, statements: [{ ...first!, frames: [FACE(0), b] }] } });
    const beside: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: 0, site: -1, transform: { position: { x: 0.1, y: 0, z: 0 }, rotation: ORIGIN.rotation } };
    same(acceptStaged(read(between(FACE(1), beside)))[0]!.at.corners, [[0.2, 0]], 1);
    assert.deepEqual(refuseStaged(read(between(FACE(0), FACE(1)))).map(({ kind }) => kind), ["conflict"]);
  });

  test("a face beside the other one is told, and presses at its own place", (): void => {
    const read = AutoMovieKinematicsContactReading.read(lay(slab("table", square(0.5)), slab("box", square(0.2)), { x: { type: "held", value: 0.8 } }));
    assert.deepEqual(refuseStaged(read).map(({ kind }) => kind), ["conflict"]);
    same(read.value[0]!.at.corners, [[0.8, 0]], 1);
  });

  test("prepare lazily prepares one phase once across N=8/16 reads, skips slips when slips:false, and matches fresh across edit and restore", (): void => {
    for (const count of [8, 16]) {
      const asked = lay(slab("table", square(0.5)), slab("box", square(0.2)), { x: { type: "held", value: 0.1 } });
      let scheduleReads = 0;
      let phaseReads = 0;
      const watchedSchedule = {
        ...asked.schedule,
        phases: asked.schedule.phases.map((p) => ({
          ...p,
          get relations(): Int32Array {
            ++phaseReads;
            return p.relations;
          },
        })),
      };
      const readAt = AutoMovieKinematicsContactReading.prepare({
        ...asked,
        get schedule() { ++scheduleReads; return watchedSchedule; },
        slips: false,
      });
      assert.equal(scheduleReads, 0);
      assert.equal(phaseReads, 0);
      const first = acceptStaged(readAt(0));
      assert.deepEqual(acceptStaged(readAt()), first);
      const afterFirst = phaseReads;
      assert.ok(afterFirst > 0);
      for (let i = 0; i < count; ++i) {
        const second = (i + 1) / (count + 1);
        const actual = acceptStaged(readAt(second));
        const expected = acceptStaged(AutoMovieKinematicsContactReading.read({ ...asked, second, slips: false }));
        assert.deepEqual(actual, expected);
        assert.equal(actual[0]!.slides, undefined);
      }
      assert.deepEqual(acceptStaged(readAt()), first);
      assert.equal(phaseReads, afterFirst);
      // Edit and restore parity against fresh read.
      const edited = lay(slab("table", square(0.5)), slab("box", square(0.2)), { x: { type: "held", value: 0.25 } });
      const editedOut = acceptStaged(AutoMovieKinematicsContactReading.prepare({ ...edited, slips: false })(0.5));
      assert.notDeepEqual(editedOut, first);
      const restoredOut = acceptStaged(AutoMovieKinematicsContactReading.prepare({ ...asked, slips: false })(0.5));
      assert.deepEqual(restoredOut, acceptStaged(AutoMovieKinematicsContactReading.read({ ...asked, second: 0.5, slips: false })));
    }
  });

  test("emits an undecided warning when a turning bearer exceeds time-tolerance angular resolution", (): void => {
    const table: IAutoMovieRig = slab("table", square(1));
    const hinged: IAutoMovieRig = {
      ...table,
      links: [{ ...table.links[0]!, id: "post" }, table.links[0]!],
      joints: [{
        id: "hinge", parent: "post", child: "slab", frame: ORIGIN,
        motion: { type: "axes", axes: [{ id: "along", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      }],
    };
    // 720 deg/s spin over 2 s with time tolerance 0.5 s violates the 180 deg quarter-turn step bound at minSpan.
    const fastSpin: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 720, 0, 0) };
    const root: IAutoMovieResolvedPieces = { ...curves(0, LEANING), coordinates: [fastSpin], still: new Float64Array(1) };
    const asked = lay(hinged, slab("box", square(0.2)), {}, [root]);
    const [first] = asked.staging.statements;
    const on: IAutoMovieResolvedFrame = { type: "fixed", body: 0, link: 1, site: 0, transform: ORIGIN };
    const coarse = {
      ...asked,
      staging: {
        ...asked.staging,
        staging: {
          ...asked.staging.staging,
          tolerance: { ...asked.staging.staging.tolerance, time: 0.5 },
        },
        statements: [{ ...first!, frames: [on, FACE(1)] }],
      },
    };
    const result = AutoMovieKinematicsContactReading.read(coarse);
    assert.equal(result.success, true);
    assert.ok((result.warnings ?? []).some((w) => w.kind === "undecided"));
  });
});
