import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSaloonDoor } from "../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { BUILDING_INPUTS } from "../executable/cases/internal/BUILDING_INPUTS";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { requireDrawnFaults } from "../executable/cases/internal/requireDrawnFaults";

/** Walls and slabs of a level plan. */
const SHELL = { type: "levels", color: "#c1b7a5", wallThickness: 0.15, slabThickness: 0.18 } as const;

/** Two rooms, a door standing open between them and a window outdoors. */
const HOUSE: AutoMovieArchetypeEnvironment.IBuildingLevelPlanProps = {
  ...SHELL,
  levels: [
    {
      id: "ground",
      height: 2.8,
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
          door: { hinge: "right", hardware: "lever" },
          between: { from: "hall", to: "study" },
          offset: 0,
          open: 90,
        },
        {
          id: "view",
          kind: "window",
          between: { from: "hall", to: null },
          offset: 0,
          edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
          width: 1,
          height: 1.2,
          sill: 0.9,
        },
        {
          id: "way",
          kind: "passage",
          between: { from: "study", to: null },
          offset: 0,
          edge: { from: { x: 4, z: 0 }, to: { x: 8, z: 0 } },
          width: 1,
          height: 2.1,
        },
      ],
    },
  ],
};

function compose(
  entries: Parameters<typeof compileEnvironment>[0]["entries"],
) {
  return compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 67, column: 10 }, id: "town", seed: 5, entries });
}

function declare(
  props: AutoMovieArchetypeEnvironment.IBuildingProps = HOUSE,
): IAutoMovieEnvironmentContent {
  return AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 72, column: 10 },
      props,
    );
}

function stand(): IAutoMovieCompiledEnvironment {
  const result = compose([{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 82, column: 42 }, content: declare() }]);
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function tilt(degrees: number): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.prepareAxisAngle(
    AutoMovieGeometryVector3.create(1, 0, 0),
  )(degrees);
}

describe("AutoMovieArchetypeEnvironment.building openings", (): void => {
  const environment: IAutoMovieCompiledEnvironment = stand();
  const building = requireArchetypeFixture(environmentCompiler.environment.architecture(environment))[0]!;
  const opening = (id: string) =>
    building.openings.find((entry) => entry.id === `ground/${id}`)!;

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

  test("cuts a window from its sill with no leaf and no connector", (): void => {
    const view = opening("view");
    assert.equal(view.operation, undefined);
    assert.equal(view.fill, null);
    const heights = view.profile!.outline.map(({ y }) => y);
    assert.ok(Math.abs(Math.min(...heights) - 0.9) <= 1e-9, `${heights}`);
    assert.ok(Math.abs(Math.max(...heights) - 2.1) <= 1e-9, `${heights}`);
    assert.ok(!building.connectors.some(({ id }) => id === view.id));
  });

  test("fills a window and slides a door into the wall, each in a hole of its frame's size", (): void => {
    const level = HOUSE.levels[0]!;
    const result = compose([{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 137, column: 42 }, content: declare({
      ...HOUSE,
      levels: [{
        ...level,
        openings: level.openings!.map((opening): AutoMovieArchetypeEnvironment.IBuildingOpening =>
          opening.door !== undefined
            ? { ...opening, door: { kind: "sliding", hinge: "right", width: 0.9, height: 2.1 }, open: 0.8 }
            : opening.id === "view"
              ? {
                  id: opening.id, kind: "window", between: opening.between, offset: 0, edge: opening.edge!, sill: 0.9,
                  window: { kind: "hung", width: 1, height: 1.2, mass: 40, travel: 0.4 }, open: 0.3,
                }
              : opening),
      }],
    }) }]);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const built = requireArchetypeFixture(environmentCompiler.environment.architecture(result.value))[0]!;
    for (const [id, joint, open, width] of [["door", "slide", 0.8, 0.9 + 2 * 0.05], ["view", "sash", 0.3, 1 + 2 * 0.1]] as const) {
      const hole = built.openings.find((entry) => entry.id === `ground/${id}`)!;
      const [panel] = hole.operation!.panels;
      assert.equal(panel!.id, joint);
      assert.equal(panel!.motion.kind, "prismatic");
      assert.ok(nclose(hole.operation!.states[1]!.panels[0]!.value, open, 1e-9), id);
      const across = hole.profile!.outline.map(({ x }) => x);
      assert.ok(nclose(Math.max(...across) - Math.min(...across), width, 1e-9), `${id} ${across}`);
    }
  });

  test("hangs any other door by its frame, the place one passes and the joints that open it", (): void => {
    const level = HOUSE.levels[0]!;
    const joints = ["leftLeaf", "rightLeaf"] as const;
    const result = compose([{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 170, column: 42 }, content: declare({
      ...HOUSE,
      levels: [{
        ...level,
        openings: level.openings!.map((opening): AutoMovieArchetypeEnvironment.IBuildingOpening =>
          opening.kind === "door"
            ? {
                id: opening.id, kind: "door", between: opening.between, offset: 0,
                fill: {
                  type: "model",
                  model: AutoMovieArchetypeSaloonDoor.create({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 181, column: 26 }, ...BUILDING_INPUTS.saloonDoor }, 1),
                  aperture: "passage",
                  joints,
                },
              }
            : opening),
      }],
    }) }]);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const built = requireArchetypeFixture(environmentCompiler.environment.architecture(result.value))[0]!;
    const { panels } = built.openings.find(({ id }) => id === "ground/door")!.operation!;
    assert.deepEqual(panels.map(({ id }) => id).sort(), [...joints]);
    assert.ok(panels.every(({ motion }) => motion.kind === "revolute"));
  });

  test("takes the author's floor and wall finish, and dull ones where none is stated", (): void => {
    const floor = { color: "#6b4a2b", roughness: 0.3, material: "wood" } as const;
    const own = declare({ ...HOUSE, floor, finish: { roughness: 0.5 } });
    assert.ok(own.type === "building");
    assert.deepEqual(own.floor, floor);
    assert.deepEqual(own.finish, { color: HOUSE.color, metallic: 0, roughness: 0.5 });
    const stock = declare();
    assert.ok(stock.type === "building");
    assert.equal(stock.finish.roughness, 1);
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
      ...SHELL,
      levels: [
        {
          id: "ground",
          height: 2.8,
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
              door: { hinge: "right", hardware: "lever" },
              between: { from: "hall", to: "office" },
              offset: 0,
              ...door,
            },
          ],
        },
        { id: "upper", elevation: 3.4, height: 2.8, rooms: { hall } },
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
      AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 191, column: 7 }, house(door), 5);
    const built = (
      door?: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening>,
    ) => {
      const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 201, column: 22 },
        id: "town",
        entries: [{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 203, column: 34 }, content: draw(door) }],
      });
      assert.ok(
        result.success,
        result.success ? "" : JSON.stringify(result.errors),
      );
      return requireArchetypeFixture(environmentCompiler.environment.architecture(result.value))[0]!;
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

