import { qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCameraClearanceEnvelope,
  IAutoMovieLight,
  IAutoMovieLightShadow,
  IAutoMovieStageLight,
  IAutoMovieStageLightLegacyDirectional,
} from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../../index";
import { AutoMovieCoreStaging } from "./AutoMovieCoreStaging";

test("light placement chooses a world transform", (): void => {
  /**
   * The shortest quarter turn uses one trigonometric pair and unit-scale
   * products.
   */
  const AIM_ROUNDING: number = 16 * Number.EPSILON;

  const spot: IAutoMovieStageLight = {
    node: "spot",
    type: "spot",
    position: { x: 1, y: 2, z: 3 },
    direction: { x: 1, y: 0, z: 0 },
    intensity: 1,
    castShadow: true,
    shadow: { mapSize: 256, bias: 0, normalBias: 0, near: 0.25, far: 8 },
  };
  const lowered: IAutoMovieLight = AutoMovieCoreStaging.lowerLightPlacement(
    spot,
  );
  assert.equal(
    lowered.type === "spot" &&
      lowered.range === 0 &&
      lowered.coneAngle === 45 &&
      lowered.castShadow === true &&
      lowered.shadow === spot.shadow &&
      qclose(
        lowered.transform.rotation,
        { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        AIM_ROUNDING,
      ),
    true,
    "the spot aims −Z at +X and takes the default optical bounds",
  );
  const point: IAutoMovieLight = AutoMovieCoreStaging.lowerLightPlacement({
    node: "point",
    type: "point",
    position: { x: 0, y: 1, z: 2 },
    range: 4,
    intensity: 1,
  });
  const legacy: IAutoMovieStageLightLegacyDirectional = {
    node: "sun",
    intensity: 100,
    direction: { x: 0, y: 0, z: -1 },
  };
  assert.deepEqual(
    AutoMovieCoreStaging.lowerLightPlacement(legacy),
    AutoMovieCoreStaging.lowerLightPlacement({
      ...legacy,
      type: "directional",
    }),
    "legacy and tagged directional placements lower identically",
  );
  assert.equal(
    point.type === "point" && point.range === 4,
    true,
    "the point has no aim and keeps its range",
  );
  assert.deepEqual(
    [point.transform, point.color],
    [
      {
        translation: { x: 0, y: 1, z: 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      { r: 1, g: 1, b: 1, a: null, hex: null },
    ],
    "the point's world frame and neutral color",
  );
});

describe("AutoMovieCoreStaging.validateCameraClearanceEnvelope", (): void => {
  /**
   * Camera clearance lowers owned sphere copies and rejects nonpositive radii at
   * the body or parent-rig field that introduced them.
   *
   * Scenarios:
   *
   * 1. An accepted envelope retains the authored body and parent coordinates and
   *    radii even after the authored envelope is mutated.
   * 2. A zero body size and negative parent-rig size report together. An absent
   *    parent stays absent and the same valid body still lowers.
   */
  test("camera clearance lowers owned sphere copies and rejects nonpositive radii at the body or parent-rig field that introduced them", (): void => {
    const out: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
    const authored: IAutoMovieCameraClearanceEnvelope = {
      body: { center: { x: 0, y: 1, z: 0 }, radius: 0.5 },
      parentRig: { center: { x: 0, y: 0, z: 1 }, radius: 0.25 },
    };
    AutoMovieCoreStaging.validateCameraClearanceEnvelope(
      authored,
      "$input.clearance",
      out,
    );
    const lowered: IAutoMovieCameraClearanceEnvelope =
      AutoMovieCoreStaging.lowerCameraClearanceEnvelope(authored);
    authored.body.center.y = 7;
    authored.parentRig!.center.z = 8;
    assert.deepEqual([lowered, out.items], [
        {
          body: { center: { x: 0, y: 1, z: 0 }, radius: 0.5 },
          parentRig: { center: { x: 0, y: 0, z: 1 }, radius: 0.25 },
        },
        [],
      ], "the accepted placement holds both independently authored spheres");
    AutoMovieCoreStaging.validateCameraClearanceEnvelope(
      {
        body: { ...authored.body, radius: 0 },
        parentRig: { ...authored.parentRig!, radius: -1 },
      },
      "$input.clearance",
      out,
    );
    assert.deepEqual(out.items.map(({ kind, path }) => [kind, path]), [
        ["range", "$input.clearance.body.radius"],
        ["range", "$input.clearance.parentRig.radius"],
      ], "both radii must be greater than zero");
    assert.equal(AutoMovieCoreStaging.lowerCameraClearanceEnvelope({ ...authored, parentRig: null }).parentRig, null, "no parent rig stays absent");
  });
});

describe("AutoMovieCoreStaging.validateLightPlacementShape", (): void => {
  test("admits ordered orthographic bounds only for casting directional lights", (): void => {
    const directional: IAutoMovieLightShadow.IDirectional = {
      anchor: { x: 8, y: 0, z: 0 }, left: -2, right: 2, bottom: -1, top: 3,
    };
    const shadow: IAutoMovieLightShadow = {
      mapSize: 512, near: 0.1, far: 12, bias: 0, normalBias: 0, directional,
    };
    const lamp: IAutoMovieStageLightLegacyDirectional = {
      node: "sun", direction: { x: 0, y: 0, z: -1 }, intensity: 1,
      castShadow: true, shadow,
    };
    function paths(input: IAutoMovieStageLight.IInput): string[] {
      const out: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
      AutoMovieCoreStaging.validateLightPlacementShape(input, "$light", out);
      return out.items.map(({ path }) => path);
    }
    assert.deepEqual(paths(lamp), []);
    assert.deepEqual(paths({ ...lamp, type: "directional" }), []);
    assert.ok(paths({ ...lamp, castShadow: false }).includes("$light.shadow.directional"));
    assert.ok(paths({ ...lamp, type: "spot", position: directional.anchor }).includes("$light.shadow.directional"));
    assert.ok(paths({ node: "bulb", type: "point", position: directional.anchor,
      intensity: 1, castShadow: true, shadow }).includes("$light.shadow.directional"));
    for (const [patch, field] of [
      [{ left: 2 }, "right"],
      [{ right: -3 }, "right"],
      [{ top: -1 }, "top"],
      [{ bottom: 4 }, "top"],
    ] as const)
      assert.deepEqual(
        paths({ ...lamp, shadow: { ...shadow, directional: { ...directional, ...patch } } }),
        [`$light.shadow.directional.${field}`],
      );
    for (const [patch, field] of [
      [{ near: 0 }, "near"],
      [{ near: -1 }, "near"],
      [{ far: shadow.near }, "far"],
      [{ far: 0 }, "far"],
    ] as const)
      assert.deepEqual(paths({ ...lamp, shadow: { ...shadow, ...patch } }), [`$light.shadow.${field}`]);
  });

  /**
   * A staged light accepts geometry only for fields its kind can act on.
   *
   * Scenarios:
   *
   * 1. A directional light of intensity zero with a unit direction is valid.
   * 2. Negative intensity and a zero direction report at their source fields.
   * 3. A placed spot refuses a negative range and a zero cone angle.
   * 4. A shadow map belongs only to an active casting light and requires positive
   *    size and a strictly ordered clip interval.
   */
  test("a staged light accepts geometry only for fields its kind can act on", (): void => {
    const out: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
    const key: IAutoMovieStageLight = {
      node: "fill",
      role: "fill",
      type: "directional",
      intensity: 0,
      direction: { x: 0, y: -1, z: 0 },
    };
    AutoMovieCoreStaging.validateLightPlacementShape(
      key,
      "$input.lights[0]",
      out,
    );
    AutoMovieCoreStaging.validateLightPlacementShape(
      { ...key, intensity: -1, direction: { x: 0, y: 0, z: 0 } },
      "$input.lights[1]",
      out,
    );
    AutoMovieCoreStaging.validateLightPlacementShape(
      {
        ...key,
        type: "spot",
        position: { x: 0, y: 3, z: 0 },
        range: -1,
        coneAngle: 0,
      },
      "$input.lights[2]",
      out,
    );
    AutoMovieCoreStaging.validateLightPlacementShape(
      { ...key, castShadow: true },
      "$input.lights[3]",
      out,
    );
    AutoMovieCoreStaging.validateLightPlacementShape(
      {
        ...key,
        castShadow: false,
        shadow: { mapSize: 0, bias: 0, normalBias: 0, near: 0, far: 0 },
      },
      "$input.lights[4]",
      out,
    );
    assert.deepEqual(out.items.map(({ kind, path }) => [kind, path]), [
        ["range", "$input.lights[1].intensity"],
        ["range", "$input.lights[1].direction"],
        ["range", "$input.lights[2].range"],
        ["range", "$input.lights[2].coneAngle"],
        ["type", "$input.lights[3].shadow"],
        ["type", "$input.lights[4].shadow"],
        ["range", "$input.lights[4].shadow.mapSize"],
        ["range", "$input.lights[4].shadow.near"],
        ["range", "$input.lights[4].shadow.far"],
      ], "source fields identify invalid intensity, geometry and shadow settings");
  });
});
