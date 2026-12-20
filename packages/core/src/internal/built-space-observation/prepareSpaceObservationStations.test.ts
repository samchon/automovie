import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConvexSpaceCell,
  IAutoMovieSpaceObservationStation,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  canonicalBoxCell,
} from "../test/engine/canonicalBoxCell";
import {
  canonicalOriginTransform,
} from "../test/engine/canonicalOriginTransform";
import { AutoMovieGeometryBuiltSpaceObservationOperations as SharedBuiltSpaceObservation } from "@automovie/geometry";
const prepareSpaceObservationStations = SharedBuiltSpaceObservation.prepareSpaceObservationStations;

function wall(
  id: string,
  z: number,
  spaces: string[],
): IAutoMovieBuiltBoundary {
  return {
    id,
    kind: "wall",
    spaces,
    elements: [],
    face: {
      origin: { x: 10, y: 5, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      outline: [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 4, y: 4 },
        { x: 0, y: 4 },
      ],
      thickness: 0.1,
    },
  };
}

function environment(): IAutoMovieBuiltEnvironment {
  return {
    version: 1,
    id: "station-test",
    units: "meter",
    buildings: [{ id: "house", element: "root", space: "floor" }],
    elements: [
      {
        id: "root",
        kind: "building",
        parent: null,
        transform: canonicalOriginTransform(),
        model: null,
        space: "floor",
      },
    ],
    models: [],
    modelReferences: [],
    spaces: [
      { id: "floor", kind: "storey", parent: null, cells: [] },
      {
        id: "hall",
        kind: "room",
        parent: "floor",
        cells: [
          canonicalBoxCell(
            "hall-volume",
            { x: 10, y: 5, z: -4 },
            { x: 14, y: 9, z: 2 },
          ),
        ],
      },
      {
        id: "neighbor",
        kind: "room",
        parent: "floor",
        cells: [
          canonicalBoxCell(
            "neighbor-volume",
            { x: 10, y: 5, z: 2 },
            { x: 14, y: 9, z: 5 },
          ),
        ],
      },
    ],
    boundaries: [
      wall("neighbor-wall", 5, ["neighbor"]),
      wall("shared-wall", 2, ["neighbor", "hall"]),
      { id: "label", kind: "threshold", spaces: ["floor"], elements: [] },
      wall("front-wall", -4, ["hall"]),
    ],
    openings: [
      { id: "a-front", kind: "passage", boundary: "front-wall", fill: null },
      { id: "elsewhere", kind: "passage", boundary: "neighbor-wall", fill: null },
      { id: "Z-shared", kind: "passage", boundary: "shared-wall", fill: null },
      { id: "caption", kind: "passage", boundary: "label", fill: null },
    ],
    connectors: [],
    surfaces: [],
    walkable: [],
  };
}

void test("skips a volume-less space even when it owns an opening", (): void => {
  const built: IAutoMovieBuiltEnvironment = environment();
  assert.deepEqual(prepareSpaceObservationStations(built, "floor"), []);
  assert.throws(() => prepareSpaceObservationStations(built, "missing"), {
    message: /built environment "station-test" has no logical space "missing"/,
  });
});

void test("places the hall's openings in code-unit order toward its reading anchor", (): void => {
  const built: IAutoMovieBuiltEnvironment = environment();
  const cell: IAutoMovieConvexSpaceCell = built.spaces[1]!.cells[0]!;
  const planes: IAutoMovieConvexSpaceCell["planes"] = cell.planes;
  let reads: number = 0;
  built.spaces[1]!.cells[0] = {
    id: cell.id,
    get planes(): IAutoMovieConvexSpaceCell["planes"] {
      ++reads;
      return planes;
    },
  };
  const stations: IAutoMovieSpaceObservationStation[] =
    prepareSpaceObservationStations(built, "hall");
  const thresholds: IAutoMovieSpaceObservationStation[] = stations.slice(8);
  const [shared, front]: IAutoMovieSpaceObservationStation[] = thresholds;

  assert.deepEqual(
    thresholds.map(({ id, role, opening }) => [id, role, opening]),
    [
      ["threshold-Z-shared", "threshold", "Z-shared"],
      ["threshold-a-front", "threshold", "a-front"],
    ],
  );

  // The 4 m high room reads 1.6 m above its floor, below its box midpoint.
  const anchor: IAutoMovieVector3 = { x: 12, y: 6.6, z: -1 };
  assert.deepEqual(stations[0]?.pose?.position, anchor);
  assert.ok(shared?.pose && front?.pose);
  assert.deepEqual(shared.pose.target, anchor);
  assert.deepEqual(front.pose.target, anchor);

  // Both eyes hold x = 12 and move 0.25 m in from their host faces.
  const tolerance: number = 1e-9;
  assert.ok(vclose(shared.pose.position, { ...anchor, z: 1.75 }, tolerance));
  assert.ok(vclose(front.pose.position, { ...anchor, z: -3.75 }, tolerance));
  // Bounds and containment once each. At most one clipped section for
  // the centre, each of four corners and each of two thresholds.
  assert.ok(reads <= 2 + 1 + 4 + 2, `read the hall's planes ${reads} times`);
  planes[0]!.offset = 16;
  const moved: IAutoMovieSpaceObservationStation[] =
    prepareSpaceObservationStations(built, "hall");
  assert.ok(vclose(moved[0]!.pose!.position, { ...anchor, x: 13 }, tolerance));
});