describe("AutoMovieArchetypeEnvironment.building faults", (): void => {
  const house = declare();
  const windowed = (height: number, width: number) =>
    declare({
      ...SHELL,
      levels: [
        {
          id: "ground",
          height: 2.8,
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
              offset: 0,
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
    ["a tilted placement", { place: { turn: tilt(5) }, type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 264, column: 56 }, content: house }],
    ["a window through the storey's clear height", { type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 265, column: 54 }, content: windowed(2, 1) }],
    ["a window wider than its wall", { type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 266, column: 40 }, content: windowed(1, 4.1) }],
    [
      "a plan of no level",
      {
        type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 270, column: 9 }, content: declare({
          ...SHELL,
          levels: [],
        }),
      },
    ],
  ] as const) {
    test(`reports ${name}`, (): void => {
      const result = compose([{ id: "house", ...entry }]);
      const faults = requireDrawnFaults(result);
      assert.ok(
        faults.every(({ path }) => path.startsWith("$.entries.house")),
        faults.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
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
      ...SHELL,
      levels: [
        {
          id: "a",
          height: 2.8,
          rooms,
          openings: [
            {
              id,
              kind: "passage",
              between: { from, to },
              offset: 0,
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
        ...SHELL,
        levels: [
          { id: "a", height: 2.8, rooms: { hall: HALL } },
          { id: "a", height: 2.8, rooms: { hall: HALL } },
        ],
      },
      "levels.a",
    ],
    [
      "a level with no room",
      { ...SHELL, levels: [{ id: "a", height: 2.8, rooms: {} }] },
      "levels.a.rooms",
    ],
    [
      "a storey that does not clear the one below",
      {
        ...SHELL,
        levels: [
          { id: "a", height: 2.8, rooms: { hall: HALL } },
          // 2.8 m clear, a ceiling and a floor slab of 0.18 m each end at 3.16 m.
          { id: "b", elevation: 3, height: 2.8, rooms: { hall: HALL } },
        ],
      },
      "levels.b.elevation",
    ],
    [
      "overlapping rooms",
      {
        ...SHELL,
        levels: [
          {
            id: "a",
            height: 2.8,
            rooms: {
              hall: HALL,
              nook: {
                type: "rectangle" as const,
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
        ...SHELL,
        wallThickness: 0,
        levels: [{ id: "a", height: 2.8, rooms: { hall: HALL } }],
      },
      "wallThickness",
    ],
    [
      "a nonpositive slab thickness",
      {
        ...SHELL,
        slabThickness: -0.1,
        levels: [{ id: "a", height: 2.8, rooms: { hall: HALL } }],
      },
      "slabThickness",
    ],
    [
      "a facade of no height",
      { type: "exterior", color: "#c1b7a5", footprint: HALL, height: 0 },
      "height",
    ],
  ] satisfies [
    string,
    Parameters<typeof AutoMovieArchetypeEnvironment.building>[1],
    string,
  ][]) {
    test(`reports ${name} by name`, (): void => {
      const result = compose([{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 420, column: 46 }, content: declare(props) }]);
      const faults = requireDrawnFaults(result);
      assert.ok(
        faults.some(
          ({ path }) => path === `$.entries.house.content.${reason}`,
        ),
        faults.map(({ path }) => path).join("\n"),
      );
    });
  }

  test("reports a door family option and a turn past the hinge", (): void => {
    const base = {
      ...SHELL,
      levels: [
        {
          id: "ground",
          height: 2.8,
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
              door: { hinge: "right" as const, hardware: "lever" as const },
              between: { from: "hall", to: null },
              edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
              offset: 0,
            },
          ],
        },
      ],
    };
    const invalid = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 448, column: 21 }, {
      ...base,
      levels: [
        {
          ...base.levels[0]!,
          openings: [
            {
              ...base.levels[0]!.openings[0]!,
              door: { hinge: "right" as const, hardware: "lever" as const, latchTurn: -1 },
            },
          ],
        },
      ],
    }, 5);
    const family = compose([{
      id: "house",
      type: "place",
      location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 462, column: 21 },
      content: invalid,
    }]);
    const familyFaults = requireDrawnFaults(family);
    const turns = (faults: typeof familyFaults): string[] =>
      faults.map(({ path }) => path).filter((path) => /latchTurn$/.test(path));
    const [turn, ...others] = turns(familyFaults);
    assert.ok(turn !== undefined && others.length === 0, turns(familyFaults).join());
    // What follows from the turn is named beside it, inside the same door.
    const ofDoor = turn.slice(0, turn.indexOf(".openings.door.") + ".openings.door.".length);
    assert.ok(familyFaults.every(({ path }) => path.startsWith(ofDoor)), ofDoor);
    assert.equal(invalid.type, "building");
    const level = invalid.levels[0]!;
    const door = level.openings![0]!;
    const fill = door.fill;
    assert.equal(fill.type, "model");
    const model = fill.model;
    if (model.type === "reference") assert.fail("Expected an inline door");
    const ref = { type: "reference" as const, target: model.type, id: model.id, location: model.location };
    const repeated = compose([{
      id: "house", type: "place", location: model.location,
      content: { ...invalid, levels: [{ ...level, openings: [
        door, ...["east", "west"].map((id) => ({ ...door, id, fill: { ...fill, model: ref } })),
      ] }] },
    }]);
    const repeatedFaults = requireDrawnFaults(repeated);
    assert.deepEqual(turns(repeatedFaults).sort(), ["door", "east", "west"].map((id) =>
      turn.replace(".openings.door.", ".openings." + id + ".")));
    const far = compose([
      {
        id: "house",
        type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 474, column: 9 }, content: declare({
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
    const farFaults = requireDrawnFaults(far);
    assert.match(
      farFaults[0]!.path,
      /^\$\.entries\.house\.content\.levels\.ground\.openings\.door\./,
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
      color: "#c1b7a5",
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
    const placed = compose([{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 514, column: 44 }, content }]);
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
    assert.deepEqual(
      placed.value.placements.map(({ id }) => id),
      ["town/house/facade"],
    );
  });

  test("stands a window anchor on its wall at the stated offset", (): void => {
    const office = {
      ...SHELL,
      levels: [
        {
          id: "ground",
          height: 2.8,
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
    const placed = compose([{ id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 549, column: 44 }, content: declare(office) }]);
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
    const view = environmentAnchor(placed.value, "house", "ground", "view").position;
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
        type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.building.test.ts", line: 564, column: 9 }, content: declare({
          type: "exterior",
          color: "#c1b7a5",
          footprint: HALL,
          height: 7,
        }),
        place: {
          turn: AutoMovieGeometryQuaternion.prepareAxisAngle(
            AutoMovieGeometryVector3.create(0, 1, 0),
          )(135),
        },
      },
    ]);
    assert.ok(turned.success);
    assert.equal(requireArchetypeFixture(environmentCompiler.environment.architecture(turned.value))[0]!.id, "town/house");
  });
});
