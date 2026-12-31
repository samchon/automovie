import { AutoMovieCompiler } from "@automovie/compiler";
import { vclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieHumanInput, IAutoMovieModelProducts, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { humanFinding } from "./humanFinding";
import { prepareHumanSites } from "./prepareHumanSites";

const sole = { x: 0, y: -1, z: 0 };
const ahead = { x: 0, y: 0, z: 1 };

/** Two sites under one foot and one under the other, metres from the bones that carry them. */
const sites = {
  ballLeft: { bone: "leftFoot", point: { x: 0, y: -0.1, z: 0.2 }, normal: sole, forward: ahead },
  heelLeft: { bone: "leftFoot", point: { x: 0, y: -0.1, z: -0.05 }, normal: sole, forward: ahead },
  soleRight: { bone: "rightFoot", point: { x: 0, y: -0.08, z: 0.06 }, normal: sole, forward: ahead },
} as const satisfies Record<string, IAutoMovieModelProducts.ISite>;
type Name = keyof typeof sites;

const turned = (turn: number, position: IAutoMovieVector3): IAutoMovieRigidTransform => ({
  position, rotation: { x: 0, y: AutoMovieGeometryMath.sin(turn / 2), z: 0, w: AutoMovieGeometryMath.cos(turn / 2) },
});

test("sites are measured once and then follow the links that carry them", (): void => {
  const measured: string[] = [];
  const names: readonly Name[] = ["ballLeft", "heelLeft", "soleRight"];
  const prepared = prepareHumanSites(names, (name) => {
    measured.push(name);
    return { success: true, value: sites[name as Name] };
  });
  assert.ok(prepared.success);
  for (const [turn, x] of [[Math.PI / 2, 2], [0, 0], [-0.7, 3], [Math.PI / 2, 2]] as const) {
    const links = {
      leftFoot: turned(turn, { x, y: 1, z: 0 }), rightFoot: turned(-turn, { x: -x, y: 2, z: 1 }),
    };
    const sample = prepared.value.read((link) => links[link as keyof typeof links]);
    assert.ok(sample.success);
    assert.equal(sample.value.length, names.length);
    for (const [index, name] of names.entries()) {
      const { bone, point } = sites[name];
      const { position } = links[bone];
      const angle: number = bone === "leftFoot" ? turn : -turn;
      const frame = sample.value[index]!;
      // A turn about +Y takes what lies ahead of the bone towards +X.
      const forward = { x: AutoMovieGeometryMath.sin(angle), y: 0, z: AutoMovieGeometryMath.cos(angle) };
      assert.ok(vclose(frame.point, {
        x: position.x + point.z * forward.x,
        y: position.y + point.y,
        z: position.z + point.z * forward.z,
      }, 1e-9));
      assert.ok(vclose(frame.normal, sole, 1e-9));
      assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(frame.rotation, ahead), forward, 1e-9));
    }
  }
  assert.deepEqual(measured, names);
});

test("measuring a second site keeps earlier notices even on failure", () => {
  for (const fail of [true, false]) {
    const heard: string[] = [];
    const result = prepareHumanSites(["ballLeft", "heelLeft"], (site) => {
      heard.push(site);
      const finding = humanFinding("human.site", "range", [site], "a site", site);
      const warnings = [{ ...finding, severity: "warning" as const }];
      if (fail && site === "heelLeft") return { success: false, value: null, errors: [finding], warnings };
      return { success: true, value: sites[site as Name], warnings };
    });
    assert.equal(result.success, !fail);
    assert.deepEqual(result.warnings?.map(({ reason }) => reason), ["ballLeft", "heelLeft"]);
    assert.deepEqual(heard, ["ballLeft", "heelLeft"]);
    if (!result.success) assert.deepEqual(result.errors.map(({ reason }) => reason), ["heelLeft"]);
  }
});

