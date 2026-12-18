import assert from "node:assert/strict";
import { qclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreArchitecture,
  AutoMovieCoreBuiltEnvironment,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieEnvironment,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

/** Two rooms, a door standing open between them and a window outdoors. */
const HOUSE: AutoMovieArchetypeEnvironment.IBuildingLevelPlanProps = {
  type: "levels",
  levels: [
    {
      id: "ground",
      rooms: {
        hall: {
          type: "rectangle",
          value: { x: 0, z: 0, width: 4, depth: 4 },
        },
        study: {
          type: "rectangle",
          value: { x: 4, z: 0, width: 4, depth: 4 },
        },
      },
      openings: [
        {
          id: "door",
          kind: "door",
          between: { from: "hall", to: "study" },
          open: 90,
        },
        {
          id: "view",
          kind: "window",
          between: { from: "hall", to: null },
          edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
          width: 1,
          height: 1.2,
          sill: 0.9,
        },
        {
          id: "way",
          kind: "passage",
          between: { from: "study", to: null },
          edge: { from: { x: 4, z: 0 }, to: { x: 8, z: 0 } },
          width: 1,
          height: 2.1,
        },
      ],
    },
  ],
};

function compose(
  items: Parameters<typeof AutoMovieArchetypeEnvironment.create>[0]["items"],
) {
  return AutoMovieArchetypeEnvironment.create({ id: "town", seed: 5, items });
}

function stand(): IAutoMovieEnvironment {
  const result = compose({
    house: { use: AutoMovieArchetypeEnvironment.building(HOUSE) },
  });
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function tilt(degrees: number): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.create(1, 0, 0),
  )(degrees);
}

describe("AutoMovieArchetypeEnvironment.building openings", (): void => {
  const environment: IAutoMovieEnvironment = stand();
  const building = environment.builtEnvironments[0]!;
  const opening = (id: string) =>
    building.openings.find((entry) => entry.id === `ground/${id}`)!;

  test("states a valid built environment", (): void => {
    const result = AutoMovieCoreArchitecture.validateBuiltEnvironment({
      environment: building,
    });
    assert.ok(result.success);
  });

  test("states the door's leaf as one revolute panel, closed or open", (): void => {
    const operation = opening("door").operation!;
    assert.equal(operation.panels.length, 1);
    const panel = operation.panels[0]!;
    assert.equal(panel.element, opening("door").fill);
    assert.ok(panel.motion.kind === "revolute" && panel.motion.min === 0);
    assert.deepEqual(
      operation.states.map(({ id }) => id),
      ["closed", "open"],
    );
    assert.equal(operation.states[0]!.panels[0]!.value, 0);
  });

  test("stages the open leaf where the record places it, inside its sweep", (): void => {
    const door = opening("door");
    const piece = environment.stage.set.find(
      ({ node }) => node === `${building.id}/${door.fill!}`,
    )!;
    const placed = AutoMovieCoreBuiltEnvironment.openingPanelPlacements(
      building,
      door.id,
      "open",
    )[0]!;
    assert.ok(vclose(placed.position, piece.position, 1e-9), "position");
    assert.ok(qclose(placed.rotation, piece.rotation!, 1e-9), "rotation");
    const sweep = AutoMovieCoreBuiltEnvironment.openingSweepEnvelope(
      building,
      door.id,
    )[0]!;
    const { width, height } = door.operation!.panels[0]!;
    for (const corner of [
      { x: 0, y: 0, z: 0 },
      { x: width, y: 0, z: 0 },
      { x: width, y: height, z: 0 },
      { x: 0, y: height, z: 0 },
    ]) {
      const point = AutoMovieCoreVector3.add(
        piece.position,
        AutoMovieCoreQuaternion.rotateVector(piece.rotation!, corner),
      );
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(
          sweep.min[axis] - 1e-9 <= point[axis] &&
            point[axis] <= sweep.max[axis] + 1e-9,
          `${axis}: ${point[axis]}`,
        );
    }
  });

  test("cuts a window from its sill with no leaf and no connector", (): void => {
    const view = opening("view");
    assert.equal(view.operation, undefined);
    assert.equal(view.fill, null);
    const heights = view.profile!.outline.map(({ y }) => y);
    assert.ok(Math.abs(Math.min(...heights) - 0.9) <= 1e-9, `${heights}`);
    assert.ok(Math.abs(Math.max(...heights) - 2.1) <= 1e-9, `${heights}`);
    assert.ok(!building.connectors.some(({ id }) => id === view.id));
  });

  test("walks the threshold of the open door and of the outdoor passage only", (): void => {
    assert.deepEqual(
      building.surfaces
        .map(({ surface }) => surface.id)
        .filter((id) => id.endsWith("/threshold"))
        .sort(),
      [
        `${building.id}/ground/door/threshold`,
        `${building.id}/ground/way/threshold`,
      ],
    );
  });

  test("joins two rooms through the open door, and no room outdoors", (): void => {
    assert.deepEqual(
      building.connectors.map(({ id }) => id),
      ["ground/door"],
    );
  });
});

describe("AutoMovieArchetypeEnvironment.building refusals", (): void => {
  const house = AutoMovieArchetypeEnvironment.building(HOUSE);
  const windowed = (height: number, width: number) =>
    AutoMovieArchetypeEnvironment.building({
      type: "levels",
      levels: [
        {
          id: "ground",
          rooms: {
            hall: {
              type: "rectangle",
              value: { x: 0, z: 0, width: 4, depth: 4 },
            },
          },
          openings: [
            {
              id: "view",
              kind: "window",
              between: { from: "hall", to: null },
              edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
              width,
              height,
              sill: 0.9,
            },
          ],
        },
      ],
    });
  for (const [name, item] of [
    ["a tilted placement", { use: house, rotation: tilt(5) }],
    ["a window through the storey's clear height", { use: windowed(2, 1) }],
    ["a window wider than its wall", { use: windowed(1, 4.1) }],
    [
      "a plan of no level",
      {
        use: AutoMovieArchetypeEnvironment.building({
          type: "levels",
          levels: [],
        }),
      },
    ],
  ] as const) {
    test(`refuses ${name}`, (): void => {
      const result = compose({ house: item });
      assert.ok(!result.success, "admitted");
      assert.ok(
        result.errors.every(({ path }) => path.startsWith("entries.house")),
        result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
    });
  }
});
