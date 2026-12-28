import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieModelReader,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";

const SOURCE: IAutoMovieCompilerModel.ISource = { target: "part-model", id: "lamp" };

/** An arm that a hub at its middle turns about +Y, with a point at its end. Its mass is 2 kg. */
const arm: IAutoMoviePart = {
  type: "leaf",
  element: { shape: { type: "box", width: 0.1, height: 0.02, depth: 0.02 }, weight: { type: "measured", kg: 2 } },
  ports: { hub: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  sites: { tip: { frame: { xyz: [0.05, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
};

/** An arm that rests at 30 degrees and a second one that follows it at half of its angle. */
const lamp: IAutoMoviePartModel = {
  type: "part-model",
  id: "lamp",
  root: {
    part: {
      type: "assembly",
      base: "foot",
      uses: {
        foot: {
          part: {
            type: "leaf",
            element: { shape: { type: "box", width: 0.4, height: 0.1, depth: 0.2 }, weight: { type: "measured", kg: 5 } },
            ports: {
              near: { frame: { xyz: [-0.1, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              far: { frame: { xyz: [0.1, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            },
          },
        },
        arm: { part: arm },
        echo: { part: arm },
      },
      joins: {
        lift: { type: "hinge", from: { use: "foot", name: "near" }, to: { use: "arm", name: "hub" }, range: [10, 80], home: 30 },
        follow: {
          type: "hinge", from: { use: "foot", name: "far" }, to: { use: "echo", name: "hub" }, range: [5, 40], home: 15, drive: "follower",
        },
      },
      sites: { tip: { use: "arm", name: "tip" }, echoTip: { use: "echo", name: "tip" } },
      rig: {
        couplings: [{
          type: "table", id: "half", leader: { of: "lift" }, follower: { of: "follow" },
          rows: [{ leader: 0, follower: 0 }, { leader: 80, follower: 40 }],
        }],
      },
    },
  },
};

/** Degrees by which a frame turns about +Y. */
function turnOf({ rotation }: IAutoMovieTransform): number {
  return 2 * Math.atan2(rotation.y, rotation.w) * (180 / Math.PI);
}

function posed(reader: IAutoMovieModelReader, state: IAutoMovieModelReader.IState): IAutoMovieModelReader.ISampleOf<{ type: "pose"; state: typeof state }> {
  const read = reader.read({ type: "pose", state });
  assert.ok(read.success, JSON.stringify(read.success ? null : read.errors));
  return read.value;
}

/**
 * 1. The publication of a part model has its joints, its masses and its sites.
 * 2. A state counts in the numbers of the declaration, and an omitted joint stands at its home.
 * 3. A follower goes along, and a value past a stop is told beside the pose.
 */
test("a part model is posed by the state of its joints", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([lamp]).success);
    const published = compiler.model.compile(SOURCE);
    assert.ok(published.success, JSON.stringify(published.success ? null : published.errors));
    assert.ok(nclose(published.value.model.properties!.mass, 9, 1e-9));
    assert.deepEqual(Object.values(published.value.model.masses).sort(), [2, 2, 5]);

    const prepared = compiler.model.prepare(published.value, { tables: ["pose", "gap", "sweep", "solids"], sites: ["tip"] });
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const reader: IAutoMovieModelReader = prepared.value;
    assert.deepEqual(
      Object.fromEntries(reader.joints.map(({ id, axes: [axis] }) => [id, [axis!.home, axis!.range]])),
      { lift: [30, [10, 80]], follow: [15, [5, 40]] },
    );

    const rest = posed(reader, {});
    assert.deepEqual(rest.parts, published.value.model.parts);
    const place = (joint: string): string => reader.joints.find(({ id }) => id === joint)!.parts[0]!;
    for (const lift of [30, 70, 10]) {
      const pose = posed(reader, lift === 30 ? {} : { lift: [lift] });
      // Both ports of a join meet at its home, 30 and 15 degrees.
      for (const [joint, site, from, turn] of [["lift", "tip", -0.1, lift - 30], ["follow", "echoTip", 0.1, lift / 2 - 15]] as const) {
        const part = pose.parts.find(({ id }) => id === place(joint))!;
        assert.ok(nclose(turnOf(part.transform!), turn, 1e-9), `${joint} at ${lift}`);
        // A turn about +Y takes +X toward -Z.
        const { x, y, z } = pose.affordances.find(({ id }) => id === site)!.frame.translation;
        const angle: number = turn * (Math.PI / 180);
        assert.ok(nclose(x, from + 0.05 * Math.cos(angle), 1e-12), `${site} at ${lift}`);
        assert.ok(nclose(y, 0.05, 1e-12), `${site} at ${lift}`);
        assert.ok(nclose(z, -0.05 * Math.sin(angle), 1e-12), `${site} at ${lift}`);
      }
    }

    const past = reader.read({ type: "pose", state: { lift: [90] } });
    assert.ok(!past.success && past.value !== null);
    assert.ok(past.errors.some(({ kind, reason }) => kind === "range" && reason.includes("lift")), JSON.stringify(past.errors));
  } finally {
    compiler.close();
  }
});

/**
 * The arm swings from 10 to 80 degrees and lies along +X at its home of 30. A post of 1 cm
 * stands where its middle line comes at 60, so the side of the arm, 1 cm from that line, meets
 * the post some degrees before.
 */
test("the sweep of a part model counts from its declared angles", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([lamp]).success);
    const prepared = compiler.model.prepare(SOURCE, { tables: ["sweep"], sites: [] });
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const [reach, angle, half]: readonly [number, number, number] = [0.04, (60 - 30) * (Math.PI / 180), 0.005];
    const met = prepared.value.read({
      type: "sweep", start: { lift: [10] }, end: { lift: [80] },
      obstacles: [{
        id: "post", kind: "sphere", radius: half, material: "wood",
        transform: {
          position: { x: -0.1 + reach * Math.cos(angle), y: 0.05, z: -reach * Math.sin(angle) },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      }],
    });
    assert.ok(met.success, JSON.stringify(met.success ? null : met.errors));
    // The middle line of the arm passes the post at the sum of both half widths.
    const contact: number = 60 - Math.asin((0.01 + half) / reach) * (180 / Math.PI);
    assert.ok(nclose(10 + 70 * met.value.phase!, contact, 1e-2), JSON.stringify(met.value));
  } finally {
    compiler.close();
  }
});
