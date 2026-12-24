import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAimDriver,
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieDriver,
  IAutoMovieNode,
  IAutoMovieProfileApplication,
  IAutoMovieResolveInput,
  IAutoMovieTrack,
} from "@automovie/interface";

import { prepareScene } from "./prepareScene";
import { bindScene } from "./bindScene";

// A quarter turn about +Y, which carries +X to -Z.
const S: number = Math.SQRT1_2;

describe("bindScene", () => {
  test("an invalid read cannot mutate retained rest matrices or a later batch", () => {
    const base = node("actor", null, 4);
    const reader = prepareScene({ nodes: [base], clip: null, limits: [] });
    assert.ok(reader.success);
    base.transform.translation.x = 9;
    const opening = reader.value.read(0);
    assert.ok(opening.success);
    opening.value.world.get("actor")![12] = -1;
    const frames = reader.value.batch([1, NaN, 0]);
    assert.equal(frames[0]?.value?.world.get("actor")?.[12], 4);
    assert.equal(frames[1]?.success, false);
    assert.deepEqual(frames[0], frames[2]);
  });
  test("runs profile then direct drivers, value drivers before composition and world drivers after", () => {
    const short: IDriverList[number] = {
      type: "ik", solver: "twoBone", chain: ["actor/eye", "actor/target"], goal: "minus", pole: null, iterations: null, influence: 1,
    };
    const scene = (profiles: IAutoMovieProfileApplication[], drivers: IDriverList) =>
      bindScene({
        nodes: ["actor/hinge", "actor/handle", "actor/eye"].map((id) => node(id, null, 0)).concat([node("actor/target", null, -5), node("minus", null, 5)]),
        clip: clip([track({ kind: "node", node: "actor/hinge", path: "rotation" }, [0, S, 0, S])]),
        limits: [],
        profiles,
        drivers,
      })(0.5);
    const lever: IAutoMovieProfileApplication = {
      profile: {
        id: "lever",
        name: "Lever",
        limits: [],
        drivers: [
          { type: "copy", owner: "handle", source: "hinge", translation: false, rotation: true, scale: false, influence: 1 },
          aim("eye", "target"),
        ],
      },
      binding: { profile: "lever", boneMap: { handle: "handle", hinge: "hinge", eye: "eye", target: "target" } },
      nodePrefix: "actor/",
    };
    const unbound = scene([], [short]);
    assertClose(basisX(unbound.world, "actor/hinge"), [0, 0, -1]);
    assertClose(basisX(unbound.world, "actor/handle"), [1, 0, 0]);
    assert.deepEqual(unbound.deferredDrivers, [short]);

    const bound = scene([lever], []);
    assertClose(basisX(bound.world, "actor/handle"), [0, 0, -1]);
    // The aim at a target behind the eye turns it half around.
    assertClose(basisX(bound.world, "actor/eye"), [-1, 0, 0]);
  });

  test("applies profile limits before direct ones, tagging each violation by its origin", () => {
    const channel: IAutoMovieChannel = { kind: "node", node: "slider", path: "translation" };
    const read = (x: number, direct: number | null) =>
      bindScene({
        nodes: [node("slider", null, 0)],
        clip: clip([track(channel, [x, 0, 0])]),
        limits: direct === null ? [] : [{ channel, min: null, max: [direct] }],
        profiles: [
          {
            profile: {
              id: "slider-profile",
              name: "Slider",
              drivers: [],
              limits: [
                { channel: { kind: "node", node: "s", path: "translation" }, min: [0], max: [50] },
                // A limit on an unsampled channel has nothing to clamp.
                { channel: { kind: "node", node: "s", path: "rotation" }, min: [0, 0, 0, 1], max: [0, 0, 0, 1] },
              ],
            },
            binding: { profile: "slider-profile", boneMap: { s: "slider" } },
          },
        ],
      })(0);
    const both = read(100, 30);
    assert.equal(both.world.get("slider")![12], 30);
    assert.deepEqual(both.violations, [
      { channel: "node:slider:translation", component: 0, bound: "max", limit: 50, actual: 100, profile: "slider-profile" },
      { channel: "node:slider:translation", component: 0, bound: "max", limit: 30, actual: 50 },
    ]);
    const inside = read(25, null);
    assert.equal(inside.world.get("slider")![12], 25);
    assert.deepEqual(inside.violations, []);
  });

  test("keeps rest values for unsampled TRS paths and reports weights only for weighted nodes", () => {
    const resolve = bindScene({
      nodes: [node("spin", null, 4), node("grow", null, 6), node("face", null, 0), node("still", null, 8), node("knob", null, 0)],
      clip: clip([
        track({ kind: "node", node: "spin", path: "rotation" }, [0, S, 0, S]),
        track({ kind: "node", node: "grow", path: "scale" }, [2, 2, 2]),
        track({ kind: "node", node: "face", path: "weights" }, [0.25, 0.75]),
        track({ kind: "pointer", pointer: "/dial", valueType: "scalar" }, [0.5]),
      ]),
      limits: [],
      drivers: [
        {
          type: "driven",
          source: { kind: "pointer", pointer: "/dial", valueType: "scalar" },
          output: { kind: "node", node: "knob", path: "weights" },
          inRange: { from: 0, to: 1 },
          outRange: { from: 0, to: 2 },
        },
      ],
    });
    const frame = resolve(0);
    assert.deepEqual(frame.world.get("spin")!.slice(12, 15), [4, 0, 0]);
    assertClose(basisX(frame.world, "spin"), [0, 0, -1]);
    assert.deepEqual(frame.world.get("grow")!.slice(0, 1).concat(frame.world.get("grow")!.slice(12, 15)), [2, 6, 0, 0]);
    assert.deepEqual(frame.world.get("still"), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 8, 0, 0, 1]);
    assert.deepEqual([...frame.weights], [["face", [0.25, 0.75]], ["knob", [1]]]);

    const rest = bindScene({ nodes: [node("still", null, 8)], clip: null, limits: [] })(3);
    assert.deepEqual(rest, {
      world: new Map([["still", [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 8, 0, 0, 1]]]),
      weights: new Map(),
      violations: [],
      misses: [],
      deferredDrivers: [],
    });
  });

  test("a driver of the world that moves a node beyond its limit stays drawn and is told", () => {
    // The eye turns by a quarter about +Y, away from +X to a target at -Z.
    const read = (most: number, path: "rotation" | "translation", target: number, parent: string | null = null) =>
      bindScene({
        nodes: [node("body", null, 0), node("eye", parent, 0), { ...node("aside", null, 0), transform: { ...node("aside", null, 0).transform, translation: { x: 0, y: 0, z: target } } }],
        clip: null,
        limits: [{ channel: { kind: "node", node: "eye", path }, min: null, max: path === "rotation" ? [null, most] : [null, null, most] }],
        drivers: [path === "rotation" ? aim("eye", "aside") : { type: "parent", owner: "eye", parent: "aside", translation: true, rotation: false, scale: false }],
      })(0);
    for (const parent of [null, "body"]) {
      const turned = read(0.5, "rotation", -2, parent);
      assertClose(basisX(turned.world, "eye"), [0, 0, -1]);
      const [breach, ...others] = turned.violations;
      assert.ok(breach !== undefined && others.length === 0 && Math.abs(breach.actual - S) < 1e-12);
      assert.deepEqual({ ...breach, actual: null }, {
        channel: "node:eye:rotation", component: 1, bound: "max", limit: 0.5, actual: null, open: true,
      });
      // 0.001 rad are the accuracy of a joint, and half of them its share in a component.
      assert.deepEqual(read(S - 0.0004, "rotation", -2, parent).violations, []);
      assert.equal(read(S - 0.0006, "rotation", -2, parent).violations.length, 1);
      assert.equal(read(1, "translation", 1.00005, parent).violations.length, 0);
      assert.equal(read(1, "translation", 1.0002, parent).violations.length, 1);
    }
    // A rest value beyond a limit is not the work of a driver that leaves it alone.
    const resting = bindScene({
      nodes: [node("eye", null, 5), { ...node("aside", null, 5), transform: { ...node("aside", null, 5).transform, translation: { x: 5, y: 0, z: -2 } } }],
      clip: null,
      limits: [{ channel: { kind: "node", node: "eye", path: "translation" }, min: null, max: [1] }],
      drivers: [aim("eye", "aside")],
    })(0);
    assert.deepEqual(resting.violations, []);
  });

  test("samples a clip sequence by its latest started track at shot time", () => {
    const mover: IAutoMovieChannel = { kind: "node", node: "m", path: "translation" };
    const resolve = bindScene({
      nodes: [node("m", null, 0)],
      clip: [
        { ...clip([{ channel: mover, times: [0, 10], values: [0, 0, 0, 10, 0, 0], interpolation: "linear" }]), duration: 10 },
        { ...clip([{ channel: mover, times: [2, 4], values: [100, 0, 0, 100, 0, 0], interpolation: "linear" }]), id: "late", duration: 4 },
      ],
      limits: [],
    });
    assert.deepEqual([1, 3, 5, 1].map((t) => resolve(t).world.get("m")![12]), [1, 100, 100, 1]);
  });

  test("refuses a sampled node channel outside the scene when read", () => {
    const resolve = bindScene({
      nodes: [node("m", null, 0)],
      clip: clip([track({ kind: "node", node: "ghost", path: "translation" }, [1, 0, 0])]),
      limits: [],
    });
    assert.throws(() => resolve(0), /sampled channel "node:ghost:translation" references missing node "ghost"/);
  });

  test("binds profiles and drivers once, before any frame", () => {
    let reads = 0;
    const drivers: IDriverList = [aim("eye", "plus")];
    const input: Omit<IAutoMovieResolveInput, "seconds"> = {
      nodes: [node("eye", null, 0), node("plus", null, 5)],
      clip: null,
      limits: [],
      get profiles(): IAutoMovieProfileApplication[] {
        ++reads;
        return [];
      },
      get drivers(): IDriverList {
        ++reads;
        return drivers;
      },
    };
    const resolve = bindScene(input);
    const prepared = reads;
    for (const t of [0, 2, 1, 0]) assertClose(basisX(resolve(t).world, "eye"), [1, 0, 0]);
    assert.equal(reads, prepared);
    assert.deepEqual(
      bindScene(structuredClone(input))(0).world.get("eye"),
      resolve(0).world.get("eye"),
    );
  });
});

type IDriverList = IAutoMovieDriver[];

function aim(owner: string, target: string): IAutoMovieAimDriver {
  return {
    type: "aim",
    owner,
    target,
    aimAxis: { x: 1, y: 0, z: 0 },
    upAxis: { x: 0, y: 1, z: 0 },
    worldUp: { x: 0, y: 1, z: 0 },
    influence: 1,
  };
}

function node(id: string, parent: string | null, x: number): IAutoMovieNode {
  return {
    id,
    parent,
    name: null,
    kind: "group",
    transform: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    mesh: null,
    camera: null,
    light: null,
    skin: null,
  };
}

/** A held two-key track of one value. */
function track(channel: IAutoMovieChannel, value: number[]): IAutoMovieTrack {
  return { channel, times: [0, 1], values: [...value, ...value], interpolation: "linear" };
}

function clip(tracks: IAutoMovieTrack[]): IAutoMovieClip {
  return { id: "clip", name: null, duration: 1, loop: "none", tracks };
}

function basisX(world: Map<string, number[]>, id: string): number[] {
  return world.get(id)!.slice(0, 3);
}

function assertClose(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, i) => assert.ok(Math.abs(actual[i]! - value) < 1e-12, `${i}: ${actual[i]} vs ${value}`));
}
