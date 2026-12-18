import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentMass,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { declareEnvironmentBuilding } from "./declareEnvironmentBuilding";

/** A hall, an office behind a door, and a flight to an upper hall. */
function house(
  door: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening> = {},
): AutoMovieArchetypeEnvironment.IBuildingProps {
  const hall = { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } } as const;
  return {
    type: "levels",
    levels: [
      {
        id: "ground",
        rooms: {
          hall,
          office: { type: "rectangle", value: { x: 6, z: 1, width: 3, depth: 2 } },
        },
        openings: [
          { id: "door", kind: "door", between: { from: "hall", to: "office" }, ...door },
          {
            id: "view",
            kind: "window",
            between: { from: "office", to: null },
            edge: { from: { x: 9, z: 1 }, to: { x: 9, z: 3 } },
            offset: 0.25,
            width: 1,
            height: 1.2,
            sill: 0.9,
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
  };
}

function compile(
  content: IAutoMovieEnvironmentBuilding | IAutoMovieEnvironmentMass,
): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "town",
    entries: [{ id: "house", content }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

describe("declareEnvironmentBuilding", (): void => {
  test("stands a building whose open door joins two rooms and whose flight joins two floors", (): void => {
    const built = (
      door?: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening>,
    ): IAutoMovieBuiltEnvironment =>
      compile(requireArchetypeFixture(declareEnvironmentBuilding(house(door), 5)))
        .builtEnvironments[0]!;
    const open: IAutoMovieBuiltEnvironment = built({ open: 90 });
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
    const { operation } = open.openings.find(({ id }) => id === "ground/door")!;
    assert.equal(operation!.panels[0]!.id, "leaf");
    assert.equal(operation!.state, "open");
    const { value } = operation!.states.find(({ id }) => id === "open")!.panels[0]!;
    assert.ok(nclose(value, Math.PI / 2, 1e-9), `${value}`);
  });

  test("draws each door from its own name, and stands the window where it is stated", (): void => {
    const draw = (door?: Partial<AutoMovieArchetypeEnvironment.IBuildingDoorOpening>) =>
      requireArchetypeFixture(declareEnvironmentBuilding(house(door), 5));
    assert.deepEqual(draw(), draw());
    assert.notDeepEqual(draw({ id: "other" }), draw());
    const { anchors } = compile(draw());
    const view = anchors["house/ground/view"]!.translation;
    // The wall faces +X, so its own +X, which the offset follows, points along -Z.
    assert.ok(
      nclose(view.x, 9, 1e-9) && nclose(view.y, 0.9, 1e-9) && nclose(view.z, 1.75, 1e-9),
      JSON.stringify(view),
    );
  });

  test("keeps the holes of a polygon and stands an exterior as one closed mass", (): void => {
    const ring = (low: number, high: number) => [
      { x: low, z: low },
      { x: high, z: low },
      { x: high, z: high },
      { x: low, z: high },
    ];
    const mass = requireArchetypeFixture(
      declareEnvironmentBuilding({
        type: "exterior",
        footprint: { type: "polygon", value: { vertices: ring(0, 9), holes: [ring(3, 6)] } },
        height: 7,
      }),
    );
    assert.deepEqual(mass.type === "mass" && mass.outline, {
      type: "polygon",
      vertices: ring(0, 9),
      holes: [ring(3, 6)],
    });
    assert.deepEqual(
      compile(mass).stage.set.map(({ node }) => node),
      ["town/house/facade"],
    );
  });

  test("reports what the door's family refuses, and a turn past the hinge", (): void => {
    const refused = declareEnvironmentBuilding(
      house({ door: { hardware: "lever", latchTurn: -1 } }),
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors.length, 1);
    assert.equal(refused.errors[0]!.archetype, "door");

    const far = AutoMovieCoreEnvironmentCompiler.compile({
      id: "town",
      entries: [
        {
          id: "house",
          content: requireArchetypeFixture(declareEnvironmentBuilding(house({ open: 179 }))),
        },
      ],
    });
    assert.ok(!far.success);
    assert.match(far.errors[0]!.path, /^entries\.house\.content\.levels\.ground\.openings\.door\./);
  });
});
