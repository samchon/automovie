import { AutoMovieEnvironmentLayout } from "@automovie/environments";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { compileEnvironment } from "./compileEnvironment";
import { AutoMovieGeometryQuaternion,AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireFixture } from "./requireFixture";
import {
  AutoMovieArchetypeDoor,
  AutoMovieArchetypePart,
  AutoMovieArchetypeSaloonDoor,
  AutoMovieArchetypeWindow,
} from "@automovie/archetypes";
import { requireDrawnFaults } from "./requireDrawnFaults";

/** Walls and slabs of a level plan. */
const SHELL = { color: "#c1b7a5", wallThickness: 0.15, slabThickness: 0.18 } as const;

/** A lever door as what fills an opening, open by so many degrees and closed at none. */
function doorFill(
  hinge?: number, params: Parameters<typeof AutoMovieArchetypeDoor.part>[0] = {},
): AutoMovieEnvironmentLayout.IBuildingFilledOpening["fill"] {
  return {
    type: "model",
    model: AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ hinge: "right", hardware: "lever", ...params }), { slot: { names: { ports: { mount: "base" } } } }),
    aperture: "aperture",
    joints: ["hinge"],
    ...(hinge === undefined ? {} : { values: { hinge } }),
  };
}

/** Two rooms, a door standing open between them and a window outdoors. */
const HOUSE: AutoMovieEnvironmentLayout.IBuildingProps = {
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
          fill: doorFill(90),
          between: { from: "hall", to: "study" },
          offset: 0,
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
  return compileEnvironment({ id: "town", seed: 5, entries });
}

function declare(
  props: AutoMovieEnvironmentLayout.IBuildingProps = HOUSE,
): IAutoMovieEnvironmentContent {
  return AutoMovieEnvironmentLayout.building(props);
}

function stand(): IAutoMovieCompiledEnvironment {
  const result = compose([{ id: "house", type: "place", content: declare() }]);
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

/** The joints of the model itself that open what fills an opening, with their units. */
function leaves(
  environment: IAutoMovieCompiledEnvironment, id: string,
): { id: string; unit: string }[] {
  const { entryId, jointIds } = requireFixture(
    environmentCompiler.environment.fixture({ environment, path: ["house", "ground", id] }),
  );
  const { model } = environment.placements.find((placement) => placement.id === entryId)!;
  const joints = requireFixture(environmentCompiler.model.product(model!, { type: "joints" }));
  return jointIds.map((joint) => ({
    id: joint,
    unit: joints.find((row) => row.id === joint)!.axes[0]!.unit,
  }));
}

function tilt(degrees: number): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.prepareAxisAngle(
    AutoMovieGeometryVector3.create(1, 0, 0),
  )(degrees);
}

