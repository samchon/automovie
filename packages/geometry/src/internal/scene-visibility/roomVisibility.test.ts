import assert from "node:assert/strict";
import type { IAutoMovieBuiltEnvironment, IAutoMovieQuaternion, IAutoMovieRoomVisibility, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { canonicalDrawingCell as drawingCell } from "../test/engine/canonicalDrawingCell";
import { canonicalDrawingEnvironment as drawingEnvironment } from "../test/engine/canonicalDrawingEnvironment";
import { roomVisibility } from "./roomVisibility";

/** In the hall cell, 10 x 3 x 6 m from the origin. */
const IN_HALL: IAutoMovieVector3 = { x: 5, y: 1.5, z: 3 };

/** In the roof deck cell, 10 x 0.5 x 6 m from (0, 3, 0). */
const IN_DECK: IAutoMovieVector3 = { x: 5, y: 3.2, z: 3 };

/** Far from every space. */
const OUTSIDE: IAutoMovieVector3 = { x: 50, y: 50, z: 50 };

/**
 * The atelier without any opening or connector, so no sight line joins its
 * rooms.
 */
function sealed(): IAutoMovieBuiltEnvironment {
  return {
    ...drawingEnvironment(),
    openings: [],
    connectors: [],
  };
}

describe("Room visibility", (): void => {
  /**
   * `roomVisibility` hides the spaces that no declared sight line can reach from
   * the camera's cell, conservatively.
   *
   * Scenarios, on the atelier (a hall and a roof deck under a building, a stair
   * between them, openings in the hall's wall):
   *
   * 1. A camera in the hall is in an interior placement of "hall", and the stair
   *    joins the deck, so nothing is hidden and nothing is inconclusive.
   * 2. With no opening and no connector, the roof deck is unreachable from the hall
   *    and is hidden, the hall and its containing site kept.
   * 3. A camera in the roof deck of the sealed atelier hides the hall instead.
   * 4. A camera outside every leaf keeps all spaces visible and returns an exterior
   *    placement with an inconclusive result.
   */
  test("roomVisibility hides the spaces that no declared sight line can reach from the camera's cell, conservatively", (): void => {
    const connected: IAutoMovieRoomVisibility =
      roomVisibility({
        environment: drawingEnvironment(),
        camera: IN_HALL,
      });
    assert.deepEqual([
        connected.camera,
        connected.cameraPlacement,
        connected.hidden,
        connected.inconclusive,
      ], ["hall", "interior", [], null], "a connected camera");
    const apart: IAutoMovieRoomVisibility =
      roomVisibility({
        environment: sealed(),
        camera: IN_HALL,
      });
    assert.deepEqual([apart.camera, apart.hidden, apart.visible], ["hall", ["roof-deck"], ["hall", "site"]], "a sealed hall");
    const deck: IAutoMovieRoomVisibility =
      roomVisibility({
        environment: sealed(),
        camera: IN_DECK,
      });
    assert.deepEqual([deck.camera, deck.hidden], ["roof-deck", ["hall"]], "a sealed roof deck");
    const outside: IAutoMovieRoomVisibility =
      roomVisibility({
        environment: drawingEnvironment(),
        camera: OUTSIDE,
      });
    assert.ok(outside.camera === null &&
        outside.cameraPlacement === "exterior" &&
        outside.hidden.length === 0 &&
        outside.visible.length === 3 &&
        outside.inconclusive !== null, "an exterior camera");
  });

  /**
   * Three rooms of 4 m in a row along X, with a door from z = 0 to 1 m in the
   * first wall and one from z = 3 to 4 m in the second.
   *
   * From (2, 0.5) the line past the far edge of the first door rises 0.5 m in at
   * least 1.9 m, so it stands at z = 2.1 m at most when it meets the second
   * wall, 0.9 m short of its door. From (3.5, 0.1) it rises 0.9 m in 0.5 m and
   * passes the second door. Turning the row and the camera changes nothing.
   */
  for (const turn of [
    { x: 0, y: 0, z: 0, w: 1 },
    AutoMovieGeometryQuaternion.normalize({ x: 1, y: 2, z: -1, w: 3 }),
  ]) {
    const place = (x: number, z: number): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(turn, { x, y: 1.5, z });
    const look = (x: number, z: number): IAutoMovieRoomVisibility =>
      roomVisibility({ environment: row(turn), camera: place(x, z) });

    test("a room behind two doors is hidden unless one line passes both", (): void => {
      assert.deepEqual(look(2, 0.5).hidden, ["c"]);
      assert.deepEqual(look(3.5, 0.1).hidden, []);
    });

    test("a picture that looks away from the door hides what lies behind it", (): void => {
      const quarter: number = Math.SQRT1_2;
      const seen = (y: number): string[] =>
        roomVisibility({
          environment: row(turn),
          camera: place(3.5, 0.5),
          view: {
            rotation: AutoMovieGeometryQuaternion.multiply(turn, {
              x: 0, y, z: 0, w: quarter,
            }),
            fovY: 20,
            aspect: 16 / 9,
          },
        }).visible;
      // Looking down -Z, a quarter turn to the right faces +X. The picture then
      // spreads by 0.31 per metre, and the second door needs 2.5 m in 4.5 m.
      assert.deepEqual(seen(-quarter), ["a", "b"]);
      assert.deepEqual(seen(quarter), ["a"]);
    });

    test("a room of unknown extent stays visible and the others are still decided", (): void => {
      const environment: IAutoMovieBuiltEnvironment = row(turn);
      environment.spaces.push({ id: "loft", kind: "attic", parent: null, cells: [] });
      const seen: IAutoMovieRoomVisibility = roomVisibility({
        environment,
        camera: place(2, 0.5),
      });
      assert.deepEqual(seen.hidden, ["c"]);
      assert.match(seen.inconclusive!, /"loft"/);
    });
  }

  test("a picture without a field is refused", (): void => {
    assert.throws(() => roomVisibility({
      environment: drawingEnvironment(),
      camera: IN_HALL,
      view: { rotation: { x: 0, y: 0, z: 0, w: 1 }, fovY: 180, aspect: 1 },
    }), /view\.fovY/);
  });
});

/** Rooms `a`, `b` and `c` in a row, turned about the origin. */
function row(turn: IAutoMovieQuaternion): IAutoMovieBuiltEnvironment {
  const { multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const names: string[] = ["a", "b", "c"];
  return {
    ...sealed(),
    spaces: names.map((id: string, index: number) => {
      const cell = drawingCell(
        `${id}-cell`,
        { x: 4 * index, y: 0, z: 0 },
        { x: 4 * index + 4, y: 3, z: 4 },
      );
      return {
        id,
        kind: "room",
        parent: null,
        cells: [{
          ...cell,
          planes: cell.planes.map((plane) => ({
            ...plane,
            normal: rotateVector(turn, plane.normal),
          })),
        }],
      };
    }),
    // Local X of each face runs along world Z before the turn.
    boundaries: [4, 8].map((x: number, index: number) => ({
      id: `wall-${index}`,
      kind: "wall",
      spaces: [names[index]!, names[index + 1]!],
      elements: [],
      face: {
        origin: rotateVector(turn, { x, y: 0, z: 0 }),
        rotation: multiply(turn, {
          x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2,
        }),
        outline: [
          { x: 0, y: 0 },
          { x: 4, y: 0 },
          { x: 4, y: 3 },
          { x: 0, y: 3 },
        ],
        thickness: 0.1,
      },
    })),
    openings: [0, 3].map((from: number, index: number) => ({
      id: `door-${index}`,
      kind: "door",
      boundary: `wall-${index}`,
      fill: null,
      profile: {
        outline: [
          { x: from, y: 0 },
          { x: from + 1, y: 0 },
          { x: from + 1, y: 2 },
          { x: from, y: 2 },
        ],
      },
    })),
  };
}
