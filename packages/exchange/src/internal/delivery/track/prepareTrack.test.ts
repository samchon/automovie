import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareTrack } from "./prepareTrack";

type Path = IAutoMovieExportSource.IChannel["path"];
type Reader = ReturnType<typeof prepareTrack>;

function prepare(
  path: Path,
  told: string[] = [],
  change: Partial<IAutoMovieFilmDeliveryCapture.IPrepareProps> & { readonly interpolation?: IAutoMovieExportSource.IChannel["interpolation"] } = {},
): Reader {
  const { interpolation = "LINEAR", ...props } = change;
  const source: string[] = ["scene", "set", path === "yfov" ? "camera" : "light", "eye"];
  const address = { entryId: "move", path: ["move", ...source, path] };
  const binding: IAutoMovieFilmDeliveryPlan.IBinding =
    path === "translation" || path === "rotation" || path === "scale" || path === "weights"
      ? { ...address, type: "node", node: 0, property: path }
      : { ...address, type: "pointer", pointer: `/somewhere/${path}` };
  return prepareTrack({
    channel: { source, path, times: [0, 1], interpolation, derivative: (): number[] => [0, 0, 0, 0] },
    binding, snapshot: false, aspect: 2,
    tell: ({ reason }: IAutoMovieExportError): void => {
      told.push(reason);
    },
    target: { format: "glb", recipient: "reader", extensions: ["KHR_animation_pointer"], influences: 4, spotPenumbra: 0.25 },
    scene: { id: "set", name: null, nodes: [], lights: [], cameras: [{
      id: "eye", fovY: 60, near: 0.1, far: 100,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    }] },
    ...props,
  });
}

function read(reader: Reader, value: number[]): number[] | null {
  const tuple: Float64Array | null = reader!(value);
  return tuple && Array.from(tuple);
}

describe("reading a source value for a glTF property", (): void => {
  test("takes numbers of the right count that binary32 can hold", (): void => {
    const translation: Reader = prepare("translation");
    assert.deepEqual(read(translation, [1, -2, 3]), [1, -2, 3]);
    for (const value of [[], [1, 2], [1, 2, 3, 4], [1e39, 0, 0], [NaN, 0, 0]])
      assert.equal(read(translation, value), null);
    // The mesh decides how many morph weights there are.
    assert.deepEqual(read(prepare("weights"), [0.5, 2, 0, -1, 4]), [0.5, 2, 0, -1, 4]);
  });

  test("normalizes a turn, refuses one without a direction and tells a cubic knot of another length", (): void => {
    const told: string[] = [];
    assert.deepEqual(read(prepare("rotation", told), [0, 0, 3, 4]), [0, 0, 0.6, 0.8]);
    assert.equal(read(prepare("rotation", told), [0, 0, 0, 0]), null);
    const cubic: Reader = prepare("rotation", told, { interpolation: "CUBICSPLINE" });
    assert.deepEqual(read(cubic, [0, 0, 0, 1]), [0, 0, 0, 1]);
    assert.deepEqual(told, []);
    assert.deepEqual(read(cubic, [0, 0, 3, 4]), [0, 0, 3, 4]);
    assert.equal(told.length, 1);
    assert.equal(read(cubic, [0, 0, 0, 0]), null);
  });

  test("hides by a scale of zero on all axes, and writes and tells a flattened or mirrored one", (): void => {
    const told: string[] = [];
    const scale: Reader = prepare("scale", told);
    assert.deepEqual(read(scale, [0, 0, 0]), [0, 0, 0]);
    assert.deepEqual(told, []);
    for (const flat of [[0, 1, 1], [-1, -1, -1]]) assert.deepEqual(read(scale, flat), flat);
    assert.equal(told.length, 2);
  });

  test("reads a view angle only for a projection that binary32 can hold", (): void => {
    assert.deepEqual(read(prepare("yfov"), [1]), [1]);
    for (const angle of [0, Math.PI, -1]) assert.equal(read(prepare("yfov"), [angle]), null);
    assert.equal(prepare("yfov", [], { aspect: null }), null);
    assert.equal(prepare("yfov", [], { scene: null }), null);
  });

  test("gives a spot both of its edges, and refuses an edge without a transition", (): void => {
    assert.deepEqual(read(prepare("coneAngle"), [0.5]), [0.5, 0.375]);
    assert.equal(read(prepare("coneAngle"), [2]), null);
    const target = { format: "glb", recipient: "reader", extensions: [], influences: 4 } as const;
    for (const spotPenumbra of [0, Number.EPSILON])
      assert.equal(read(prepare("coneAngle", [], { target: { ...target, spotPenumbra } }), [0.5]), null);
    assert.equal(prepare("coneAngle", [], { target }), null);
  });

  test("brings a light into the range of the format", (): void => {
    const told: string[] = [];
    assert.deepEqual(read(prepare("color", told), [0, 0.5, 1]), [0, 0.5, 1]);
    assert.deepEqual(told, []);
    assert.deepEqual(read(prepare("color", told), [-1, 0.5, 2]), [0, 0.5, 1]);
    assert.equal(told.length, 1);
    assert.deepEqual(read(prepare("intensity"), [0]), [0]);
    // 1e-50 is above zero and rounds to it.
    for (const value of [-1, 1e-50]) assert.equal(read(prepare("intensity"), [value]), null);
    for (const value of [0, -1, 1e-50]) assert.equal(read(prepare("range"), [value]), null);
  });

  test("takes a cubic channel only for a node and with its rates", (): void => {
    assert.equal(prepare("intensity", [], { interpolation: "CUBICSPLINE" }), null);
    assert.notEqual(prepare("translation", [], { interpolation: "CUBICSPLINE" }), null);
    assert.equal(prepare("translation", [], {
      channel: { source: ["model"], path: "translation", times: [0, 1], interpolation: "CUBICSPLINE" },
    }), null);
  });
});
