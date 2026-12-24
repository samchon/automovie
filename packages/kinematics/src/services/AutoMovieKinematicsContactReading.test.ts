import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieRigSurface,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsContactReading } from "./AutoMovieKinematicsContactReading";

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
    type: "rig", id, location: { file: "slabs.ts", line: 1, column: 1 }, materials: [material],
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

  test("friction comes from the relation, then from the pair, then from both, and is never assumed", (): void => {
    const read = (a: IAutoMovieRigMaterial, b: IAutoMovieRigMaterial, more: object = {}): number | null =>
      acceptStaged(AutoMovieKinematicsContactReading.read(lay(slab("table", square(1), a), slab("box", square(1), b), {}, undefined, more)))[0]!.at.friction;
    assert.equal(read({ id: "oak", friction: 0.4 }, { id: "wool", friction: 0.8 }, { friction: 0.1 }), 0.1);
    assert.equal(read({ id: "oak", friction: 0.4 }, { id: "wool", friction: 0.8, pairs: [{ with: "oak", friction: 0.3 }] }), 0.3);
    assert.ok(Math.abs(read({ id: "oak", friction: 0.4 }, { id: "wool", friction: 0.8 })! - 0.6) < 1e-12);
    assert.equal(read({ id: "oak", friction: 0.4 }, { id: "wool" }), null);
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

  test("a contact goes with what bears it, and a bearer that turns is refused", (): void => {
    const table: IAutoMovieRig = slab("table", square(1));
    const box: IAutoMovieRig = slab("box", square(0.2));
    const speed: IAutoMovieVector3 = { x: 0.5, y: -0.25, z: 1 };
    const [contact] = acceptStaged(AutoMovieKinematicsContactReading.read({ ...lay(table, box, {}, [curves(0, ORIGIN, speed)]), second: 1 }));
    same(contact!.at.corners, [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], 1, { ...ORIGIN, position: speed });
    const { place, attitude } = contact!.moves!;
    assert.deepEqual(Array.from(place!.coefficients), [-0.5, 0.5, 0, 0, 0.25, -0.25, 0, 0, -1, 1, 0, 0]);
    assert.equal(attitude, null);
    assert.deepEqual(refuseStaged(AutoMovieKinematicsContactReading.read(lay(table, box, {}, [curves(0, ORIGIN, speed, 0.1)]))).map(({ kind }) => kind), ["unsupported"]);
    assert.deepEqual(refuseStaged(AutoMovieKinematicsContactReading.read(lay(table, box, {}, []))).map(({ kind }) => kind), ["missing"]);
  });

  test("a face beside the other one bears nothing and is refused", (): void => {
    const [error] = refuseStaged(AutoMovieKinematicsContactReading.read(lay(slab("table", square(0.5)), slab("box", square(0.2)), { x: { type: "held", value: 0.8 } })));
    assert.equal(error!.kind, "unsupported");
  });
});
