import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentLift,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPlace,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelRestExtent } from "../../model-rest-geometry/modelRestExtent";
import { AutoMovieCoreEnvironmentCompiler } from "../../../environment/AutoMovieCoreEnvironmentCompiler";
import { AutoMovieCoreSpace } from "../../../space/AutoMovieCoreSpace";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";

describe("draftEnvironmentLift", (): void => {
  it("stands the car, its open doors and every stop in the world", (): void => {
    const place = compile([
      { id: "lift", content: lift({}), place: TURNED },
    ]);
    // The quarter turn lays the way out of the car along the world's +X.
    near(place, "lift/lobby", { x: 5, y: 1, z: 2 });
    near(place, "lift/roof", { x: 5, y: 8, z: 2 });
    assert.ok(qclose(place.anchors["lift/roof"]!.rotation, QUARTER));
    // Gap, the leaf behind the wall, the wall and the landing.
    near(place, "lift/lobby/approach", { x: 5 + 0.05 + 0.03 + 0.2 + 1.5, y: 1, z: 2 });
    // The plate stands 0.9 m toward the lift's +X, which is the world's -Z.
    near(place, "lift/deck/call", { x: 5.28 + 0.02, y: 1 + 3.5 + 1.1, z: 2 - 0.9 });
    // The car stands open at the roof: each leaf is 0.5 m aside.
    const car = stands(place, "cab");
    assert.ok(vclose(car, { x: 5, y: 8, z: 2 }), JSON.stringify(car));
    near(place, "lift/cab/handle", { x: 5.03, y: 8 + 1, z: 2 - (0.1 + 0.5) });
    near(place, "lift/cab/seat", { x: 5 - 0.7, y: 8, z: 2 });
    const leaf = stands(place, "stops/roof/doors/rightDoor");
    const shut = stands(place, "stops/lobby/doors/rightDoor");
    assert.ok(vclose(leaf, { x: shut.x, y: shut.y + 7, z: shut.z + 0.5 }));
  });

  it("drafts equal lifts once and places both", (): void => {
    const content = lift({});
    const memory = createEnvironmentMemory();
    const result = compileEnvironment(
      {
        id: "yard",
        entries: [
          { id: "one", content },
          { id: "two", content, place: { offset: { x: 9, y: 0, z: 0 } } },
        ],
      },
      memory,
    );
    assert.ok(result.success, JSON.stringify(result));
    assert.equal(memory.drafts.size, 1);
    near(result.value, "one/roof", { x: 0, y: 7, z: 0 });
    near(result.value, "two/roof", { x: 9, y: 7, z: 0 });
  });

  it("travels between its stops by the states of one connector", (): void => {
    const place = compile([{ id: "lift", content: lift({}) }]);
    const [connector] = place.builtEnvironments[0]!.connectors;
    assert.deepEqual(
      [connector!.from, connector!.to, connector!.landings],
      ["stops/lobby", "stops/roof", [{ space: "stops/deck", at: 0.5 }]],
    );
    // The narrower doorway is the car's.
    same(connector!.width!, 0.96);
    same(connector!.clearHeight!, 1.95);
    const { carriages, states, state } = connector!.operation!;
    assert.deepEqual(
      carriages.map(({ id, motion }) => [id, motion.max]),
      [
        ["cab", 7],
        ["cab/leftDoor", 0.5],
        ["cab/rightDoor", 0.5],
      ],
    );
    assert.deepEqual(
      states.map(({ id, carriages: values }) => [
        id,
        ...values.map(({ value }) => value),
      ]),
      [
        ["lobby", 0, 0, 0],
        ["lobby/open", 0, 0.5, 0.5],
        ["deck", 3.5, 0, 0],
        ["deck/open", 3.5, 0.5, 0.5],
        ["roof", 7, 0, 0],
        ["roof/open", 7, 0.5, 0.5],
      ],
    );
    assert.equal(state, "roof/open");
    assert.deepEqual(
      place.builtEnvironments[0]!.openings.map(({ id, operation }) => [
        id,
        operation!.state,
      ]),
      [
        ["stops/lobby/opening", "closed"],
        ["stops/deck/opening", "closed"],
        ["stops/roof/opening", "open"],
      ],
    );
  });

  it("sizes the shaft by the car, its open doors and the landing leaves", (): void => {
    const place = compile([{ id: "lift", content: lift({}) }]);
    const { min, max } = extent(place, "walls");
    // An open leaf of the car reaches 1 m aside, and the clearance counts from it.
    same(min.x, -1 - 0.1 - 0.2);
    same(max.x, 1 + 0.1 + 0.2);
    same(min.z, -1.45 - 0.1 - 0.2);
    same(max.z, 0.05 + 0.03 + 0.2);
    same(min.y, -0.4 - 0.2);
    same(max.y, 7 + 2.3 + 0.5 + 0.2);
  });

  it("carries a walker from the landing's edge at the car to its end", (): void => {
    const place = compile([{ id: "lift", content: lift({}) }]);
    const heightAt = AutoMovieCoreSpace.prepareHeightAt({
      id: "deck",
      surfaces: place.stage.space!.surfaces.filter(({ id }) =>
        id.startsWith("yard/lift/stops/deck/"),
      ),
      walkable: place.stage.space!.walkable.filter((id) =>
        id.startsWith("yard/lift/stops/deck/"),
      ),
    });
    for (const z of [0.06, 0.2, 0.3, 1.7]) same(heightAt(0, z)!, 3.5);
    for (const [x, z] of [
      [0, 0.04],
      [0.51, 0.2],
      [0, 1.79],
      [1.01, 1],
    ] as const)
      assert.equal(heightAt(x, z), null);
    // The nosing lies under the leaf that stands in the shaft.
    const slab = extent(place, "stops/deck/landing");
    same(slab.min.z, 0.05);
    same(slab.min.y, -0.25);
    assert.deepEqual(
      place.runtime.props
        .find(({ node }) => node === "yard/lift/stops/deck/landing")!
        .model.affordances!.map(({ id, width, depth }) => [
          id,
          width,
          Math.round(depth! * 1e9) / 1e9,
        ]),
      [
        ["floor", 2, 1.5],
        ["sill", 1, 1.73],
      ],
    );
  });

  it("sizes an unsized landing by the shaft and places an unplaced plate on its wall", (): void => {
    const place = compile([
      { id: "lift", content: lift({ landing: UNSIZED, call: UNPLACED }) },
    ]);
    const walls = extent(place, "walls");
    const slab = extent(place, "stops/deck/landing");
    same(slab.min.x, walls.min.x);
    same(slab.max.x, walls.max.x);
    // The plate stands on the wall between the doors' jamb and the wall's end.
    const press: IAutoMovieVector3 = place.anchors["lift/deck/call"]!.translation;
    assert.ok(press.x - 0.05 > 0.55 && press.x + 0.05 < walls.max.x, `${press.x}`);
  });

  it("stops in the doorways of a building whose walls are its shaft", (): void => {
    const { shaft, landing, ...bare } = lift({
      stops: [
        { id: "upper", at: { type: "anchor", anchor: "house/upper/hoist" } },
        { id: "ground", at: { type: "anchor", anchor: "house/ground/hoist" } },
      ],
      rest: { stop: "upper", doors: "closed" },
    });
    assert.ok(shaft !== undefined && landing !== undefined);
    // The doorway's wall runs along +X at z = 0 and faces +Z out of the room.
    const entries = (z: number): IAutoMovieEnvironmentEntry[] => [
      { id: "lift", content: bare, place: { offset: { x: 2, y: 0, z } } },
      HOUSE,
    ];
    const place = compile(entries(3 - 0.18));
    near(place, "lift/ground", { x: 2, y: 0, z: 2.82 });
    near(place, "lift/upper", { x: 2, y: 3, z: 2.82 });
    near(place, "lift/upper/approach", { x: 2, y: 3, z: 3.1 });
    near(place, "lift/cab/seat", { x: 2,y: 3, z: 2.82 - 0.7 });
    assert.deepEqual(
      place.builtEnvironments
        .find(({ id }) => id === "yard/lift")!
        .connectors[0]!.operation!.states.map(({ id }) => id),
      ["ground", "ground/open", "upper", "upper/open"],
    );
    const errors = refuse(entries(3 - 0.18 + 0.01));
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["ground", "upper"].map(
        (stop) => `entries.lift.content.stops.${stop}.at.anchor`,
      ),
    );
    same((errors[0]!.value as IAutoMovieVector3).z, -0.01);
  });

  it("refuses an anchor that faces another way, with the angle", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [
            { id: "lobby", at: { type: "local", height: 0 } },
            { id: "roof", at: { type: "anchor", anchor: "post" } },
          ],
        }),
      },
      {
        id: "post",
        content: {
          type: "mass",
          outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
          height: 1,
          finish: STEEL,
        },
        place: { offset: { x: 0, y: 4, z: 0 }, turn: QUARTER },
      },
    ]);
    assert.equal(errors.length, 1);
    assert.match(errors[0]!.reason, /turned by (90|89\.99)/);
  });

  it("refuses an anchor off the shaft's axis with its distance", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [
            { id: "lobby", at: { type: "local", height: 0 } },
            { id: "roof", at: { type: "anchor", anchor: "post" } },
          ],
        }),
      },
      {
        id: "post",
        content: {
          type: "mass",
          outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
          height: 1,
          finish: STEEL,
        },
        place: { offset: { x: 1, y: 4, z: 0 } },
      },
    ]);
    assert.equal(errors.length, 1);
    assert.equal(
      errors[0]!.path,
      "entries.lift.content.stops.roof.at.anchor",
    );
    assert.match(errors[0]!.reason, /lies 1 m from the lift's/);
    assert.equal((errors[0]!.value as IAutoMovieVector3).x, 1);
  });

  it("admits stops exactly apart and refuses closer ones with the least", (): void => {
    const stops = (height: number) =>
      lift({
        stops: [
          { id: "roof", at: { type: "local", height } },
          { id: "lobby", at: { type: "local", height: 0 } },
        ],
      });
    // A hole of 2.05 m below a slab of 0.25 m.
    compile([{ id: "lift", content: stops(2.3) }]);
    const [error, ...rest] = refuse([{ id: "lift", content: stops(2.29) }]);
    assert.equal(rest.length, 0);
    assert.equal(error!.path, "entries.lift.content.stops.roof.at");
    assert.deepEqual(error!.value, 2.29);
  });

  it("refuses a gap, pit, landing or plate that the models do not fit", (): void => {
    for (const [rest, path] of [
      [{ gap: 0.029 }, "gap"],
      [{ shaft: { ...SHAFT, pit: 0.24 } }, "shaft.pit"],
      [{ landing: { ...LANDING, width: 0.9 } }, "landing.width"],
      // The landing ends inside the front wall, which ends 0.23 m from its edge.
      [{ landing: { ...LANDING, depth: 0.23 } }, "landing.depth"],
      [{ shaft: undefined, landing: UNSIZED }, "landing.width"],
      [{ shaft: undefined, call: UNPLACED }, "call.x"],
      [{ call: { ...CALL, x: 0.59 } }, "call.x"],
      [{ call: { ...CALL, x: 1.26 } }, "call.x"],
      [{ call: { ...CALL, press: "knob" } }, "call.press"],
      [{ doors: { ...DOORS, model: slow(DOORS.model) } }, "doors.joints"],
      [{ doors: { ...DOORS, aperture: undefined } }, "doors.aperture"],
      [{ doors: { ...DOORS, values: { leftDoor: 0.1 } } }, "doors.values"],
      [{ car: { ...CAR, model: slow(CAR.model) } }, "car.joints"],
      [{ car: { ...CAR, entrance: "seat" } }, "car.entrance"],
    ] satisfies [Partial<IAutoMovieEnvironmentLift>, string][]) {
      const errors = refuse([{ id: "lift", content: lift(rest) }]);
      assert.deepEqual(
        errors.map((error) => error.path),
        [`entries.lift.content.${path}`],
        errors.map(({ reason }) => reason).join("\n"),
      );
    }
    compile([{ id: "lift", content: lift({ gap: 0.03 }) }]);
  });

  it("reports every independent fault at once", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [
            { id: "cab", at: { type: "local", height: Number.NaN } },
            { id: "a/b", at: { type: "local", height: 3 } },
          ],
          rest: { stop: "roof", doors: "open" },
          gap: 0,
          landing: { ...LANDING, depth: 0 },
          shaft: { ...SHAFT, clearance: -1 },
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path.replace("entries.lift.content.", "")),
      [
        "stops.cab",
        "stops.cab.at.height",
        "stops.a/b",
        "rest.stop",
        "landing.depth",
        "shaft.clearance",
        "gap",
      ],
    );
  });

  it("refuses a lift with fewer than two stops", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [{ id: "only", at: { type: "local", height: 0 } }],
          rest: { stop: "only", doors: "closed" },
        }),
      },
    ]);
    assert.equal(errors.length, 1);
    assert.equal(errors[0]!.path, "entries.lift.content.stops");
    assert.equal(errors[0]!.value, 1);
  });

  it("finds stops too close together even when the car cannot be read", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          car: { ...CAR, entrance: "seat" },
          stops: [
            { id: "lobby", at: { type: "local", height: 0 } },
            { id: "roof", at: { type: "local", height: 1 } },
          ],
          rest: { stop: "lobby", doors: "closed" },
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.lift.content.stops.roof.at",
        "entries.lift.content.car.entrance",
      ],
    );
  });

  it("reports stops that stand too close together with a gap that is too small", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [
            { id: "lobby", at: { type: "local", height: 0 } },
            { id: "roof", at: { type: "local", height: 1 } },
          ],
          rest: { stop: "lobby", doors: "closed" },
          gap: 0.02,
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.lift.content.stops.roof.at", "entries.lift.content.gap"],
    );
  });

  it("refuses an invalid landing or shaft finish", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          landing: { ...LANDING, finish: { color: "red" } },
          shaft: { ...SHAFT, finish: { color: "red" } },
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.lift.content.landing.finish",
        "entries.lift.content.shaft.finish",
      ],
    );
  });

  it("refuses a landing that states no thickness", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          landing: {
            ...LANDING,
            thickness: undefined as unknown as number,
          },
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.lift.content.landing.thickness"],
    );
  });

  it("refuses two stops with one name", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [
            { id: "lobby", at: { type: "local", height: 0 } },
            { id: "lobby", at: { type: "local", height: 7 } },
          ],
          rest: { stop: "lobby", doors: "closed" },
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.lift.content.stops.lobby", "lobby"]],
    );
    assert.match(errors[0]!.reason, /already has a stop "lobby"/);
  });

  it("refuses unknown stop height and rest door branches", (): void => {
    const errors = refuse([
      {
        id: "lift",
        content: lift({
          stops: [
            { id: "lobby", at: { type: "local", height: 0 } },
            {
              id: "roof",
              at: { type: "world", anchor: "x" } as unknown as {
                type: "local";
                height: number;
              },
            },
            { id: "deck", at: { type: "local", height: 3.5 } },
          ],
          rest: { stop: "lobby", doors: "ajar" as never },
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [
        ["entries.lift.content.stops.roof.at.type", "world"],
        ["entries.lift.content.rest.doors", "ajar"],
      ],
    );
  });

  it("refuses a car aperture without positive size", (): void => {
    const content = (() => {
      assert.ok(CAR.model.type === "compiled");
      const model = CAR.model.model;
      return {
        ...CAR,
        model: {
          type: "compiled" as const,
          model: {
            ...model,
            affordances: model.affordances!.map((affordance) =>
              affordance.id === "way"
                ? { ...affordance, width: 0 }
                : affordance,
            ),
          },
        },
      };
    })();
    const errors = refuse([{ id: "lift", content: lift({ car: content }) }]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.lift.content.car.entrance.width", 0]],
    );
  });
});

const QUARTER: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};
const TURNED: IAutoMovieEnvironmentPlace = {
  offset: { x: 5, y: 1, z: 2 },
  turn: QUARTER,
};
const STEEL = { color: "#b0b4b8", material: "steel" } as const;

function box(
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
): Pick<IAutoMovieModelPart, "id" | "geometry" | "transform"> {
  return {
    id,
    geometry: {
      type: "primitive",
      shape: {
        type: "box",
        width: x[1] - x[0],
        height: y[1] - y[0],
        depth: z[1] - z[0],
      },
    },
    transform: {
      translation: {
        x: (x[0] + x[1]) / 2,
        y: (y[0] + y[1]) / 2,
        z: (z[0] + z[1]) / 2,
      },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function site(
  id: string,
  kind: IAutoMovieAffordance["kind"],
  [x, y, z]: readonly [number, number, number],
  rest: Partial<IAutoMovieAffordance> = {},
): IAutoMovieAffordance {
  return {
    id,
    kind,
    extent: null,
    frame: {
      translation: { x, y, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    ...rest,
  };
}

/** Two leaves of 0.5 m that slide apart by their width, from `z` outward. */
function leaves(y: number, z: number) {
  return {
    parts: [
      box("left", [0, 0.5], [y, y + 2], [z, z + 0.03]),
      box("right", [-0.5, 0], [y, y + 2], [z, z + 0.03]),
    ],
    joints: [
      site("leftDoor", "slider", [0, y, z], { travel: 0.5, parts: ["left"] }),
      {
        ...site("rightDoor", "slider", [0, y, z], {
          travel: 0.5,
          parts: ["right"],
        }),
        frame: {
          translation: { x: 0, y, z },
          rotation: { x: 0, y: 1, z: 0, w: 0 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
}

/**
 * A car of 1.2 by 2.35 by 1.45 m whose sill lies at (0, 0.2, 0.4) of its model,
 * with 0.05 m of floor below it.
 */
const CAR: IAutoMovieEnvironmentLift["car"] = ((): IAutoMovieEnvironmentLift["car"] => {
  const doors = leaves(0.2, 0.4);
  return {
    entrance: "way",
    joints: ["leftDoor", "rightDoor"],
    model: {
      type: "compiled",
      model: {
        ...buildEnvironmentSolid("cab", "cab", STEEL, [
          box("floor", [-0.6, 0.6], [0.15, 0.2], [-1.05, 0.4]),
          box("back", [-0.6, 0.6], [0.15, 2.5], [-1.05, -1]),
          ...doors.parts,
        ]),
        affordances: [
          ...doors.joints,
          site("way", "aperture", [0, 0.2, 0.4], { width: 0.96, height: 1.95 }),
          site("seat", "seat", [0, 0.2, -0.3]),
          site("handle", "handle", [0.1, 1.2, 0.43], {
            symmetry: "half",
            rides: "leftDoor",
          }),
        ],
      },
    },
  };
})();

/** Doors with jambs of 0.05 m whose leaves stand behind a wall of 0.2 m. */
const DOORS: IAutoMovieEnvironmentLift["doors"] = ((): IAutoMovieEnvironmentLift["doors"] => {
  const doors = leaves(0, -0.13);
  return {
    type: "model",
    aperture: "way",
    joints: ["leftDoor", "rightDoor"],
    model: {
      type: "compiled",
      model: {
        ...buildEnvironmentSolid("doors", "doors", STEEL, [
          box("left-jamb", [0.5, 0.55], [0, 2.05], [-0.1, 0.1]),
          box("right-jamb", [-0.55, -0.5], [0, 2.05], [-0.1, 0.1]),
          box("head", [-0.5, 0.5], [2, 2.05], [-0.1, 0.1]),
          ...doors.parts,
        ]),
        affordances: [
          ...doors.joints,
          site("way", "aperture", [0, 0, 0], { width: 1, height: 2 }),
        ],
      },
    },
  };
})();

const PLATE: IAutoMovieModel = {
  ...buildEnvironmentSolid("plate", "plate", STEEL, [
    box("plate", [-0.05, 0.05], [-0.1, 0.1], [0, 0.02]),
  ]),
  affordances: [site("button", "button", [0, 0, 0.02])],
};

const SHAFT: NonNullable<IAutoMovieEnvironmentLift["shaft"]> = {
  clearance: 0.1,
  pit: 0.4,
  overhead: 0.5,
  finish: STEEL,
};
/** A landing 1.73 m deep from its edge at the car, 1.5 m of it past the wall. */
const LANDING: NonNullable<IAutoMovieEnvironmentLift["landing"]> = {
  width: 2,
  depth: 1.73,
  thickness: 0.25,
  finish: STEEL,
};
const UNSIZED: NonNullable<IAutoMovieEnvironmentLift["landing"]> = {
  depth: LANDING.depth,
  thickness: LANDING.thickness,
  finish: LANDING.finish,
};
const CALL: NonNullable<IAutoMovieEnvironmentLift["call"]> = {
  model: { type: "compiled", model: PLATE },
  press: "button",
  x: 0.9,
  y: 1.1,
};
const UNPLACED: NonNullable<IAutoMovieEnvironmentLift["call"]> = {
  model: CALL.model,
  press: CALL.press,
  y: CALL.y,
};

/** Two storeys of 3 m whose front wall at z = 3 has a doorway at x = 2. */
const HOUSE: IAutoMovieEnvironmentEntry = {
  id: "house",
  content: {
    type: "building",
    wallThickness: 0.2,
    slabThickness: 0.1,
    finish: STEEL,
    levels: ["ground", "upper"].map((id) => ({
      id,
      height: 2.8,
      rooms: [
        {
          id: "well",
          outline: { type: "rectangle" as const, x: 0, z: 0, width: 4, depth: 3 },
        },
        {
          id: "hall",
          outline: { type: "rectangle" as const, x: 0, z: 3, width: 4, depth: 3 },
        },
      ],
      openings: [
        {
          id: "hoist",
          kind: "passage",
          wall: { from: "well", to: "hall" },
          fill: { type: "void" as const, width: 1.1, height: 2.05 },
        },
      ],
    })),
  },
};

/** The same model whose left leaf stops in the clear width. */
function slow(
  source: IAutoMovieEnvironmentModelSource,
): IAutoMovieEnvironmentModelSource {
  assert.ok(source.type === "compiled");
  return {
    type: "compiled",
    model: {
      ...source.model,
      affordances: source.model.affordances!.map((affordance) =>
        affordance.id === "leftDoor"
          ? { ...affordance, travel: 0.47 }
          : affordance,
      ),
    },
  };
}

function lift(
  rest: Partial<IAutoMovieEnvironmentLift>,
): IAutoMovieEnvironmentLift {
  return {
    type: "lift",
    car: CAR,
    doors: DOORS,
    wall: 0.2,
    gap: 0.05,
    shaft: SHAFT,
    landing: LANDING,
    call: CALL,
    stops: [
      { id: "lobby", at: { type: "local", height: 0 } },
      { id: "roof", at: { type: "local", height: 7 } },
      { id: "deck", at: { type: "local", height: 3.5 } },
    ],
    rest: { stop: "roof", doors: "open" },
    ...rest,
  };
}

function same(actual: number, expected: number): void {
  assert.ok(nclose(actual, expected), `${actual} is not ${expected}`);
}

function near(
  place: IAutoMovieCompiledEnvironment,
  anchor: string,
  expected: IAutoMovieVector3,
): void {
  const found = place.anchors[anchor]?.translation;
  assert.ok(
    found !== undefined && vclose(found, expected),
    `${anchor} ${JSON.stringify(found)} is not ${JSON.stringify(expected)}`,
  );
}

function stands(
  place: IAutoMovieCompiledEnvironment,
  element: string,
): IAutoMovieVector3 {
  return place.stage.set.find(({ node }) => node === `yard/lift/${element}`)!
    .position;
}

/** The extent of an element in its own frame. */
function extent(place: IAutoMovieCompiledEnvironment, element: string) {
  const { model } = place.stage.set.find(
    ({ node }) => node === `yard/lift/${element}`,
  )!;
  return modelRestExtent(place.runtime.models.find(({ id }) => id === model)!)!;
}

function compile(
  entries: IAutoMovieEnvironmentEntry[],
): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries,
  });
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function refuse(
  entries: IAutoMovieEnvironmentEntry[],
): readonly IAutoMovieError[] {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries,
  });
  assert.ok(!result.success);
  return result.errors;
}