test("a missing measurement keeps the original request indices and usable results beside their notices", () => {
  const missing = humanFinding("human.site", "reference", ["soleRight"], "a measured foot", "no right foot");
  const partial = humanFinding("human.site", "range", ["heelLeft"], "a heel", "nearest heel");
  const warning = { ...partial, severity: "warning" as const, reason: "short heel" };
  const result = prepareHumanSites(["ballLeft", "soleRight", "heelLeft"], (name) => {
    if (name === "soleRight") return { success: false, value: null, errors: [missing] };
    if (name === "heelLeft") return { success: false, value: sites.heelLeft, errors: [partial], warnings: [warning] };
    return { success: true, value: sites.ballLeft };
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors, [missing, partial]);
  assert.deepEqual(result.warnings, [warning]);
  assert.ok(result.value);
  assert.deepEqual(result.value.sites.map(({ index }) => index), [0, 2]);
  const left = turned(0, { x: 2, y: 1, z: 0 });
  for (let i = 0; i < 2; ++i) {
    const placed: ReturnType<AutoMovieHumanModel.ISites["read"]> =
      result.value.read((bone) => bone === "leftFoot" ? left : undefined);
    assert.ok(!placed.success);
    assert.deepEqual(placed.errors, [missing, partial]);
    assert.deepEqual(placed.warnings, [warning]);
    assert.deepEqual(placed.value?.map(({ index, point }) => [index, point]), [
      [0, { x: 2, y: 0.9, z: 0.2 }], [2, { x: 2, y: 0.9, z: -0.05 }],
    ]);
  }
  const none = prepareHumanSites(["soleRight"], () => ({ success: false, value: null, errors: [missing] }));
  assert.ok(!none.success && none.value === null);
  assert.deepEqual(none.errors, [missing]);
});

test("each link that is absent is told", (): void => {
  const prepared = prepareHumanSites(["ballLeft", "soleRight"], (name) => ({ success: true, value: sites[name as Name] }));
  assert.ok(prepared.success);
  const none = prepared.value.read(() => undefined);
  assert.ok(!none.success);
  assert.deepEqual(none.errors.map(({ value }) => value), ["leftFoot", "rightFoot"]);
  assert.equal(none.value, null);
  const left = prepared.value.read((bone) => bone === "leftFoot" ? turned(0, { x: 0, y: 1, z: 0 }) : undefined);
  assert.ok(!left.success);
  assert.deepEqual(left.errors, [none.errors[1]]);
  assert.deepEqual(left.value?.map(({ index, point }) => [index, point]), [[0, { x: 0, y: 0.9, z: 0.2 }]]);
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
    const mixed = AutoMovieHumanModel.prepareSites(compiler.model, subject, ["ballLeft", "soleRight"]);
    assert.ok(!mixed.success && mixed.value);
    compiler.close();
    executed = 0;
    const partial = mixed.value.read((link) => link === "leftFoot" ? turned(0, { x: 0, y: 1, z: 0 }) : undefined);
    assert.ok(!partial.success && partial.value);
    assert.deepEqual(partial.errors, mixed.errors);
    assert.deepEqual(partial.value.map(({ index }) => index), [0]);
    assert.ok(vclose(partial.value[0]!.point, { x: 0, y: 0.9, z: 0.2 }, 1e-9));
    for (const x of [2, 0, 2]) {
      const sample = prepared.value.read((link) => link === "leftFoot" ? turned(Math.PI / 2, { x, y: 1, z: 0 }) : undefined);
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      for (const [index, z] of [0.2, -0.05].entries()) {
        const { point, normal, rotation } = sample.value[index]!;
        assert.ok(vclose(point, { x: x + z, y: 0.9, z: 0 }, 1e-9));
        assert.ok(vclose(normal, sole, 1e-9));
        assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(rotation, ahead), { x: 1, y: 0, z: 0 }, 1e-9));
      }
    }
    assert.equal(executed, 0);
  } finally {
    compiler.close();
  }
});