describe("AutoMovieEnvironmentLayout.building openings", (): void => {
  const environment: IAutoMovieCompiledEnvironment = stand();
  const building = requireFixture(environmentCompiler.environment.spaceLayers(environment))[0]!;
  const opening = (id: string) =>
    building.openings.find((entry) => entry.id === `ground/${id}`)!;

  test("moves the door's leaf by the one joint of the model that fills it", (): void => {
    assert.deepEqual(building.openings.map(({ id, fill }) => [id, fill]), [
      ["ground/door", "ground/door"], ["ground/view", null], ["ground/way", null],
    ]);
    assert.deepEqual(environment.placements.filter(({ path }) =>
      path[0] === "house" && path[1] === "ground" && ["door", "view", "way"].includes(path[2]!))
      .map(({ path }) => path), [["house", "ground", "door"]]);
    assert.equal(opening("door").fill, "ground/door");
    assert.deepEqual(leaves(environment, "door"), [{ id: "hinge", unit: "deg" }]);
    assert.equal(building.elements.filter(({ id }) => id === "ground/door").length, 1);
  });

  test.each([undefined, "missingBase"])("rejects a Door without the public base mapping (%s)", (mount) => {
    const level = HOUSE.levels[0]!;
    const content = declare({
      ...HOUSE,
      levels: [{
        ...level,
        openings: level.openings!.map((opening): AutoMovieEnvironmentLayout.IBuildingOpening => {
          if (opening.id !== "door") return opening;
          assert.ok(opening.fill, "the negative control replaces the fitted Door");
          return {
            ...opening, fill: {
              type: "model", aperture: "aperture", joints: ["hinge"],
              model: AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ hinge: "right", hardware: "lever" }),
                mount === undefined ? {} : { slot: { names: { ports: { mount } } } }),
            },
          };
        }),
      }],
    });
    const result = compose([{ id: "house", type: "place", content }]);
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ path, reason }) => path.includes("door") && reason.includes(mount ?? "mount")),
      JSON.stringify(result.errors));
    assert.deepEqual(leaves(stand(), "door"), [{ id: "hinge", unit: "deg" }]);
  });

  test("cuts a window from its sill with no leaf and no connector", (): void => {
    const view = opening("view");
    assert.equal(view.fill, null);
    const heights = view.profile!.outline.map(({ y }) => y);
    assert.ok(Math.abs(Math.min(...heights) - 0.9) <= 1e-9, `${heights}`);
    assert.ok(Math.abs(Math.max(...heights) - 2.1) <= 1e-9, `${heights}`);
    assert.ok(!building.connectors.some(({ id }) => id === view.id));
  });

  test("fills a window and slides a door into the wall, each in a hole of its frame's size", (): void => {
    const level = HOUSE.levels[0]!;
    const content = declare({
      ...HOUSE,
      levels: [{
        ...level,
        openings: level.openings!.map((opening): AutoMovieEnvironmentLayout.IBuildingOpening =>
          opening.fill !== undefined
            ? {
                ...opening,
                fill: {
                  type: "model", aperture: "aperture", joints: ["slide"], values: { slide: 0.8 },
                  model: AutoMovieArchetypePart.use(
                    AutoMovieArchetypeDoor.part({ kind: "sliding", hinge: "right", width: 0.9, height: 2.1 }),
                    { slot: { names: { ports: { mount: "base" } } } },
                  ),
                },
              }
            : opening.id === "view"
              ? {
                  id: opening.id, kind: "window", between: opening.between, offset: 0, edge: opening.edge!, sill: 0.9,
                  fill: {
                    type: "model", aperture: "aperture", joints: ["sash"], values: { sash: 0.3 },
                    model: AutoMovieArchetypePart.use(
                      AutoMovieArchetypeWindow.part({ kind: "hung", width: 1, height: 1.2, mass: 40, travel: 0.4 }),
                    ),
                  },
                }
              : opening),
      }],
    });
    const result = compose([{ id: "house", type: "place", content }]);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const built = requireFixture(environmentCompiler.environment.spaceLayers(result.value))[0]!;
    // The door that has slid 0.8 m of its 0.9 m leaves a way between its rooms.
    assert.deepEqual(built.connectors.map(({ id }) => id), ["ground/door"]);
    // Door drives its own joint. Window publishes the joint of its drawn child.
    for (const [id, joint, width] of [["door", "slide", 0.9 + 2 * 0.05], ["view", "drawn:sash", 1 + 2 * 0.1]] as const) {
      const hole = built.openings.find((entry) => entry.id === `ground/${id}`)!;
      assert.deepEqual(leaves(result.value, id), [{ id: joint, unit: "m" }]);
      const across = hole.profile!.outline.map(({ x }) => x);
      assert.ok(nclose(Math.max(...across) - Math.min(...across), width, 1e-9), `${id} ${across}`);
    }
  });

  test("hangs any other door by its frame, the place one passes and the joints that open it", (): void => {
    const level = HOUSE.levels[0]!;
    const joints = ["leftLeaf", "rightLeaf"] as const;
    const content = declare({
      ...HOUSE,
      levels: [{
        ...level,
        openings: level.openings!.map((opening): AutoMovieEnvironmentLayout.IBuildingOpening =>
          opening.fill !== undefined
            ? {
                id: opening.id, kind: "door", between: opening.between, offset: 0,
                fill: {
                  type: "model",
                  model: AutoMovieArchetypePart.use(AutoMovieArchetypeSaloonDoor.part({ gap: 0.4572, mass: 8 }), { seed: 1 }),
                  aperture: "passage",
                  joints,
                },
              }
            : opening),
      }],
    });
    const result = compose([{ id: "house", type: "place", content }]);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const moved = leaves(result.value, "door");
    assert.deepEqual(moved.map(({ id }) => id).sort(), [...joints]);
    assert.ok(moved.every(({ unit }) => unit === "deg"));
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
      building.spaces
        .flatMap(({ surfaces = [] }) => surfaces)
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
      building.connectors.map(({ id, spaces }) => [id, ...spaces]),
      [["ground/door", "ground/hall", "ground/study"]],
    );
  });

  test("stands a house whose open door and flight join rooms, and no closed door", (): void => {
    const hall = {
      type: "rectangle",
      value: { x: 0, z: 0, width: 6, depth: 4 },
    } as const;
    const house = (degrees?: number): AutoMovieEnvironmentLayout.IBuildingProps => ({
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
              fill: doorFill(degrees),
              between: { from: "hall", to: "office" },
              offset: 0,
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
          run: { type: "between", from: { x: 1, z: 1.5 }, to: { x: 5, z: 1.5 } },
          width: 1,
          steps: { count: 20 },
        },
      ],
    });
    const built = (degrees?: number) => {
      const result = compileEnvironment({
        id: "town",
        entries: [{ id: "house", type: "place", content: declare(house(degrees)) }],
      });
      assert.ok(
        result.success,
        result.success ? "" : JSON.stringify(result.errors),
      );
      return result.value;
    };
    const connectors = (environment: IAutoMovieCompiledEnvironment) =>
      requireFixture(environmentCompiler.environment.spaceLayers(environment))[0]!.connectors;
    const crossing = (environment: IAutoMovieCompiledEnvironment, open: boolean) => {
      const route = environmentCompiler.environment.linkRoute({
        environment, from: "town/house/ground/hall", to: "town/house/ground/office",
        body: {
          shapes: [{
            id: "cart", kind: "box", material: "wood", halfExtents: { x: 0.2, y: 0.5, z: 0.2 },
            transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
          contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0, step: 0, gap: 0,
        },
      });
      assert.deepEqual(route.warnings ?? [], []);
      if (open) {
        assert.ok(route.success, JSON.stringify(!route.success && route.errors));
        assert.deepEqual(route.value.pieces.map(({ connectorId }) => connectorId), ["town/house/ground/door"]);
      } else {
        assert.ok(!route.success && route.value === null);
        assert.deepEqual(route.errors.map(({ kind }) => kind), ["disconnected"]);
      }
      return connectors(environment);
    };
    const open = built(90);
    const original = crossing(open, true);
    assert.deepEqual(
      connectors(open).map(({ id, spaces }) => [id, ...spaces]),
      [
        ["ground/door", "ground/hall", "ground/office"],
        ["stairs/main", "ground/hall", "upper/hall"],
      ],
    );
    assert.deepEqual(leaves(open, "door"), [{ id: "hinge", unit: "deg" }]);
    const closed = crossing(built(), false);
    assert.deepEqual(closed.map(({ id }) => id), ["stairs/main"]);
    assert.deepEqual(closed, original.filter(({ id }) => id === "stairs/main"));
    assert.deepEqual(crossing(built(90), true), original);
  });
});

