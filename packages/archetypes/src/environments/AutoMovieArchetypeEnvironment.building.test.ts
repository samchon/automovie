import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreArchitecture,
  AutoMovieCoreBuiltEnvironment,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { deriveArchetypeSeed } from "../internal/seeded-parameters/deriveArchetypeSeed";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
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
  entries: Parameters<typeof AutoMovieArchetypeEnvironment.create>[0]["entries"],
) {
  return AutoMovieArchetypeEnvironment.create({ id: "town", seed: 5, entries });
}

function declare(
  props: AutoMovieArchetypeEnvironment.IBuildingProps = HOUSE,
): IAutoMovieEnvironmentContent {
  return requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.building(
      props,
      deriveArchetypeSeed(5, "town/house"),
    ),
  );
}

function stand(): IAutoMovieEnvironment {
  const result = compose([{ id: "house", content: declare() }]);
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
    assert.equal(panel.id, "leaf");
    assert.equal(panel.element, opening("door").fill);
    assert.ok(panel.motion.kind === "revolute" && panel.motion.min === 0);
    assert.equal(operation.state, "open");
    assert.deepEqual(
      operation.states.map(({ id }) => id),
      ["closed", "open"],
    );
    assert.equal(operation.states[0]!.panels[0]!.value, 0);
    assert.ok(
      nclose(operation.states[1]!.panels[0]!.value, Math.PI / 2, 1e-9),
      `${operation.states[1]!.panels[0]!.value}`,
    );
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
      building.connectors.map(({ id, from, to }) => [id, from, to]),
      [["ground/door", "ground/hall", "ground/study"]],
    );
  });

  test("stands a house whose open door and flight join rooms, and draws each door from its name", (): void => {
    const hall = {
      type: "rectangle",
      value: { x: 0, z: 0, width: 6, depth: 4 },
    } as const;
    const house = (
      door: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening> = {},
    ): AutoMovieArchetypeEnvironment.IBuildingLevelPlanProps => ({
      type: "levels",
      levels: [
        {
          id: "ground",
          rooms: {
            hall,
            office: {
              type: "rectangle",
              value: { x: 6, z: 1, width: 3, depth: 2 },
            },
          },
          openings: [
            {
              id: "door",
              kind: "door",
              between: { from: "hall", to: "office" },
              ...door,
            },
          ],
        },
        { id: "upper", elevation: 3.4, rooms: { hall } },
      ],
      stairs: [
        {
          id: "main",
          from: { level: "ground", room: "hall" },
          to: { level: "upper", room: "hall" },
          run: { from: { x: 1, z: 1.5 }, to: { x: 5, z: 1.5 } },
          width: 1,
          steps: 20,
        },
      ],
    });
    const draw = (
      door?: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening>,
    ) =>
      requireArchetypeFixture(
        AutoMovieArchetypeEnvironment.building(house(door), 5),
      );
    const built = (
      door?: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening>,
    ) => {
      const result = AutoMovieArchetypeEnvironment.create({
        id: "town",
        entries: [{ id: "house", content: draw(door) }],
      });
      assert.ok(
        result.success,
        result.success ? "" : JSON.stringify(result.errors),
      );
      return result.value.builtEnvironments[0]!;
    };
    const open = built({ open: 90 });
    assert.deepEqual(
      open.connectors.map(({ id, from, to }) => [id, from, to]),
      [
        ["ground/door", "ground/hall", "ground/office"],
        ["stairs/main", "ground/hall", "upper/hall"],
      ],
    );
    assert.deepEqual(
      built().connectors.map(({ id }) => id),
      ["stairs/main"],
    );
    const operation = open.openings.find(({ id }) => id === "ground/door")!
      .operation!;
    assert.equal(operation.panels[0]!.id, "leaf");
    assert.equal(operation.state, "open");
    const openPanel = operation.states.find(({ id }) => id === "open")!
      .panels[0]!;
    assert.ok(nclose(openPanel.value, Math.PI / 2, 1e-9), `${openPanel.value}`);
    assert.deepEqual(draw(), draw());
    assert.notDeepEqual(draw({ id: "other" }), draw());
  });
});

