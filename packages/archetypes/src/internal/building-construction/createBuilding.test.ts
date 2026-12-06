import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieEnvironmentModule, IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
  return AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.create(...axis))(degrees);
}

test("admits an upright yawed unit-scale placement", (): void => {
  const contribution = createBuilding(FACADE)(context(buildingFrame({ x: 1, y: 0, z: 2 }, about([0, 1, 0], 135))));
  assert.equal(contribution.builtEnvironments?.[0]?.id, "house");
});

test("refuses a tilted or scaled placement", (): void => {
  const module = createBuilding(FACADE);
  assert.throws(
    () => module(context(buildingFrame({ x: 0, y: 0, z: 0 }, about([1, 0, 0], 5)))),
    /^Error: building "house" requires an upright unit-scale placement$/,
  );
  assert.throws(
    () => module(context({ ...buildingFrame({ x: 0, y: 0, z: 0 }), scale: { x: 1, y: 2, z: 1 } })),
    /requires an upright unit-scale placement/,
  );
});

test("refuses an invalid plan when the module is created, before placement", (): void => {
  assert.throws(() => createBuilding({ type: "levels", levels: [] }), /^Error: building\.levels is empty$/);
});

test("plans once and places the same plan at each placement", (): void => {
  const module = createBuilding(FACADE);
  const here = module(context(buildingFrame({ x: 0, y: 0, z: 0 })));
  const there = module(context(buildingFrame({ x: 5, y: 0, z: 0 })));
  assert.deepEqual(here.models, there.models);
});