describe("AutoMovieEnvironmentLayout.building faults", (): void => {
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
  test("leans a mildly tilted building with its place", (): void => {
    const result = compose([{ id: "house", place: { turn: tilt(5) }, type: "place", content: house }]);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const upright = stand();
    const leaning = result.value;
    assert.ok(upright.placements.length > 0);
    assert.deepEqual(leaning.placements.map(({ path }) => path), upright.placements.map(({ path }) => path));
    const turn = tilt(5);
    for (const [index, { frame, path }] of leaning.placements.entries()) {
      const base = upright.placements[index]!.frame;
      const rotation = AutoMovieGeometryQuaternion.multiply(turn, base.rotation);
      const position = AutoMovieGeometryQuaternion.rotateVector(turn, base.position);
      for (const axis of ["x", "y", "z", "w"] as const)
        assert.ok(nclose(frame.rotation[axis], rotation[axis], 1e-9), `${path.join("/")} rotation ${axis}`);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(frame.position[axis], position[axis], 1e-9), `${path.join("/")} position ${axis}`);
    }
  });

  for (const [name, entry] of [
    ["an overturned placement", { place: { turn: tilt(180) }, type: "place", content: house }],
    ["a window through the storey's clear height", { type: "place", content: windowed(2, 1) }],
    ["a window wider than its wall", { type: "place", content: windowed(1, 4.1) }],
    [
      "a plan of no level",
      {
        type: "place", content: declare({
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
  ] satisfies [
    string,
    AutoMovieEnvironmentLayout.IBuildingProps,
    string,
  ][]) {
    test(`reports ${name} by name`, (): void => {
      const result = compose([{ id: "house", type: "place", content: declare(props) }]);
      const faults = requireDrawnFaults(result);
      assert.ok(
        faults.some(
          ({ path }) => path === `$.entries.house.content.${reason}`,
        ),
        faults.map(({ path }) => path).join("\n"),
      );
    });
  }

  test("reports what is wrong with a door, and a turn past its hinge, at every opening of it", (): void => {
    const faultsOf = (fill: ReturnType<typeof doorFill>, ...ids: string[]) =>
      requireDrawnFaults(compose([{ id: "house", type: "place", content: declare({
        ...SHELL,
        levels: [{
          id: "ground",
          height: 2.8,
          rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } } },
          openings: ids.map((id, index) => ({
            id, kind: "door", fill, between: { from: "hall", to: null },
            edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } }, offset: index * 1.5 - 1.5,
          })),
        }],
      }) }]));
    const at = (id: string): string => `$.entries.house.content.levels.ground.openings.${id}.`;
    const turns = (faults: ReturnType<typeof faultsOf>): string[] =>
      faults.map(({ path }) => path).filter((path) => path.includes("latchTurn")).sort();
    const broken = doorFill(undefined, { latchTurn: -1 });
    const one = faultsOf(broken, "door");
    assert.ok(turns(one).length > 0 && one.every(({ path }) => path.startsWith(at("door"))), JSON.stringify(one));
    assert.deepEqual(
      turns(faultsOf(broken, "door", "east", "west")),
      ["door", "east", "west"].flatMap((id) => turns(one).map((path) => path.replace(at("door"), at(id)))),
    );
    const far = faultsOf(doorFill(179), "door");
    assert.equal(far[0]!.path, at("door") + "fill.values.hinge");
  });

  test("fills an opening by what is given for it, whatever it is called, and keeps its cut", (): void => {
    const level = HOUSE.levels[0]!;
    const outline = [{ x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 0, y: 1 }];
    const [door, view, way] = level.openings!;
    const content = declare({
      ...HOUSE,
      levels: [{ ...level, openings: [{ ...door!, kind: "hatch" }, { ...view!, kind: "vent", outline }, { ...way!, sill: 0.2 }] }],
    });
    assert.ok(content.type === "building");
    const [hatch, vent, step] = content.levels[0]!.openings!;
    assert.deepEqual([hatch!.kind, hatch!.fill.type], ["hatch", "model"]);
    assert.deepEqual(vent!.fill, { type: "void", width: 1, height: 1.2 });
    assert.deepEqual(vent!.outline, outline);
    assert.equal(step!.sill, 0.2);
    const placed = requireFixture(compose([{ id: "house", type: "place", content }]));
    const layer = requireFixture(environmentCompiler.environment.spaceLayers(placed))[0]!;
    assert.deepEqual(layer.openings.map(({ id, kind, fill }) => [id, kind, fill]), [
      ["ground/door", "hatch", "ground/door"],
      ["ground/view", "vent", null],
      ["ground/way", "passage", null],
    ]);
    const rim = layer.openings[1]!.profile!.outline;
    assert.equal(rim.length, 3);
    const xs = rim.map(({ x }) => x);
    assert.ok(nclose(Math.max(...xs) - Math.min(...xs), 1, 1e-9));
    assert.deepEqual(rim.map(({ y }) => y).sort((a, b) => a - b), [0.9, 0.9, 1.9]);
    assert.ok(nclose(environmentAnchor(placed, "house", "ground", "way").position.y, 0.2, 1e-9));
    assert.deepEqual(leaves(placed, "door"), [{ id: "hinge", unit: "deg" }]);
  });

  test("keeps the hole of a polygon footprint, as of a ring round a court", (): void => {
    const ring = (low: number, high: number) => [
      { x: low, z: low },
      { x: high, z: low },
      { x: high, z: high },
      { x: low, z: high },
    ];
    const content = declare({
      ...SHELL,
      levels: [{
        id: "ground",
        height: 2.8,
        rooms: { ring: { type: "polygon", value: { vertices: ring(0, 9), holes: [ring(3, 6)] } } },
      }],
    });
    assert.deepEqual(content.type === "building" && content.levels[0]!.rooms[0]!.outline, {
      type: "polygon",
      vertices: ring(0, 9),
      holes: [ring(3, 6)],
    });
    const placed = compose([{ id: "house", type: "place", content }]);
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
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
    const placed = compose([{ id: "house", type: "place", content: declare(office) }]);
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
    const view = environmentAnchor(placed.value, "house", "ground", "view").position;
    assert.ok(
      nclose(view.x, 9, 1e-9) &&
        nclose(view.y, 0.9, 1e-9) &&
        nclose(view.z, 1.75, 1e-9),
      JSON.stringify(view),
    );
  });

  test("admits a building turned about the vertical", (): void => {
    const turned = compose([
      {
        id: "house",
        type: "place", content: house,
        place: {
          turn: AutoMovieGeometryQuaternion.prepareAxisAngle(
            AutoMovieGeometryVector3.create(0, 1, 0),
          )(135),
        },
      },
    ]);
    assert.ok(turned.success);
    assert.equal(requireFixture(environmentCompiler.environment.spaceLayers(turned.value))[0]!.id, "town/house");
  });
});
