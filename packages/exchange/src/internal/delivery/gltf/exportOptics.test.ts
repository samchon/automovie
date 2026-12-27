import assert from "node:assert/strict";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportOutcome,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import { GLB_BUFFER, type GLTF, type JSONDocument, WebIO } from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";

const request: IAutoMovieExportScene = {
  type: "scene", scene: "studio", aspectRatio: 2, revision: "pin",
  evaluation: { type: "clips", clips: [{ id: "take", start: 0, end: 1 }] },
  target: { format: "gltf", recipient: "glTF Object Model",
    extensions: ["KHR_lights_punctual", "KHR_animation_pointer"], influences: 4, spotPenumbra: 0.25 },
  limits: { outputBytes: 16384, captureBytes: 4096, samples: 4 },
  required: ["camera", "light", "animation"],
  budgets: [
    { feature: "animation", metric: "angle-rad", maximum: 1e-7, coverage: "sampled" },
    { feature: "animation", metric: "intensity-cd", maximum: 0, coverage: "sampled" },
    { feature: "animation", metric: "illuminance-lux", maximum: 0, coverage: "sampled" },
    { feature: "animation", metric: "linear-rgb", maximum: 0, coverage: "sampled" },
  ],
  allow: [
    { source: null, feature: "light", loss: "approximated" },
    { source: null, feature: "animation", loss: "approximated" },
    { source: null, feature: "animation", loss: "baked" },
  ],
};

const camera: string[] = ["scene", "studio", "camera", "hero"];
const spot: string[] = ["scene", "studio", "light", "lamp"];
const sun: string[] = ["scene", "studio", "light", "sun"];
const bulb: string[] = ["scene", "studio", "light", "bulb"];
const channels: IAutoMovieExportSource.IChannel[] = [
  { source: camera, path: "yfov", interpolation: "LINEAR", times: [0, 1] },
  { source: spot, path: "intensity", interpolation: "LINEAR", times: [0, 1] },
  { source: spot, path: "color", interpolation: "LINEAR", times: [0, 1] },
  { source: spot, path: "coneAngle", interpolation: "LINEAR", times: [0, 1] },
  { source: spot, path: "range", interpolation: "LINEAR", times: [0, 1] },
  { source: sun, path: "intensity", interpolation: "LINEAR", times: [0, 1] },
  { source: bulb, path: "intensity", interpolation: "LINEAR", times: [0, 1] },
  { source: bulb, path: "range", interpolation: "LINEAR", times: [0, 1] },
];

function sample(t: number): number[][] {
  return [
    [(1 - t) * (Math.PI / 2) + t * (Math.PI / 3)], [4 + 4 * t], [1, t, 0.5], [0.4 + t * 0.4], [2 + 6 * t], [10 - 8 * t],
    [30 + 30 * t], [1 + 2 * t],
  ];
}

async function prepare(
  options: Partial<IAutoMovieExportScene>,
  read: NonNullable<IAutoMovieExportSource.IClip["sample"]>,
  tracks: readonly IAutoMovieExportSource.IChannel[] = channels,
  stage: (scene: IAutoMovieSceneDisplay) => IAutoMovieSceneDisplay = (scene) => scene,
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };
  const scene: IAutoMovieSceneDisplay = {
    id: "studio", name: null, nodes: [],
    cameras: [{ id: "hero", transform, fovY: 90, near: 1, far: 20,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.01 } }],
    lights: [
      { id: "sun", type: "directional", transform, intensity: 10, color: { r: 1, g: 1, b: 1, a: null, hex: null } },
      { id: "lamp", type: "spot", transform, intensity: 4, coneAngle: 30, range: 2,
        color: { r: 1, g: 0, b: 0.5, a: null, hex: null } },
      { id: "bulb", type: "point", transform, intensity: 30, range: 4, color: { r: 1, g: 1, b: 1, a: null, hex: null } },
    ],
  };
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: { ...request, ...options },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "pin", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [], scenes: [stage(scene)], resources: [], production: null, outcomes: [],
      clips: [{ id: "take", duration: 1, channels: tracks, sample: read }], release(): void {},
    }) },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  return admitted.value.prepare();
}

