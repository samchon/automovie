import { AutoMovieGeometryQuaternion, AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsReach } from "./AutoMovieKinematicsReach";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("What a chain can never reach", (): void => {
  const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const admit = (rig: IAutoMovieRig): IAutoMovieResolvedRig => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
  const rest = (rig: IAutoMovieResolvedRig): Float64Array => Float64Array.from(rig.coordinates, (one) => one.rest);
  const frame = (rig: IAutoMovieResolvedRig, id: string, position: IAutoMovieVector3 = origin.position): IAutoMovieResolvedRig.IFixed =>
    ({ link: rig.links.findIndex((one) => one.id === id), transform: { ...origin, position } });
  const bound = (declared: IAutoMovieRig, from: string, to: string): AutoMovieKinematicsReach.IReach => {
    const rig: IAutoMovieResolvedRig = admit(declared);
    return acceptStaged(AutoMovieKinematicsReach.bound({ rig, from: frame(rig, from), to: frame(rig, to), free: null, values: rest(rig) }));
  };
  /** Numbers from 0 to 1 that are the same in every run. */
  const drawing = (seed: number): (() => number) => {
    let state: number = seed;
    return (): number => {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    };
  };
  const near = (value: number, wanted: number): void => assert.ok(Math.abs(value - wanted) < 1e-9, `${value} in place of ${wanted}`);
  /** Links in a row, 1 metre apart along +Y, each with the given axes. */
  const chain = (joints: readonly (readonly IAutoMovieRigAxis[])[]): IAutoMovieRig => ({
    type: "rig", id: "chain",
    links: [...joints, []].map((_, index) => ({ id: `l${index}`, mass: null, solids: [] })),
    joints: joints.map((axes, index) => ({
      id: `j${index}`, parent: `l${index}`, child: `l${index + 1}`,
      frame: { position: { x: 0, y: 1, z: 0 }, rotation: origin.rotation }, motion: { type: "axes" as const, axes },
    })),
  });

  test("a chain is never longer than its links", (): void => {
    const { most, least } = bound(EXCAVATOR_RIG, "boom", "bucket");
    assert.ok(most >= 5 && most <= 7.6 + 1e-9);
    assert.ok(least >= 5 - 2.6 - 1e-9);
  });

  test("one hinge follows the law of cosines within its range", (): void => {
    const { most } = bound(TWO_LEGGED_RIG, "left-thigh", "left-foot");
    assert.ok(most >= 0.84 - 1e-9 && most <= 0.84 + 1e-6);

    const reach = (least: number, greatest: number): AutoMovieKinematicsReach.IReach => {
      const rig: IAutoMovieResolvedRig = admit(chain([[{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least, most: greatest }, rest: 0 }]]));
      return acceptStaged(AutoMovieKinematicsReach.bound({ rig, from: frame(rig, "l0"), to: frame(rig, "l1", { x: 0, y: 0.5, z: 0 }), free: null, values: rest(rig) }));
    };
    // Lengths of 1 and 0.5 metres, straight at 0 degrees.
    const law = (degrees: number): number => Math.sqrt(1.25 + Math.cos((degrees * Math.PI) / 180));
    for (const [least, greatest, shortest, longest] of [
      [-30, 80, law(80), 1.5], [0, 120, law(120), 1.5], [-179, 179, law(179), 1.5],
    ] as const) {
      const found = reach(least, greatest);
      near(found.least, shortest);
      near(found.most, longest);
      near(found.turn, Math.max(-least, greatest));
    }
  });

  test("a measured border bounds a ball in place of its ranges", (): void => {
    const range = { least: -90, most: 90 };
    const declared: IAutoMovieRig = chain([[]]);
    const rig: IAutoMovieResolvedRig = admit({
      ...declared,
      joints: declared.joints!.map((joint) => ({
        ...joint,
        motion: {
          type: "ball" as const, axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 },
          x: { range, rest: 0 }, y: { range, rest: 0 }, twist: { range: { least: 0, most: 0 }, rest: 0 },
          border: { pole: { x: 0, y: 1, z: 0 }, from: { x: 0, y: 0, z: 1 }, rows: [{ at: 0, most: 30 }] },
        },
      })),
    });
    const found = acceptStaged(AutoMovieKinematicsReach.bound({ rig, from: frame(rig, "l0"), to: frame(rig, "l1", { x: 0, y: 0.5, z: 0 }), free: null, values: rest(rig) }));
    // Lengths of 1 and 0.5 metres, bent by no more than 30 degrees.
    near(found.least, Math.sqrt(1.25 + Math.cos(Math.PI / 6)));
    near(found.most, 1.5);
    near(found.turn, 30);
  });

  test("no pose lies outside of the bounds, in either direction", (): void => {
    const draw = drawing(17);
    for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG, BALL_AND_SLIDE_RIG].map(admit)) {
      const point = (): IAutoMovieVector3 => ({ x: draw() - 0.5, y: draw() - 0.5, z: draw() - 0.5 });
      const pairs = rig.links.flatMap((from) => rig.links.map((to) => [frame(rig, from.id, point()), frame(rig, to.id, point())] as const));
      const bounds = pairs.map(([from, to]) => acceptStaged(AutoMovieKinematicsReach.bound({ rig, from, to, free: null, values: rest(rig) })));
      const sweep = (values: Float64Array): Float64Array =>
        acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, want: {}, pose: { body: 0, root: origin, values, velocity: null, rates: null } })).frames;
      const place = (frames: Float64Array, { link, transform: { position: { x, y, z } } }: IAutoMovieResolvedRig.IFixed): readonly number[] => {
        const out: Float64Array = new Float64Array(3);
        AutoMovieGeometryRotationVectorOperations.turnVector(frames, 7 * link + 3, x, y, z, out, 0);
        return Array.from(out, (value, axis) => value + (frames[7 * link + axis] ?? Number.NaN));
      };
      const between = (frames: Float64Array, [from, to]: (typeof pairs)[number]) => {
        const [a, b] = [from, to].map(({ link }) => {
          const [x = 0, y = 0, z = 0, w = 1] = frames.subarray(7 * link + 3, 7 * link + 7);
          return { x, y, z, w };
        });
        assert.ok(a && b);
        return AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(a), b);
      };
      const still: Float64Array = sweep(rest(rig));
      for (let trial: number = 0; trial < 200; ++trial) {
        const values: Float64Array = Float64Array.from(rig.coordinates, ({ least, most }) => {
          // Four in ten values lie at a bound.
          const share: number = draw() < 0.4 ? Math.round(draw()) : draw();
          return Math.max(least, -400) + share * (Math.min(most, 400) - Math.max(least, -400));
        });
        // The border of a ball is an ellipse.
        rig.coordinates.forEach(({ motion, least, most }, index) => {
          if (motion !== "swing-y") return;
          const [x = 0, y = 0] = values.subarray(index - 1, index + 1);
          const size: number = Math.hypot(x / Math.max(1e-9, (rig.coordinates[index - 1]?.most ?? 0)), y / Math.max(1e-9, Math.max(-least, most)));
          if (size > 1) values.set([x / size, y / size], index - 1);
        });
        const frames: Float64Array = sweep(values);
        pairs.forEach((pair, index) => {
          const { least, most, turn } = bounds[index] ?? { least: Number.NaN, most: Number.NaN, turn: Number.NaN };
          const [a, b] = [place(frames, pair[0]), place(frames, pair[1])];
          const distance: number = Math.hypot(...a.map((value, axis) => value - (b[axis] ?? Number.NaN)));
          assert.ok(distance >= least && distance <= most, `${rig.rig.id} ${index}: ${distance} outside of ${least} and ${most}`);
          const turned: number = (AutoMovieGeometryQuaternion.angle(between(still, pair), between(frames, pair)) * 180) / Math.PI;
          assert.ok(turned <= turn + 1e-5, `${rig.rig.id} ${index}: turned by ${turned} beyond ${turn}`);
        });
      }
    }
  });

  test("a chain reads the same from both of its ends", (): void => {
    const rig: IAutoMovieResolvedRig = admit(EXCAVATOR_RIG);
    const [a, b] = [frame(rig, "house", { x: 0.3, y: 0, z: 1 }), frame(rig, "bucket", { x: 0, y: -0.2, z: 0.8 })];
    const [there, back] = [[a, b], [b, a]].map(([from = a, to = b]) => acceptStaged(AutoMovieKinematicsReach.bound({ rig, from, to, free: null, values: rest(rig) })));
    assert.ok(there && back);
    // Three hinges in a row are bounded from one end on, so only both turns are equal.
    near(there.turn, back.turn);
    assert.ok(there.most >= 5 && back.most >= 5 && there.least <= back.most && back.least <= there.most);
  });

  test("a coordinate that may not move is rigid at its value", (): void => {
    const turning = (least: number, most: number, value: number): IAutoMovieRigAxis => ({ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least, most }, rest: value });
    const rig: IAutoMovieResolvedRig = admit(chain([[turning(-90, 90, 0)], [turning(-90, 90, 0)]]));
    const held = acceptStaged(AutoMovieKinematicsReach.bound({
      rig, from: frame(rig, "l0"), to: frame(rig, "l2", { x: 0, y: 1, z: 0 }), free: Int32Array.of(0), values: Float64Array.of(12, 60),
    }));
    // Both links behind the held hinge are one of the length sqrt(3), at 30 degrees to the first of them.
    const law = (degrees: number): number => Math.sqrt(1 + 3 + 2 * Math.sqrt(3) * Math.cos((degrees * Math.PI) / 180));
    near(held.most, law(0));
    near(held.least, law(120));
    near(held.turn, 150);
    const none = acceptStaged(AutoMovieKinematicsReach.bound({
      rig, from: frame(rig, "l1"), to: frame(rig, "l2", { x: 0, y: 1, z: 0 }), free: new Int32Array(), values: Float64Array.of(12, 60),
    }));
    near(none.least, Math.sqrt(3));
    near(none.most, Math.sqrt(3));
  });

  test("slides give the corners of their ranges", (): void => {
    const slide = (id: string, direction: IAutoMovieVector3, least: number, most: number): IAutoMovieRigAxis => ({ id, motion: "slide", direction, range: { least, most }, rest: 0 });
    const reach = (axes: readonly IAutoMovieRigAxis[]): AutoMovieKinematicsReach.IReach => bound(chain([axes]), "l0", "l1");
    const one = reach([slide("a", { x: 0, y: 1, z: 0 }, -3, 0.5)]);
    near(one.least, 0);
    near(one.most, 2);
    const two = reach([slide("a", { x: 0, y: 1, z: 0 }, -0.4, 0.5), slide("b", { x: 1, y: 0, z: 0 }, 0, 2)]);
    near(two.least, 0.6);
    near(two.most, 2.5);
    // Two oblique slides have no least length that is known, and a greatest one at a corner.
    const oblique = reach([slide("a", { x: 0, y: 1, z: 0 }, -0.4, 0.5), slide("b", { x: 0, y: 0.6, z: 0.8 }, 0, 1)]);
    near(oblique.least, 0);
    near(oblique.most, Math.hypot(2.1, 0.8));
    const endless = bound(chain([[{ id: "a", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }], []]), "l0", "l2");
    assert.deepEqual([endless.most, endless.turn], [Infinity, 0]);
  });

  test("lengths scale and names do not count", (): void => {
    const sized = (rig: IAutoMovieRig, by: number): IAutoMovieRig => ({
      ...rig, id: "other", sites: [], ends: [], carriers: [], loose: [], symmetries: [],
      links: rig.links.map((link) => ({ id: `x-${link.id}`, mass: null, solids: [] })),
      joints: (rig.joints ?? []).map((joint) => ({
        ...joint, parent: `x-${joint.parent}`, child: `x-${joint.child}`,
        frame: { ...joint.frame, position: { x: by * joint.frame.position.x, y: by * joint.frame.position.y, z: by * joint.frame.position.z } },
      })),
    });
    const whole = bound(EXCAVATOR_RIG, "base", "bucket");
    for (const by of [0.01, 100]) {
      const scaled = bound(sized(EXCAVATOR_RIG, by), "x-base", "x-bucket");
      near(scaled.least / by, whole.least);
      near(scaled.most / by, whole.most);
      near(scaled.turn, whole.turn);
    }
  });

  test("bound ignores off-chain coordinates and preserves edit/restore parity", (): void => {
    // Root l0 has a 2-link arm (l1 -> l2) and a separate 24-link branch (b1 -> ... -> b24).
    const branchLen: number = 24;
    const links = [
      { id: "l0", mass: null, solids: [] },
      { id: "l1", mass: null, solids: [] },
      { id: "l2", mass: null, solids: [] },
      ...Array.from({ length: branchLen }, (_, i) => ({ id: `b${i + 1}`, mass: null, solids: [] })),
    ];
    const axis = (id: string): IAutoMovieRigAxis => ({
      id, motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -60, most: 60 }, rest: 0,
    });
    const joints = [
      { id: "j1", parent: "l0", child: "l1", frame: { position: { x: 0, y: 1, z: 0 }, rotation: origin.rotation }, motion: { type: "axes" as const, axes: [axis("bend")] } },
      { id: "j2", parent: "l1", child: "l2", frame: { position: { x: 0, y: 1, z: 0 }, rotation: origin.rotation }, motion: { type: "axes" as const, axes: [axis("bend")] } },
      ...Array.from({ length: branchLen }, (_, i) => ({
        id: `jb${i + 1}`,
        parent: i === 0 ? "l0" : `b${i}`,
        child: `b${i + 1}`,
        frame: { position: { x: 1, y: 0, z: 0 }, rotation: origin.rotation },
        motion: { type: "axes" as const, axes: [axis("bend")] },
      })),
    ];
    const rig: IAutoMovieResolvedRig = admit({ type: "rig", id: "branched", links, joints });
    const l1 = rig.links.find((l) => l.id === "l1")!;
    const l2 = rig.links.find((l) => l.id === "l2")!;
    const onChain = new Set<number>([l1.first, l2.first]);

    let offChainCoordReads: number = 0;
    let offChainValueReads: number = 0;
    const rawValues = rest(rig);
    const spiedRig: IAutoMovieResolvedRig = {
      ...rig,
      coordinates: new Proxy(rig.coordinates, {
        get(target, prop, receiver) {
          if (typeof prop === "string") {
            const idx = Number(prop);
            if (Number.isInteger(idx) && idx >= 0 && !onChain.has(idx)) ++offChainCoordReads;
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const spiedValues = new Proxy(rawValues, {
      get(target, prop) {
        if (typeof prop === "string") {
          const idx = Number(prop);
          if (Number.isInteger(idx) && idx >= 0 && !onChain.has(idx)) ++offChainValueReads;
        }
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const baseProps = {
      rig: spiedRig,
      from: frame(rig, "l0"),
      to: frame(rig, "l2", { x: 0, y: 1, z: 0 }),
      free: Int32Array.of(l1.first),
      values: spiedValues,
    };
    const initial = acceptStaged(AutoMovieKinematicsReach.bound(baseProps));
    assert.equal(offChainCoordReads, 0);
    assert.equal(offChainValueReads, 0);

    // Edit locked joint value, verify change, then restore and verify exact parity with fresh call.
    const editedValues = rawValues.slice();
    editedValues[l2.first] = 45;
    const edited = acceptStaged(AutoMovieKinematicsReach.bound({ ...baseProps, values: editedValues }));
    assert.notEqual(edited.most, initial.most);
    const restored = acceptStaged(AutoMovieKinematicsReach.bound({ ...baseProps, values: rawValues }));
    assert.deepEqual(restored, initial);
  });
});
