import assert from "node:assert/strict";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { describe, test } from "vitest";
import { qclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreArchitecture,
  AutoMovieCoreBuiltEnvironment,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentModule,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningPanelPlacement,
  IAutoMovieStageSetPiece,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createEnvironment } from "../environment-assembly/createEnvironment";
import { buildingFrame } from "./buildingFrame";
import { createBuilding } from "./createBuilding";

const FACADE: AutoMovieArchetypeEnvironment.IBuildingProps = {
  type: "exterior",
  footprint: { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } },
  height: 7,
};

function context(frame: IAutoMovieTransform): IAutoMovieEnvironmentModule.IContext {
  return {
    id: "house",
    seed: undefined,
    frame,
    anchor: (name: string) => {
      throw new Error(`no anchor ${name}`);
    },
  };
}

function about(axis: [number, number, number], degrees: number): IAutoMovieTransform["rotation"] {
  return AutoMovieCoreQuaternion.prepareAxisAngle(AutoMovieCoreVector3.create(...axis))(degrees);
}

test("admits an upright yawed unit-scale placement", (): void => {
  const contribution = requireArchetypeFixture(createBuilding(FACADE)(context(buildingFrame({ x: 1, y: 0, z: 2 }, about([0, 1, 0], 135)))));
  assert.equal(contribution.builtEnvironments?.[0]?.id, "house");
});

test("refuses a tilted or scaled placement", (): void => {
  const module = createBuilding(FACADE);
  const tilted = module(context(buildingFrame({ x: 0, y: 0, z: 0 }, about([1, 0, 0], 5))));
  assert.ok(!tilted.success && tilted.value === null);
  assert.match(tilted.errors[0]!.reason, /^building "house" requires an upright unit-scale placement$/);
  const scaled = module(context({ ...buildingFrame({ x: 0, y: 0, z: 0 }), scale: { x: 1, y: 2, z: 1 } }));
  assert.ok(!scaled.success && scaled.value === null);
  assert.match(scaled.errors[0]!.reason, /requires an upright unit-scale placement/);
});

test("refuses an invalid plan when the module is created, before placement", (): void => {
  const result = createBuilding({ type: "levels", levels: [] })(context(buildingFrame({ x: 0, y: 0, z: 0 })));
  assert.ok(!result.success && result.value === null);
  assert.match(result.errors[0]!.reason, /^building\.levels is empty$/);
});

test("plans once and places the same plan at each placement", (): void => {
  const module = createBuilding(FACADE);
  const here = requireArchetypeFixture(module(context(buildingFrame({ x: 0, y: 0, z: 0 }))));
  const there = requireArchetypeFixture(module(context(buildingFrame({ x: 5, y: 0, z: 0 }))));
  assert.deepEqual(here.models, there.models);
});

describe("createBuilding door operations", (): void => {
  // Both hinge sides through one partition and both out to the yard, each standing at its own angle.
  const angles: Readonly<Record<string, number>> = { a: 90, b: 80, c: 60, d: 45 };
  const environment: IAutoMovieEnvironment = requireArchetypeFixture(createEnvironment({
    id: "doors",
    items: {
      house: {
        use: createBuilding({
          type: "levels",
          levels: [
            {
              id: "ground",
              rooms: {
                west: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 4 } },
                east: { type: "rectangle", value: { x: 4, z: 0, width: 4, depth: 4 } },
              },
              openings: [
                { id: "a", kind: "door", between: { from: "west", to: "east" }, offset: -1, door: { hinge: "right" }, open: angles.a! },
                { id: "b", kind: "door", between: { from: "east", to: "west" }, offset: -1, door: { hinge: "left" }, open: angles.b! },
                { id: "c", kind: "door", between: { from: "west", to: null }, edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } }, door: { hinge: "left" }, open: angles.c! },
                { id: "d", kind: "door", between: { from: "east", to: null }, edge: { from: { x: 4, z: 0 }, to: { x: 8, z: 0 } }, door: { hinge: "right" }, open: angles.d! },
              ],
            },
          ],
        }),
      },
    },
  }));
  const building: IAutoMovieBuiltEnvironment = environment.builtEnvironments[0]!;
  const doors: IAutoMovieBuiltOpening[] = building.openings.filter((opening) => opening.kind === "door");

  test("states each door's leaf as one revolute panel standing at its authored angle", (): void => {
    assert.ok(AutoMovieCoreArchitecture.validateBuiltEnvironment({ environment: building }).success);
    assert.equal(doors.length, 4);
    for (const opening of doors) {
      const operation = opening.operation;
      assert.ok(operation !== undefined && operation.panels.length === 1, opening.id);
      const panel: IAutoMovieMovablePanel = operation.panels[0]!;
      assert.equal(panel.id, "leaf");
      assert.equal(panel.element, opening.fill);
      assert.ok(panel.motion.kind === "revolute" && panel.motion.min === 0 && panel.motion.max > 0, opening.id);
      assert.equal(operation.state, "open");
      assert.deepEqual(operation.states.map(({ id }) => id), ["closed", "open"]);
      assert.equal(operation.states[0]!.panels[0]!.value, 0);
      assert.ok(Math.abs(operation.states[1]!.panels[0]!.value - (angles[opening.id.split("/")[1]!]! * Math.PI) / 180) <= 1e-12, opening.id);
    }
  });

  test("stages each leaf where its open panel stands", (): void => {
    for (const opening of doors) {
      const node: string = `${building.id}/${opening.fill!}`;
      const piece: IAutoMovieStageSetPiece = environment.stage.set.find((entry) => entry.node === node)!;
      const open: IAutoMovieOpeningPanelPlacement = AutoMovieCoreBuiltEnvironment.openingPanelPlacements(building, opening.id, "open")[0]!;
      assert.ok(qclose(open.rotation, piece.rotation!, 1e-9) && vclose(open.position, piece.position, 1e-9), opening.id);
    }
  });
});
