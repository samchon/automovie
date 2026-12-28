import type {
  AutoMovieChannelValueType,
  AutoMovieInterpolation,
  IAutoMovieAreaLight,
  IAutoMovieDirectionalLight,
  IAutoMovieSpotLight,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSampleClip } from "../keyframes/clip-playback/prepareSampleClip";
import type { IChannelFault } from "./IChannelFault";
import type { IChannelField } from "./IChannelField";
import type { IChannelTarget } from "./IChannelTarget";
import { SCENE_CHANNELS } from "./SCENE_CHANNELS";
import { SHOT_CHANNELS } from "./SHOT_CHANNELS";
import { formatPointer } from "./formatPointer";
import { resolveChannel } from "./resolveChannel";
import { splitPointer } from "./splitPointer";
import { writeChannel } from "./writeChannel";

const base = {
  transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  color: { r: 1, g: 1, b: 1, a: null, hex: "#ffffff" },
  intensity: 5,
};
const lamp: IAutoMovieSpotLight = { ...base, id: "a/b~c", type: "spot", range: 4, coneAngle: 30 };
const sun: IAutoMovieDirectionalLight = { ...base, id: "sun", type: "directional" };
const panel: IAutoMovieAreaLight = { ...base, id: "panel", type: "area", width: 2, height: 1 };
const scene = {
  lights: [lamp, sun, panel],
  materials: [{
    id: "glass",
    name: "Glass",
    roughness: 0.2,
    sheen: { color: base.color, roughness: 0.5 },
    reflection: { reflectance: 0.8, maxRoughness: 0.15, fresnel: true },
  }],
};

function find(
  pointer: string, valueType: AutoMovieChannelValueType = "scalar", interpolation: AutoMovieInterpolation = "linear",
  record: object = scene, field: IChannelField = SCENE_CHANNELS,
): IChannelTarget | IChannelFault {
  return resolveChannel(record, field, { channel: { kind: "pointer", pointer, valueType }, interpolation });
}

function move<Value extends object>(
  record: Value, pointer: string, sample: readonly number[], valueType?: AutoMovieChannelValueType,
  interpolation?: AutoMovieInterpolation,
): Value {
  const target = find(pointer, valueType, interpolation, record);
  assert.ok(target.type === "target", JSON.stringify(target));
  return writeChannel(record, target, sample);
}

describe("the address of a value", (): void => {
  test("a lens that zooms from 35 to 85 mm in two seconds is at 60 mm after one", (): void => {
    const shot = { lens: { focalLength: 50, sensorWidth: 36 }, exposure: { iso: 100 } };
    const channel = { kind: "pointer", pointer: "/lens/focalLength", valueType: "scalar" } as const;
    const target = resolveChannel(shot, SHOT_CHANNELS, { channel, interpolation: "linear" });
    assert.ok(target.type === "target");
    const [sample] = prepareSampleClip({
      id: "zoom", name: null, duration: 2, loop: "none",
      tracks: [{ channel, times: [0, 2], values: [35, 85], interpolation: "linear" }],
    }).sample(1);
    const zoomed = writeChannel(shot, target, sample!.value);
    assert.equal(zoomed.lens.focalLength, 60);
    assert.equal(zoomed.lens.sensorWidth, 36);
    assert.equal(zoomed.exposure, shot.exposure);
    assert.equal(shot.lens.focalLength, 50);
  });

  test("writes a number, a flag, a vector, a color and a rotation, and leaves the rest as it is", (): void => {
    assert.equal(move(scene, "/lights/a~1b~0c/intensity", [7]).lights[0]!.intensity, 7);
    assert.equal(move(scene, "/lights/panel/width", [0.4]).lights[1], sun);
    assert.deepEqual(move(scene, "/lights/panel/position", [1, 2, 3], "vec3").lights[2]!.transform,
      { ...base.transform, translation: { x: 1, y: 2, z: 3 } });
    assert.deepEqual(move(scene, "/lights/sun/rotation", [0, 1, 0, 0], "quaternion").lights[1]!.transform.rotation,
      { x: 0, y: 1, z: 0, w: 0 });
    assert.deepEqual(move(scene, "/lights/sun/color", [0.1, 0.2, 0.3], "vec3").lights[1]!.color,
      { r: 0.1, g: 0.2, b: 0.3, a: null, hex: null });
    assert.deepEqual(move(scene, "/materials/glass/sheen/roughness", [0.9]).materials[0]!.sheen, { color: base.color, roughness: 0.9 });
    assert.deepEqual(move(scene, "/materials/glass/reflection/reflectance", [0.4]).materials[0]!.reflection, { reflectance: 0.4, maxRoughness: 0.15, fresnel: true });
    assert.deepEqual(move(scene, "/materials/glass/reflection/maxRoughness", [0.25]).materials[0]!.reflection, { reflectance: 0.8, maxRoughness: 0.25, fresnel: true });
    assert.deepEqual(move(scene, "/materials/glass/reflection/fresnel", [0], "scalar", "step").materials[0]!.reflection, { reflectance: 0.8, maxRoughness: 0.15, fresnel: false });
    assert.deepEqual(move(scene, "/materials/glass/doubleSided", [1], "scalar", "step").materials[0],
      { ...scene.materials[0], doubleSided: true });
  });

  test("refuses a name, a kind and a picture with what they are", (): void => {
    for (const [pointer, kind] of [
      ["/lights/sun/id", /a name/], ["/materials/glass/name", /a name/], ["/lights/sun/type", /a kind/],
      ["/materials/glass/normalTexture", /a picture/],
    ] as const) {
      const fault = find(pointer);
      assert.ok(fault.type === "held", pointer);
      assert.match(fault.reason, kind);
    }
  });

  test("tells a missing member, a field of another kind, an unstated record and samples of another shape", (): void => {
    const fault = (...given: Parameters<typeof find>): string => find(...given).type;
    assert.equal(fault("/lights/moon/intensity"), "missing");
    for (const pointer of ["/lights/sun/range", "/lights/panel/coneAngle", "/lights/a~1b~0c/width", "/lights/sun/position"])
      assert.equal(fault(pointer), "other", pointer);
    assert.equal(fault("/materials/glass/fibre/tiltDeg"), "absent");
    assert.equal(fault("/lights/sun/color"), "shape");
    assert.equal(fault("/materials/glass/doubleSided"), "shape");
  });

  test("takes only canonical pointers to a value", (): void => {
    for (const pointer of [
      "", "/", "/lights", "/lights/sun", "/lights/sun/intensity/x", "lights/sun/intensity", "x/lights/sun/intensity",
      "/lights//intensity", "/lights/sun~2/intensity", "/lights/sun/temperature", "/lights/sun/constructor",
      "/constructor/sun/intensity", "/materials/glass/sheen",
    ])
      assert.equal(find(pointer).type, "address", pointer);
    assert.equal(resolveChannel(scene, SCENE_CHANNELS, {
      channel: { kind: "node", node: "sun", path: "translation" }, interpolation: "linear",
    }).type, "address");
  });

  test("escapes the keys of a pointer and reads them back", (): void => {
    const keys = ["lights", "a/b~c~1", "intensity"];
    assert.equal(formatPointer(keys), "/lights/a~1b~0c~01/intensity");
    assert.deepEqual(splitPointer(formatPointer(keys)), keys);
    assert.equal(splitPointer("/lights/a~/intensity"), null);
  });
});