/** Follow an RFC 6901 pointer through own properties only. */
function resolvePointer(root: unknown, pointer: string): unknown {
  let value: unknown = root;
  for (const token of pointer.split("/").slice(1)) {
    const key: string = token.replaceAll("~1", "/").replaceAll("~0", "~");
    assert.ok(typeof value === "object" && value !== null && Object.hasOwn(value, key), pointer);
    value = Reflect.get(value, key);
  }
  return value;
}

interface IOpticsDocument {
  extensionsRequired?: string[];
  animations?: unknown[];
  cameras: { perspective: { yfov: number }; extras: { crop: unknown } }[];
  extensions: { KHR_lights_punctual: { lights: {
    type: string; intensity: number; range: number; color: number[];
    spot: { outerConeAngle: number; innerConeAngle: number };
  }[] } };
}

describe("glTF camera and photometric channels", (): void => {
  test.each(["gltf", "glb"] as const)("decodes paired cone streams and calibrated %s properties", async (format: "gltf" | "glb"): Promise<void> => {
    const calls: string[] = [];
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({ target: { ...request.target, format } },
      (t: number, side: string): number[][] => { calls.push(t + ":" + side); return sample(t); });
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(calls, ["0:at", "0:after", "1:at", "1:before"]);
    const result: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(result.success);
    const files: readonly IAutoMovieExportFile[] = result.value.files;
    await checkGltfFiles(files);
    // glTF Transform 4.5 refuses an unregistered required extension when it
    // builds a Document, so decode only the container and keep the raw JSON.
    const { json, resources }: JSONDocument = format === "glb"
      ? await new WebIO().binaryToJSON(files[0]!.bytes)
      : {
          json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
          resources: Object.fromEntries(files.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
            [file.name, file.bytes])),
        };
    assert.ok(json.extensionsRequired?.includes("KHR_animation_pointer"));
    assert.equal(json.animations?.length, 1);
    const animation: GLTF.IAnimation = json.animations![0]!;
    const prefix: string = "/extensions/KHR_lights_punctual/lights/";
    const expected: Map<string, number[]> = new Map([
      ["/cameras/0/perspective/yfov", [Math.PI / 2, Math.PI / 3]],
      [prefix + "1/intensity", [4, 8]], [prefix + "1/color", [1, 0, 0.5, 1, 1, 0.5]],
      [prefix + "1/spot/outerConeAngle", [0.4, 0.8]], [prefix + "1/spot/innerConeAngle", [0.3, 0.6]],
      [prefix + "1/range", [2, 8]], [prefix + "0/intensity", [10, 2]],
      [prefix + "2/intensity", [30, 60]], [prefix + "2/range", [1, 3]],
    ]);
    // The scene has one camera, one directional sun, one spot lamp and one
    // point bulb, so each type identifies the source object behind an address.
    const owners: Map<string, string> = new Map([
      ["/cameras/0", "perspective"], [prefix + "0", "directional"], [prefix + "1", "spot"], [prefix + "2", "point"],
    ]);
    const bound: Set<string> = new Set();
    for (const node of json.nodes ?? []) {
      if (node.camera !== undefined) bound.add("/cameras/" + node.camera);
      const light: unknown = node.extensions?.["KHR_lights_punctual"];
      if (typeof light === "object" && light !== null && "light" in light && typeof light.light === "number")
        bound.add(prefix + light.light);
    }
    assert.equal(animation.channels.length, expected.size);
    assert.equal(animation.samplers.length, expected.size);
    const inputs: Set<number> = new Set();
    const streams: Set<number> = new Set();
    for (const { sampler, target } of animation.channels) {
      assert.equal(target.path, "pointer");
      assert.ok(!("node" in target));
      const extension: unknown = target.extensions?.["KHR_animation_pointer"];
      assert.ok(typeof extension === "object" && extension !== null && "pointer" in extension
        && typeof extension.pointer === "string");
      const address: string = extension.pointer;
      const values: number[] | undefined = expected.get(address);
      assert.ok(values, address);
      expected.delete(address);
      // A recipient applies the stream to the addressed property of an
      // instantiated object, so both must exist with the stream's width.
      const owner: string | undefined = [...owners.keys()].find((key: string): boolean => address.startsWith(key + "/"));
      assert.ok(owner, address);
      assert.equal(resolvePointer(json, owner + "/type"), owners.get(owner));
      assert.ok(bound.has(owner), owner);
      const property: unknown = resolvePointer(json, address);
      const width: number = values.length / 2;
      assert.ok(width === 1 ? typeof property === "number"
        : Array.isArray(property) && property.length === width, address);
      assert.ok(!streams.has(sampler), address);
      streams.add(sampler);
      const stream: GLTF.IAnimationSampler = animation.samplers[sampler]!;
      inputs.add(stream.input);
      assert.equal(stream.interpolation, "LINEAR");
      read(stream.input, [0, 1]);
      read(stream.output, values);
    }
    assert.equal(inputs.size, 1);
    assert.equal(expected.size, 0);

    function read(index: number, values: number[]): void {
      const accessor: GLTF.IAccessor = json.accessors![index]!;
      assert.equal(accessor.count, 2);
      assert.equal(accessor.componentType, 5126);
      assert.equal(accessor.type, values.length === 2 ? "SCALAR" : "VEC3");
      const view: GLTF.IBufferView = json.bufferViews![accessor.bufferView!]!;
      assert.equal(view.byteLength, values.length * 4);
      assert.equal(view.byteStride, undefined);
      const uri: string | undefined = json.buffers![view.buffer]!.uri;
      assert.equal(uri === undefined, format === "glb");
      const body: Uint8Array | undefined = resources[uri ?? GLB_BUFFER];
      assert.ok(body, uri);
      const start: number = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
      assert.ok((accessor.byteOffset ?? 0) + values.length * 4 <= view.byteLength);
      assert.ok(start + values.length * 4 <= body.byteLength);
      const reader: DataView = new DataView(body.buffer, body.byteOffset, body.byteLength);
      for (const [i, value] of values.entries())
        assert.equal(reader.getFloat32(start + 4 * i, true), Math.fround(value));
    }
  });

  test.each(["gltf", "glb"] as const)("animates the panel of an area light, and tells the angle of a parallel camera in %s", async (format): Promise<void> => {
    const window: string[] = ["scene", "studio", "light", "window"];
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      target: { ...request.target, format, extensions: ["KHR_animation_pointer", "KHR_materials_emissive_strength"] },
      required: ["animation"],
    }, (t): number[][] => [[1, t, 0.5], [100 + 300 * t], [1]], [
      { source: window, path: "color", interpolation: "LINEAR", times: [0, 1] },
      { source: window, path: "intensity", interpolation: "LINEAR", times: [0, 1] },
      channels[0]!,
    ], (scene) => ({
      ...scene,
      cameras: scene.cameras.map((item) => ({ ...item, projection: { type: "orthographic", height: 4 } })),
      lights: [{ id: "window", type: "area", width: 2, height: 1, intensity: 100,
        color: { r: 1, g: 0, b: 0.5, a: null, hex: null }, transform: scene.cameras[0]!.transform }],
    }));
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(plan.warnings?.filter(({ kind }) => kind === "binding").map(({ value }) => value),
      [JSON.stringify(["take", ...camera, "yfov"])]);
    const written: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(written.success);
    await checkGltfFiles(written.value.files);
    const { json }: JSONDocument = format === "glb"
      ? await new WebIO().binaryToJSON(written.value.files[0]!.bytes)
      : { json: JSON.parse(new TextDecoder().decode(written.value.files[0]!.bytes)), resources: {} };
    const targets: unknown[] = (json.animations ?? []).flatMap((item: GLTF.IAnimation) =>
      item.channels.map(({ target }) => target.extensions?.["KHR_animation_pointer"]));
    assert.deepEqual(targets, [
      { pointer: "/materials/0/emissiveFactor" },
      { pointer: "/materials/0/extensions/KHR_materials_emissive_strength/emissiveStrength" },
    ]);
  });

  test("bakes all optical siblings without a pointer extension and reports the display crop", async (): Promise<void> => {
    const crop: NonNullable<IAutoMovieExportScene["crop"]> = { left: 0.2, right: 1, top: 0, bottom: 0.75 };
    const calls: string[] = [];
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      evaluation: { type: "snapshot", clip: "take", seconds: 0.5 }, crop,
      allow: [...request.allow, { feature: "crop", source: null, loss: "unsupported" }],
      target: { ...request.target, extensions: ["KHR_lights_punctual"] },
    }, (time: number, side: string): number[][] => { calls.push(time + ":" + side); return sample(time); });
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(calls, ["0.5:at"]);
    const result: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(result.success);
    await checkGltfFiles(result.value.files);
    const json: IOpticsDocument = JSON.parse(new TextDecoder().decode(result.value.files[0]!.bytes));
    assert.equal(json.animations, undefined);
    assert.equal(json.extensionsRequired, undefined);
    assert.deepEqual(json.cameras[0]!.extras.crop, crop);
    assert.equal(json.cameras[0]!.perspective.yfov, Math.PI / 4 + Math.PI / 6);
    const lights: IOpticsDocument["extensions"]["KHR_lights_punctual"]["lights"] = json.extensions.KHR_lights_punctual.lights;
    assert.equal(lights[0]!.intensity, 6);
    assert.equal(lights[1]!.intensity, 6);
    assert.equal(lights[1]!.range, 5);
    assert.deepEqual(lights[1]!.color, [1, 0.5, 0.5]);
    assert.equal(lights[1]!.spot.outerConeAngle, 0.4 + 0.2);
    assert.equal(lights[1]!.spot.innerConeAngle, (0.4 + 0.2) * 0.75);
    assert.equal(lights[2]!.intensity, 45);
    assert.equal(lights[2]!.range, 2);
    assert.ok(result.value.report.outcomes.some((row: IAutoMovieExportOutcome): boolean =>
      row.feature === "crop" && row.status === "unsupported"));
  });

  test("goes on without a pointer capability, a misbound light and an invalid crop", async (): Promise<void> => {
    let calls: number = 0;
    function read(t: number): number[][] {
      ++calls;
      return sample(t);
    }
    const missing: Awaited<ReturnType<typeof prepare>> = await prepare({
      target: { ...request.target, extensions: ["KHR_lights_punctual"] },
    }, read);
    assert.ok(missing.success, JSON.stringify(missing));
    missing.value.dispose();
    assert.deepEqual(missing.warnings?.map((error: IAutoMovieExportError): readonly unknown[] =>
      [error.kind, error.path, error.value]), [
      ["loss", JSON.stringify(camera), "yfov"],
      ["loss", JSON.stringify(spot), "intensity"],
      ["loss", JSON.stringify(spot), "color"],
      ["loss", JSON.stringify(spot), "coneAngle"],
      ["loss", JSON.stringify(spot), "range"],
      ["loss", JSON.stringify(sun), "intensity"],
      ["loss", JSON.stringify(bulb), "intensity"],
      ["loss", JSON.stringify(bulb), "range"],
      ["loss", "required", "animation"],
    ]);
    const wrong: Awaited<ReturnType<typeof prepare>> = await prepare({}, read, [{ ...channels[3]!, source: sun }]);
    assert.ok(wrong.success, JSON.stringify(wrong));
    wrong.value.dispose();
    assert.equal(wrong.warnings?.[0]!.kind, "binding");
    assert.equal(calls, 0);
    const crop: Awaited<ReturnType<typeof prepare>> = await prepare({
      crop: { left: 1, right: 0, top: 0, bottom: 1 },
    }, read);
    assert.ok(crop.success, JSON.stringify(crop));
    crop.value.dispose();
    assert.ok(crop.warnings?.some((error: IAutoMovieExportError): boolean => error.path === "crop"));
    // One that reaches past the picture is cut to it, told, and still a crop.
    const past: Awaited<ReturnType<typeof prepare>> = await prepare({
      crop: { left: 0.25, right: 1.5, top: 0, bottom: 1 },
    }, read);
    assert.ok(past.success, JSON.stringify(past));
    past.value.dispose();
    assert.ok(past.warnings?.some((error: IAutoMovieExportError): boolean =>
      error.path === "crop" && /cut to the picture/u.test(error.reason)));
    assert.ok(past.warnings?.some((error: IAutoMovieExportError): boolean =>
      error.kind === "loss" && error.value === "crop"));
  });

  test("reports an ungranted display crop and a strict optical error budget", async (): Promise<void> => {
    const crop: Awaited<ReturnType<typeof prepare>> = await prepare({
      crop: { left: 0.25, right: 1, top: 0, bottom: 1 },
    }, sample);
    assert.ok(crop.success, JSON.stringify(crop));
    crop.value.dispose();
    assert.ok(crop.warnings?.some((error: IAutoMovieExportError): boolean =>
      error.kind === "loss" && error.value === "crop"));
    const exact: Awaited<ReturnType<typeof prepare>> = await prepare({
      budgets: [{ feature: "animation", metric: "angle-rad", maximum: 0, coverage: "sampled" }],
    }, sample);
    assert.ok(exact.success, JSON.stringify(exact));
    exact.value.dispose();
    assert.deepEqual(new Set(exact.warnings?.map((error: IAutoMovieExportError): string => error.path)), new Set([
      JSON.stringify(["clip", "take", ...camera, "yfov"]), JSON.stringify(["clip", "take", ...spot, "coneAngle"]),
    ]));
  });

  test("writes a real STEP at the binary32 second nearest to frame 13 of 24 and reports the shift", async (): Promise<void> => {
    const cut: number = 13 / 24;
    const track: IAutoMovieExportSource.IChannel = {
      ...channels[1]!, interpolation: "STEP", times: [0, cut, 1],
    };
    const calls: string[] = [];
    function read(time: number, side: string): number[][] {
      calls.push(`${time}:${side}`);
      return [[time < cut || (time === cut && side === "before") ? 4 : 8]];
    }
    // Four observations cover two endpoints, but a cut also needs both limits and its value.
    const short: Awaited<ReturnType<typeof prepare>> = await prepare({}, read, [track]);
    assert.ok(!short.success);
    assert.equal(short.errors[0]!.kind, "capacity");
    assert.equal(calls.length, 4);
    calls.length = 0;
    const result: Awaited<ReturnType<typeof prepare>> = await prepare(
      { limits: { ...request.limits, samples: 7 } }, read, [track],
    );
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(calls, [
      "0:at", "0:after", `${cut}:at`, `${cut}:before`, `${cut}:after`, "1:at", "1:before",
    ]);
    assert.deepEqual(result.warnings?.map((error: IAutoMovieExportError): readonly unknown[] =>
      [error.kind, error.path, error.value]), [
      ["interval", JSON.stringify(["take", ...spot, "intensity"]), cut],
      ["loss", JSON.stringify(["clip", "take", ...spot, "intensity"]), "timing"],
    ]);
    const shift = result.value.report.outcomes.find(
      ({ feature }): boolean => feature === "timing",
    )!.evidence[0];
    assert.ok(shift?.type === "measured" && shift.metric === "time-s");
    assert.equal(shift.maximum, Math.abs(Math.fround(cut) - cut));
    const written: ReturnType<typeof result.value.write> = result.value.write();
    assert.ok(written.success);
    const { files }: typeof written.value = written.value;
    const json: GLTF.IGLTF = JSON.parse(new TextDecoder().decode(files[0]!.bytes));
    const [sampler]: GLTF.IAnimationSampler[] = json.animations![0]!.samplers;
    assert.equal(sampler!.interpolation, "STEP");
    assert.deepEqual([sampler!.input, sampler!.output].map((index: number): Float32Array => {
      const accessor: GLTF.IAccessor = json.accessors![index]!;
      const start: number = (json.bufferViews![accessor.bufferView!]!.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
      return new Float32Array(files[1]!.bytes.slice(start, start + 4 * accessor.count).buffer);
    }), [Float32Array.of(0, cut, 1), Float32Array.of(4, 8, 8)]);
  });

  test.each([[0, 1e-40], [1, -1], [2, 2], [3, 1e-5], [4, 0], [5, Infinity]])(
    "reports a nonportable row in channel %i and writes the others", async (slot: number, value: number): Promise<void> => {
      const plan: Awaited<ReturnType<typeof prepare>> = await prepare({}, (t: number): number[][] => {
        const frame: number[][] = sample(t);
        frame[slot]![0] = value;
        return frame;
      });
      assert.ok(plan.success, JSON.stringify(plan));
      const { source, path }: IAutoMovieExportSource.IChannel = channels[slot]!;
      assert.ok(plan.warnings?.some((error: IAutoMovieExportError): boolean =>
        error.path === JSON.stringify(["take", ...source, path])));
      const written: ReturnType<typeof plan.value.write> = plan.value.write();
      assert.ok(written.success);
      const json: GLTF.IGLTF = JSON.parse(new TextDecoder().decode(written.value.files[0]!.bytes));
      // Nine streams, of which a cone has two. A color above one is written as one.
      assert.equal(json.animations![0]!.channels.length, slot === 2 ? 9 : slot === 3 ? 7 : 8);
    });
});
