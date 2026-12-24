import { AutoMovieCompiler } from "@automovie/compiler";
import { vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieHumanInput, IAutoMovieModelProducts, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { prepareHumanSites } from "./prepareHumanSites";

const sole = { x: 0, y: -1, z: 0 };
const ahead = { x: 0, y: 0, z: 1 };

/** Two sites under one foot and one under the other, metres from the bones that carry them. */
const sites = {
  ballLeft: { bone: "leftFoot", point: { x: 0, y: -0.1, z: 0.2 }, normal: sole, forward: ahead },
  heelLeft: { bone: "leftFoot", point: { x: 0, y: -0.1, z: -0.05 }, normal: sole, forward: ahead },
  soleRight: { bone: "rightFoot", point: { x: 0, y: -0.08, z: 0.06 }, normal: sole, forward: ahead },
} as const satisfies Record<string, IAutoMovieModelProducts.IHumanoidSite>;
type Name = keyof typeof sites;

const turned = (turn: number, worldPosition: IAutoMovieVector3, bone: "leftFoot" | "rightFoot"): IAutoMovieResolvedBone => ({
  bone, worldPosition, localRotation: Q.identity(),
  worldRotation: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) },
});

test("sites are measured once and then follow the bones that carry them", (): void => {
  const measured: string[] = [];
  const names: readonly Name[] = ["ballLeft", "heelLeft", "soleRight"];
  const prepared = prepareHumanSites(names, (name) => {
    measured.push(name);
    return { success: true, value: sites[name as Name] };
  });
  assert.ok(prepared.success);
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [turn, x] of [[Math.PI / 2, 2], [0, 0], [-0.7, 3], [Math.PI / 2, 2]] as const) {
    bones[Index.leftFoot] = turned(turn, { x, y: 1, z: 0 }, "leftFoot");
    bones[Index.rightFoot] = turned(-turn, { x: -x, y: 2, z: 1 }, "rightFoot");
    const sample = prepared.value.read(bones);
    assert.ok(sample.success);
    assert.equal(sample.value.length, names.length);
    for (const [index, name] of names.entries()) {
      const { bone, point } = sites[name];
      const carrier = bones[Index[bone]]!;
      const angle: number = bone === "leftFoot" ? turn : -turn;
      const frame = sample.value[index]!;
      // A turn about +Y takes what lies ahead of the bone towards +X.
      const forward = { x: Math.sin(angle), y: 0, z: Math.cos(angle) };
      assert.ok(vclose(frame.point, {
        x: carrier.worldPosition.x + point.z * forward.x,
        y: carrier.worldPosition.y + point.y,
        z: carrier.worldPosition.z + point.z * forward.z,
      }, 1e-9));
      assert.ok(vclose(frame.normal, sole, 1e-9));
      assert.ok(vclose(Q.rotateVector(frame.rotation, ahead), forward, 1e-9));
    }
  }
  assert.deepEqual(measured, names);
});

test("each bone that is absent is told", (): void => {
  const prepared = prepareHumanSites(["ballLeft", "soleRight"], (name) => ({ success: true, value: sites[name as Name] }));
  assert.ok(prepared.success);
  const none = prepared.value.read([]);
  assert.ok(!none.success);
  assert.deepEqual(none.errors.map(({ value }) => value), ["leftFoot", "rightFoot"]);
});

test("the sites of a surveyed foot are read after its session is closed, and nothing is computed anew", (): void => {
  let executed: number = 0;
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") ++executed;
  } });
  const survey = { source: "foot-survey", posture: "T", frame: "left-up-forward-m" } as const;
  const subject: IAutoMovieHumanInput = {
    type: "human", id: "walker",
    parameters: { head: {}, body: { anatomy: {} } } as NonNullable<IAutoMovieHumanInput["parameters"]>,
    observations: [
      {
        ...survey, joint: "leftFoot", center: { x: 0, y: 0.1, z: 0 },
        foot: {
          heel: { x: 0, y: 0, z: -0.05 }, heelMiddle: { x: 0, y: 0, z: -0.05 }, heelBreadth: 0.06,
          ballMiddle: { x: 0, y: 0, z: 0.2 }, ballBreadth: 0.09,
        },
      },
      { ...survey, joint: "leftHalluxDistal", center: { x: 0, y: 0.02, z: 0.23 }, toward: { x: 0, y: 0, z: 0.25 } },
    ],
  };
  try {
    const prepared = AutoMovieHumanModel.prepareSites(compiler.model, subject, ["ballLeft", "heelLeft"]);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    compiler.close();
    executed = 0;
    const bones: IAutoMovieResolvedBone[] = [];
    for (const x of [2, 0, 2]) {
      bones[Index.leftFoot] = turned(Math.PI / 2, { x, y: 1, z: 0 }, "leftFoot");
      const sample = prepared.value.read(bones);
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      for (const [index, z] of [0.2, -0.05].entries()) {
        const { point, normal, rotation } = sample.value[index]!;
        assert.ok(vclose(point, { x: x + z, y: 0.9, z: 0 }, 1e-9));
        assert.ok(vclose(normal, sole, 1e-9));
        assert.ok(vclose(Q.rotateVector(rotation, ahead), { x: 1, y: 0, z: 0 }, 1e-9));
      }
    }
    assert.equal(executed, 0);
  } finally {
    compiler.close();
  }
});
