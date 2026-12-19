import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieBuiltEnvironment,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentStair,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangulateRegion } from "../../planar-region/triangulateRegion";
import { planBuiltRoute } from "../../built-route/planBuiltRoute";
import { modelRestExtent } from "../../model-rest-geometry/modelRestExtent";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";
import { layEnvironmentPlate } from "../layEnvironmentPlate";

describe("draftEnvironmentBuilding", (): void => {
  it("stands an opening on the stated side of a shared wall", (): void => {
    const place = compile(
      building({
        openings: [
          door("east", "a", "b", { align: "start", offset: 0.5 }),
        ],
      }),
    );
    // The wall runs along +Z at x = 4; +Z from a to b is the world's +X, so the
    // wall's own +X is the world's -Z and starts at its far end.
    const frame = place.anchors["house/ground/east"]!;
    near(frame, { x: 4, y: 0, z: 3 - 0.5 - 0.45 });
    assert.ok(
      qclose(frame.rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }),
    );
    near(place.anchors["house/ground/east/clear/left"], {
      x: 4,
      y: 0,
      z: 3 - 0.5,
    });
    near(place.anchors["house/ground/east/clear/head"], {
      x: 4,
      y: 2,
      z: 3 - 0.5 - 0.45,
    });
    const built = place.builtEnvironments[0]!;
    assert.deepEqual(
      built.connectors.map(({ from, to }) => [from, to]),
      [["ground/a", "ground/b"]],
    );
    const start = built.connectors[0]!.route[0]!;
    assert.ok(vclose(start, { x: 3.9, y: 0, z: 2.05 }), JSON.stringify(start));
  });

  it("mirrors an opening stated from the other side", (): void => {
    const place = compile(
      building({
        openings: [
          door("west", "b", "a", { align: "start", offset: 0.5 }),
        ],
      }),
    );
    near(place.anchors["house/ground/west"], { x: 4, y: 0, z: 0.5 + 0.45 });
  });

  it("stands an opening at the end of its wall", (): void => {
    const place = compile(
      building({
        openings: [
          door("east", "a", "b", { align: "end", offset: -0.1 }),
        ],
      }),
    );
    near(place.anchors["house/ground/east"], { x: 4, y: 0, z: 0.55 });
  });

  it("lets openings meet edge to edge", (): void => {
    const place = compile(
      building({
        openings: [
          door("one", "a", "b"),
          door("two", "b", "a", { offset: 0.9 }),
        ],
      }),
    );
    const one = place.anchors["house/ground/one"]!.translation;
    const two = place.anchors["house/ground/two"]!.translation;
    same(Math.hypot(one.x - two.x, one.z - two.z), 0.9);
  });

  it("refuses an opening beyond its wall's end with the missing length", (): void => {
    const errors = refuse(
      building({
        openings: [
          door("east", "a", "b", { align: "start" }),
        ],
      }),
    );
    assert.equal(errors.length, 1);
    assert.match(errors[0]!.reason, /"east"/);
    // The outdoor walls' inner faces lie 0.1 m inside the corner.
    same(errors[0]!.value as number, 0.1);
  });

  it("refuses openings that meet, match no wall or match two", (): void => {
    const errors = refuse(
      building({
        openings: [
          door("one", "a", "b"),
          door("two", "b", "a", { offset: 0.5 }),
          door("three", "a", "c"),
          door("four", "a", null),
        ],
      }),
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.house.content.levels.ground.openings.two",
        "entries.house.content.levels.ground.openings.three.wall.to",
        "entries.house.content.levels.ground.openings.four.wall",
      ],
    );
  });

  it("divides a hinged door into its frame and its leaf", (): void => {
    const place = compile(
      building({
        openings: [
          {
            id: "door",
            kind: "door",
            wall: { from: "a", to: "b" },
            fill: {
              type: "model",
              model: { type: "compiled", model: DOOR },
              aperture: "way",
              joints: ["hinge"],
              values: { hinge: 90 },
            },
          },
        ],
      }),
    );
    const built = place.builtEnvironments[0]!;
    const opening = built.openings[0]!;
    assert.equal(opening.fill, "ground/door");
    assert.equal(opening.operation!.panels[0]!.element, "ground/door");
    assert.equal(opening.operation!.hardware![0]!.element, "ground/door/frame");
    assert.equal(opening.operation!.state, "open");
    assert.deepEqual(
      opening.operation!.states.map(({ id }) => id),
      ["closed", "open"],
    );
    same(opening.operation!.states[1]!.panels[0]!.value, Math.PI / 2);
    const leaf = place.stage.set.find(
      ({ node }) => node === "yard/house/ground/door",
    )!;
    // The leaf stands open along the model's +Z, which is the world's +X.
    assert.ok(
      vclose(leaf.position, { x: 4, y: 0, z: 1.95 }),
      JSON.stringify(leaf.position),
    );
    assert.ok(
      qclose(leaf.rotation!, { x: 0, y: 0, z: 0, w: 1 }),
      JSON.stringify(leaf.rotation),
    );
    assert.deepEqual(
      place.runtime.props.map(({ node }) => node),
      ["yard/house/ground/door"],
    );
    assert.deepEqual(
      place.runtime.props[0]!.model.affordances!.map(({ id, rides }) => [id, rides]),
      [["handle", undefined]],
    );
    near(place.anchors["house/ground/door/handle"], {
      x: 4.04,
      y: 1,
      z: 1.95 - 0.8,
    });
    // Open by a quarter turn, the leaf leaves the doorway free.
    assert.equal(built.connectors.length, 1);
  });

  it("joins no rooms through a door that stands closed", (): void => {
    const place = compile(
      building({
        openings: [
          {
            id: "door",
            kind: "door",
            wall: { from: "a", to: "b" },
            fill: {
              type: "model",
              model: { type: "compiled", model: DOOR },
              aperture: "way",
              joints: ["hinge"],
            },
          },
        ],
      }),
    );
    const built = place.builtEnvironments[0]!;
    assert.equal(built.connectors.length, 0);
    const { state, states } = built.openings[0]!.operation!;
    assert.equal(state, "closed");
    // Nothing states how far it opens, so `open` is the end of its travel.
    same(states[1]!.panels[0]!.value, (110 * Math.PI) / 180);
  });

  it("paints the floor slabs apart from the rest", (): void => {
    const place = compile({ ...building({}), floor: { color: "#102030" } });
    const colors = ["floor", "ceiling"].map(
      (kind) =>
        place.runtime.models.find(({ id }) => id === `yard/house/ground/a/${kind}`)!
          .materials[0]!,
    );
    assert.notDeepEqual(colors[0], colors[1]);
  });

  it("climbs to the floor above by equal steps through both slabs", (): void => {
    const content = building({}, [
      {
        id: "stair",
        from: { level: "ground", room: "a" },
        to: { level: "upper", room: "a" },
        run: { type: "going", from: { x: 1, z: 0.5 }, heading: 90, going: 0.17 },
        width: 0.8,
        steps: { maximumRiser: 0.2, minimumGoing: 0.15 },
        headroom: 2,
      },
    ]);
    const place = compile(content);
    const built: IAutoMovieBuiltEnvironment = place.builtEnvironments[0]!;
    const stair = built.connectors[0]!;
    // 2.5 m of storey and two slabs of 0.1 m over 0.2 m risers.
    assert.equal(stair.steps!.count, 14);
    same(stair.steps!.count * stair.steps!.rise, 2.7, 1e-9);
    assert.equal(stair.id, "stairs/stair");
    near(place.anchors["house/stairs/stair/from"], { x: 1, y: 0, z: 0.5 });
    near(place.anchors["house/stairs/stair/to"], {
      x: 1 + 14 * 0.17,
      y: 2.7,
      z: 0.5,
    });
    // Two steps leave 2 m below the ceiling: 2.5 - 2 * 0.192857 >= 2.
    same(stair.clearHeight!, 2.5 - 2 * (2.7 / 14));
    const upper = built.surfaces.find(
      ({ surface }) => surface.id === "yard/house/upper/a/floor",
    )!;
    // The flight stands flush with the wall's face at z = 0.1, so it cuts a
    // notch in the free floor and a hole in the slab, which reaches further.
    assert.equal(upper.surface.holes, undefined);
    const notch = upper.surface.polygon.filter(({ x }) => x > 0.2 && x < 3.8);
    const xs = notch.map(({ x }) => x);
    same(Math.min(...xs), 1 + 2 * 0.17);
    same(Math.max(...xs), 1 + 14 * 0.17);
    same(Math.max(...notch.map(({ z }) => z)), 0.9);
    // The landing is 0.52 m deep, so it holds a radius up to 0.26 m.
    const route = planBuiltRoute(built, {
      from: { space: "ground/a", point: { x: 0.5, y: 0, z: 2 } },
      to: { space: "upper/a", point: { x: 0.5, y: 2.7, z: 2 } },
      radius: 0.25,
      height: 1.8,
      at: 0,
      tolerance: 0,
    });
    assert.ok(
      route.success,
      route.success ? "" : JSON.stringify(route.errors, null, 2),
    );
  });

  it("leaves two floors beside a flight from wall to wall", (): void => {
    const place = compile(
      building({}, [
        {
          id: "stair",
          from: { level: "ground", room: "a" },
          to: { level: "upper", room: "a" },
          run: {
            type: "between",
            from: { x: 2, z: 0.1 },
            to: { x: 2, z: 2.9 },
          },
          width: 0.8,
          steps: { count: 14 },
        },
      ]),
    );
    const areas = place.builtEnvironments[0]!.surfaces.filter(({ surface }) =>
      surface.id.startsWith("yard/house/upper/a/floor"),
    );
    assert.deepEqual(
      areas.map(({ surface }) => surface.id).sort(),
      ["yard/house/upper/a/floor", "yard/house/upper/a/floor-2"],
    );
  });

  it("refuses flights that overlap each other, by name", (): void => {
    const flight = (id: string, z: number): IAutoMovieEnvironmentStair => ({
      id,
      from: { level: "ground", room: "a" },
      to: { level: "upper", room: "a" },
      run: { type: "going", from: { x: 1, z }, heading: 90, going: 0.17 },
      width: 0.8,
      steps: { count: 14 },
    });
    compile(building({}, [flight("one", 0.5), flight("two", 1.3)]));
    const [error, ...rest] = refuse(
      building({}, [flight("one", 0.5), flight("two", 1.2)]),
    ).filter(({ path }) => path.endsWith("stairs.two"));
    assert.match(error!.reason, /"stairs\.one"/);
    same(error!.value as number, -0.1);
    // The lower room and the upper one each refuse them.
    assert.equal(rest.length, 1);
  });

  it("refuses a flight outside its limits, its headroom or its room", (): void => {
    const stair = (
      rest: Partial<IAutoMovieEnvironmentStair>,
    ): IAutoMovieEnvironmentStair => ({
      id: "stair",
      from: { level: "ground", room: "a" },
      to: { level: "upper", room: "a" },
      run: { type: "going", from: { x: 1, z: 0.5 }, heading: 90, going: 0.17 },
      width: 0.8,
      steps: { count: 14 },
      ...rest,
    });
    for (const [rest, path] of [
      [{ steps: { count: 10, maximumRiser: 0.2 } }, "stairs.stair.steps"],
      [{ headroom: 2.6 }, "stairs.stair.headroom"],
      [{ run: { type: "going", from: { x: 2, z: 0.5 }, heading: 90, going: 0.17 } }, "stairs.stair"],
      [{ to: { level: "ground", room: "a" } }, "stairs.stair.to"],
    ] as const) {
      const errors = refuse(building({}, [stair(rest as Partial<IAutoMovieEnvironmentStair>)]));
      assert.ok(
        errors.some((error) => error.path === `entries.house.content.${path}`),
        errors.map((error) => `${error.path}: ${error.reason}`).join("\n"),
      );
    }
  });

  it("stacks slabs and walls without a gap", (): void => {
    const place = compile(building({}));
    const extent = (element: string) => {
      const piece = place.stage.set.find(
        ({ node }) => node === `yard/house/${element}`,
      )!;
      const model = place.runtime.models.find(({ id }) => id === piece.model)!;
      const { min, max } = modelRestExtent(model)!;
      return [min.y + piece.position.y, max.y + piece.position.y];
    };
    const wall = place.stage.set.find(({ node }) => node.includes("/ground/wall/"))!;
    for (const [element, bottom, top] of [
      ["ground/a/floor", -0.1, 0],
      [wall.node.slice("yard/house/".length), 0, 2.5],
      ["ground/a/ceiling", 2.5, 2.6],
      ["upper/a/floor", 2.6, 2.7],
    ] as const) {
      const [low, high] = extent(element);
      same(low!, bottom);
      same(high!, top);
    }
  });
});