describe("AutoMovieArchetypeEnvironment.building refusals", (): void => {
  const house = declare();
  const windowed = (height: number, width: number) =>
    declare({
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
  for (const [name, entry] of [
    ["a tilted placement", { place: { turn: tilt(5) }, content: house }],
    ["a window through the storey's clear height", { content: windowed(2, 1) }],
    ["a window wider than its wall", { content: windowed(1, 4.1) }],
    [
      "a plan of no level",
      {
        content: declare({
          type: "levels",
          levels: [],
        }),
      },
    ],
  ] as const) {
    test(`refuses ${name}`, (): void => {
      const result = compose([{ id: "house", ...entry }]);
      assert.ok(!result.success, "admitted");
      assert.ok(
        result.errors.every(({ path }) => path.startsWith("entries.house")),
        result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
    });
  }

  const HALL = {
    type: "rectangle",
    value: { x: 0, z: 0, width: 6, depth: 4 },
  } as const;
  const STUDY = {
    type: "rectangle",
    value: { x: 6, z: 0, width: 3, depth: 4 },
  } as const;
  const APART = {
    type: "rectangle",
    value: { x: 20, z: 0, width: 3, depth: 4 },
  } as const;
  const passage = (
    id: string,
    from: string,
    to: string | null,
    rooms: Record<string, typeof HALL | typeof STUDY | typeof APART>,
  ) =>
    ({
      type: "levels",
      levels: [
        {
          id: "a",
          rooms,
          openings: [
            {
              id,
              kind: "passage",
              between: { from, to },
              width: 0.9,
              height: 2,
            },
          ],
        },
      ],
    }) as const;
  const two = { hall: HALL, study: STUDY };
  for (const [name, props, reason] of [
    [
      "a repeated level",
      {
        type: "levels",
        levels: [
          { id: "a", rooms: { hall: HALL } },
          { id: "a", rooms: { hall: HALL } },
        ],
      },
      "levels.a",
    ],
    [
      "a level with no room",
      { type: "levels", levels: [{ id: "a", rooms: {} }] },
      "levels.a.rooms",
    ],
    [
      "a storey that does not clear the one below",
      {
        type: "levels",
        levels: [
          { id: "a", rooms: { hall: HALL } },
          { id: "b", elevation: 3, rooms: { hall: HALL } },
        ],
      },
      "levels.b.elevation",
    ],
    [
      "overlapping rooms",
      {
        type: "levels",
        levels: [
          {
            id: "a",
            rooms: {
              hall: HALL,
              nook: {
                type: "rectangle",
                value: { x: 5, z: 1, width: 2, depth: 2 },
              },
            },
          },
        ],
      },
      "levels.a.rooms.nook.outline",
    ],
    [
      "an opening from a room to itself",
      passage("gap", "hall", "hall", two),
      "levels.a.openings.gap.wall",
    ],
    [
      "an opening from a room that is not there",
      passage("gap", "attic", null, two),
      "levels.a.openings.gap.wall.from",
    ],
    [
      "an opening named as a room",
      passage("hall", "hall", "study", two),
      "levels.a.openings.hall",
    ],
    [
      "an opening between rooms that share no wall",
      passage("gap", "hall", "far", { hall: HALL, far: APART }),
      "levels.a.openings.gap.wall",
    ],
    [
      "a nonpositive wall thickness",
      {
        type: "levels",
        wallThickness: 0,
        levels: [{ id: "a", rooms: { hall: HALL } }],
      },
      "wallThickness",
    ],
    [
      "a nonpositive slab thickness",
      {
        type: "levels",
        slabThickness: -0.1,
        levels: [{ id: "a", rooms: { hall: HALL } }],
      },
      "slabThickness",
    ],
    [
      "a facade of no height",
      { type: "exterior", footprint: HALL, height: 0 },
      "height",
    ],
  ] satisfies [
    string,
    Parameters<typeof AutoMovieArchetypeEnvironment.building>[0],
    string,
  ][]) {
    test(`refuses ${name} by name`, (): void => {
      const result = compose([{ id: "house", content: declare(props) }]);
      assert.ok(!result.success, "admitted");
      assert.ok(
        result.errors.some(
          ({ path }) => path === `entries.house.content.${reason}`,
        ),
        result.errors.map(({ path }) => path).join("\n"),
      );
    });
  }

  test("refuses a door family option and a turn past the hinge", (): void => {
    const base = {
      type: "levels" as const,
      levels: [
        {
          id: "ground",
          rooms: {
            hall: {
              type: "rectangle" as const,
              value: { x: 0, z: 0, width: 6, depth: 4 },
            },
          },
          openings: [
            {
              id: "door",
              kind: "door" as const,
              between: { from: "hall", to: null },
              edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
            },
          ],
        },
      ],
    };
    const family = AutoMovieArchetypeEnvironment.building({
      ...base,
      levels: [
        {
          ...base.levels[0]!,
          openings: [
            {
              ...base.levels[0]!.openings[0]!,
              door: { hardware: "lever", latchTurn: -1 },
            },
          ],
        },
      ],
    }, 5);
    assert.ok(!family.success);
    assert.equal(family.errors.length, 1);
    assert.equal(family.errors[0]!.archetype, "door");
    const far = compose([
      {
        id: "house",
        content: declare({
          ...base,
          levels: [
            {
              ...base.levels[0]!,
              openings: [
                { ...base.levels[0]!.openings[0]!, open: 179 },
              ],
            },
          ],
        }),
      },
    ]);
    assert.ok(!far.success);
    assert.match(
      far.errors[0]!.path,
      /^entries\.house\.content\.levels\.ground\.openings\.door\./,
    );
  });

  test("keeps a polygon footprint's hole and stands an exterior as one closed mass", (): void => {
    const ring = (low: number, high: number) => [
      { x: low, z: low },
      { x: high, z: low },
      { x: high, z: high },
      { x: low, z: high },
    ];
    const content = declare({
      type: "exterior",
      footprint: {
        type: "polygon",
        value: { vertices: ring(0, 9), holes: [ring(3, 6)] },
      },
      height: 7,
    });
    assert.deepEqual(content.type === "mass" && content.outline, {
      type: "polygon",
      vertices: ring(0, 9),
      holes: [ring(3, 6)],
    });
    const placed = compose([{ id: "house", content }]);
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
    assert.deepEqual(
      placed.value.stage.set.map(({ node }) => node),
      ["town/house/facade"],
    );
  });

  test("stands a window anchor on its wall at the stated offset", (): void => {
    const office = {
      type: "levels" as const,
      levels: [
        {
          id: "ground",
          rooms: {
            office: {
              type: "rectangle" as const,
              value: { x: 6, z: 1, width: 3, depth: 2 },
            },
          },
          openings: [
            {
              id: "view",
              kind: "window" as const,
              between: { from: "office", to: null },
              edge: { from: { x: 9, z: 1 }, to: { x: 9, z: 3 } },
              offset: 0.25,
              width: 1,
              height: 1.2,
              sill: 0.9,
            },
          ],
        },
      ],
    };
    const placed = compose([{ id: "house", content: declare(office) }]);
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
    const view = placed.value.anchors["house/ground/view"]!.translation;
    assert.ok(
      nclose(view.x, 9, 1e-9) &&
        nclose(view.y, 0.9, 1e-9) &&
        nclose(view.z, 1.75, 1e-9),
      JSON.stringify(view),
    );
  });

  test("admits an exterior block turned about the vertical", (): void => {
    const turned = compose([
      {
        id: "house",
        content: declare({
          type: "exterior",
          footprint: HALL,
          height: 7,
        }),
        place: {
          turn: AutoMovieCoreQuaternion.prepareAxisAngle(
            AutoMovieCoreVector3.create(0, 1, 0),
          )(135),
        },
      },
    ]);
    assert.ok(turned.success);
    assert.equal(turned.value.builtEnvironments[0]!.id, "town/house");
  });
});