function same(actual: number, expected: number, within?: number): void {
  assert.ok(nclose(actual, expected, within), `${actual} is not ${expected}`);
}

function near(
  anchor: IAutoMovieTransform | undefined,
  expected: IAutoMovieVector3,
): void {
  assert.ok(
    anchor !== undefined && vclose(anchor.translation, expected),
    `${JSON.stringify(anchor?.translation)} is not ${JSON.stringify(expected)}`,
  );
}

/** Two rooms of 4 by 3 and 2 by 3 m below one of 4 by 3 m. */
function building(
  ground: Partial<IAutoMovieEnvironmentLevel>,
  stairs: IAutoMovieEnvironmentStair[] = [],
): IAutoMovieEnvironmentBuilding {
  const a = {
    id: "a",
    outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 3 },
  } as const;
  return {
    type: "building",
    wallThickness: 0.2,
    slabThickness: 0.1,
    finish: { color: "#c0c0c0", material: "wood" },
    levels: [
      {
        id: "ground",
        height: 2.5,
        rooms: [
          a,
          { id: "b", outline: { type: "rectangle", x: 4, z: 0, width: 2, depth: 3 } },
        ],
        ...ground,
      },
      { id: "upper", height: 2.4, rooms: [a] },
    ],
    stairs,
  };
}

function door(
  id: string,
  from: string,
  to: string | null,
  along?: IAutoMovieEnvironmentOpening["along"],
): IAutoMovieEnvironmentOpening {
  return {
    id,
    kind: "passage",
    wall: { from, to },
    ...(along === undefined ? {} : { along }),
    fill: { type: "void", width: 0.9, height: 2 },
  };
}

function box(
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
): Pick<IAutoMovieModelPart, "id" | "geometry" | "transform"> {
  const region = triangulateRegion(
    [
      { x: x[0], y: z[0] },
      { x: x[1], y: z[0] },
      { x: x[1], y: z[1] },
      { x: x[0], y: z[1] },
    ],
    [],
    id,
  );
  assert.ok(region.success);
  return layEnvironmentPlate(id, region.value, y[0], y[1] - y[0]);
}

/** A frame of 1 by 2.1 m whose leaf hangs at x = -0.45 and opens toward +Z. */
const DOOR: IAutoMovieModel = {
  ...buildEnvironmentSolid("door", "door", { color: "#805030" }, [
    box("left", [-0.5, -0.45], [0, 2.1], [-0.05, 0.05]),
    box("right", [0.45, 0.5], [0, 2.1], [-0.05, 0.05]),
    box("head", [-0.45, 0.45], [2, 2.1], [-0.05, 0.05]),
    box("leaf", [-0.45, 0.45], [0, 2], [0, 0.04]),
  ]),
  affordances: [
    {
      id: "hinge",
      kind: "hinge",
      // `+Y` downward, so that the right-hand turn takes the leaf to +Z.
      frame: frame(-0.45, 0, 0, { x: 1, y: 0, z: 0, w: 0 }),
      extent: null,
      travel: 110,
      parts: ["leaf"],
    },
    {
      id: "handle",
      kind: "handle",
      frame: frame(0.35, 1, 0.04, { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }),
      extent: null,
      symmetry: "half",
      rides: "hinge",
    },
    {
      id: "way",
      kind: "aperture",
      frame: frame(0.02, 0, 0, { x: 0, y: 0, z: 0, w: 1 }),
      extent: null,
      width: 0.86,
      height: 2,
    },
  ],
};

function frame(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieAffordance["frame"]["rotation"],
): IAutoMovieAffordance["frame"] {
  return { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

function run(content: IAutoMovieEnvironmentBuilding) {
  return compileEnvironment(
    { id: "yard", entries: [{ id: "house", content }] },
    createEnvironmentMemory(),
  );
}

function compile(
  content: IAutoMovieEnvironmentBuilding,
): IAutoMovieCompiledEnvironment {
  const result = run(content);
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function refuse(content: IAutoMovieEnvironmentBuilding): readonly IAutoMovieError[] {
  const result = run(content);
  assert.ok(!result.success);
  return result.errors;
}
