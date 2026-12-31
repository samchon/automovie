import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  IAutoMovieLandmarkSet,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigComfort,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSwing,
  IAutoMovieRigFlow,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigLoose,
  IAutoMovieRigMaterial,
  IAutoMovieRigStrength,
  IAutoMovieRigSymmetry,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawRig } from "../internal/test/drawRig";
import { listWrongValues } from "../internal/test/listWrongValues";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

type Admitted = ReturnType<typeof AutoMovieKinematicsRigAdmission.admit>;

/** The errors of a rig with faults, and what is read of it all the same. */
function mended(rig: IAutoMovieRig): { readonly errors: Extract<Admitted, { readonly success: false }>["errors"]; readonly value: IAutoMovieResolvedRig } {
  const answer: Admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
  assert.ok(answer.success === false && answer.value !== null);
  return { errors: answer.errors, value: answer.value };
}

describe("Admission of a rig", (): void => {
  test("projection of a clean rig agrees with admission using the same named parts", () => {
    for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG]) {
      const full = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      for (const keep of [[], [rig.links.at(-1)!.id], []])
        assert.deepEqual(
          acceptStaged(AutoMovieKinematicsRigAdmission.project(full, keep)),
          acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig, keep })),
        );
    }
  });
  const expected: readonly (readonly [rig: IAutoMovieRig, coordinates: number, mass: number])[] = [
    [TWO_LEGGED_RIG, 18, 72],
    [FOUR_LEGGED_RIG, 16, 480],
    [EXCAVATOR_RIG, 4, 17700],
  ];

  test("unlike rigs keep every link, coordinate and kilogram", (): void => {
    for (const [rig, coordinates, mass] of expected) {
      const admitted: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      assert.deepEqual(admitted.links.map((link) => link.id).sort(), rig.links.map((link) => link.id).sort());
      assert.equal(admitted.coordinates.length, coordinates);
      assert.ok(Math.abs((admitted.mass ?? 0) - mass) < 1e-9);
    }
  });

  test("a parent stands before its children, however the lists are ordered", (): void => {
    for (const [rig] of expected) {
      const turned: IAutoMovieRig = { ...rig, links: [...rig.links].reverse(), joints: [...(rig.joints ?? [])].reverse() };
      const { links } = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: turned }));
      assert.equal(links.filter((link) => link.parent < 0).length, 1);
      links.forEach((link, index) => assert.ok(link.parent < index));
    }
  });

  test("the place in a file does not change the digest, a length does", (): void => {
    const digest = (rig: IAutoMovieRig): string => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })).digest;
    const moved: IAutoMovieRig = { ...EXCAVATOR_RIG, location: { file: "other.ts", line: 90, column: 3 } };
    const [first, ...others] = EXCAVATOR_RIG.joints ?? [];
    assert.ok(first);
    const longer: IAutoMovieRig = {
      ...EXCAVATOR_RIG,
      joints: [{ ...first, frame: { ...first.frame, position: { x: 0, y: 0.81, z: 0 } } }, ...others],
    };
    assert.equal(digest(moved), digest(EXCAVATOR_RIG));
    assert.notEqual(digest(longer), digest(EXCAVATOR_RIG));
  });

  test("a link without a stated mass leaves the whole mass unknown", (): void => {
    assert.equal(acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: GROUND_RIG })).mass, null);
  });

  test("two broken rules are both named", (): void => {
    const joints: readonly IAutoMovieRigJoint[] = (TWO_LEGGED_RIG.joints ?? []).map((joint) =>
      joint.id === "forearm" ? { ...joint, parent: "nothing" } : joint);
    const errors = refuseStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: { ...TWO_LEGGED_RIG, joints, carriers: [{ link: "pelvis", ends: ["no-end"] }] },
    }));
    assert.ok(errors.some((error) => error.reason.includes("nothing")));
    assert.ok(errors.some((error) => error.reason.includes("no-end")));
  });

  test("a link whose inertia no matter can have is read as a point of its mass", (): void => {
    const [slab] = GROUND_RIG.links;
    assert.ok(slab);
    const { errors, value } = mended({
      ...GROUND_RIG,
      links: [{
        ...slab,
        mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 3 }, products: { x: 0, y: 0, z: 0 } },
      }],
    });
    assert.equal(errors.length, 1);
    assert.equal(value.mass, 1);
    assert.deepEqual(value.rig.links[0]?.mass?.moments, { x: 0, y: 0, z: 0 });
  });

  test("in every tree a link and all behind it follow each other, and so do their coordinates", (): void => {
    for (let tree: number = 0; tree < 200; ++tree) {
      const random = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed("tree", String(tree)));
      const parents: readonly number[] = Array.from({ length: 1 + (tree % 80) }, (_, link) => Math.floor(random.float(link) * link) - (link === 0 ? 1 : 0));
      const rig: IAutoMovieRig = drawRig(parents);
      const order = (rig.joints ?? []).map((joint, index) => ({ joint, key: random.float(1000 + index) })).sort((one, other) => one.key - other.key);
      const { links, coordinates } = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: { ...rig, joints: order.map(({ joint }) => joint) } }));
      links.forEach((link, number) => {
        const behind: number = links.filter((_, one) => {
          let at: number = one;
          while (at > number) at = links[at]!.parent;
          return at === number;
        }).length;
        assert.equal(link.last - number + 1, behind);
        assert.equal(link.parent, number === 0 ? -1 : links.findIndex(({ id }) => id === `l${parents[Number(link.id.slice(1))]!}`));
        if (link.count > 0) assert.equal(coordinates[link.first]?.link, number);
      });
      assert.deepEqual(coordinates.map(({ link }) => link), links.flatMap(({ count }, number) => (count > 0 ? [number] : [])));
    }
  });

  test("siblings stand in the order of the author", (): void => {
    const order = (rig: IAutoMovieRig): readonly string[] => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })).links.map(({ id }) => id);
    const rig: IAutoMovieRig = drawRig([-1, 0, 1, 0, 3]);
    assert.deepEqual(order(rig), ["l0", "l1", "l2", "l3", "l4"]);
    assert.deepEqual(order({ ...rig, joints: [2, 1, 0, 3].map((joint) => rig.joints![joint]!) }), ["l0", "l3", "l4", "l1", "l2"]);
  });

  test("a chain of 500 links needs no depth", (): void => {
    const rig: IAutoMovieRig = drawRig(Array.from({ length: 500 }, (_, link) => link - 1));
    assert.equal(acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })).links[499]?.parent, 498);
  });

  test("joints that make no tree are told once each, and every link stays on one tree", (): void => {
    const kinds = (rig: IAutoMovieRig): readonly string[] => {
      const { errors, value } = mended(rig);
      assert.deepEqual(value.links.map(({ id }) => id).sort(), rig.links.map(({ id }) => id).sort());
      value.links.forEach(({ parent }, link) => assert.ok(link === 0 ? parent === -1 : parent >= 0 && parent < link));
      return errors.map(({ kind }) => kind);
    };
    const tied = (parents: readonly number[], parent: number, child: number): IAutoMovieRig => {
      const rig: IAutoMovieRig = drawRig(parents);
      return { ...rig, joints: [...(rig.joints ?? []), { ...rig.joints![0]!, id: "more", parent: `l${parent}`, child: `l${child}` }] };
    };
    assert.deepEqual(kinds(drawRig([-1, 0, -1, 2])), ["reference"]);
    assert.deepEqual(kinds(tied([-1, 0, 0], 1, 2)), ["duplicate"]);
    for (const size of [1, 2, 5]) {
      const ring: readonly number[] = Array.from({ length: size }, (_, link) => 1 + ((link + size - 1) % size));
      const rig: IAutoMovieRig = drawRig([-1, ...ring, 1]);
      assert.deepEqual(kinds(rig), ["cycle"]);
      const { errors } = mended(rig);
      for (let link: number = 1; link <= size; ++link) assert.ok(errors[0]?.reason.includes(`j${link}`));
      assert.ok(errors[0]?.reason.includes(`j${size + 1}`) === false);
    }
  });

  test("every inertia of matter is admitted in every attitude, and none beyond it", (): void => {
    const random = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed("attitudes"));
    const shapes: readonly IAutoMovieVector3[] = [
      { x: 0.4 ** 2 + 0.6 ** 2, y: 0.6 ** 2 + 0.2 ** 2, z: 0.2 ** 2 + 0.4 ** 2 }, { x: 0.4, y: 0.4, z: 0.4 },
      { x: 1, y: 0, z: 1 }, { x: 1, y: 2, z: 1 }, { x: 0, y: 0, z: 0 },
    ];
    for (const [shape, { x, y, z }] of shapes.entries())
      for (let turn: number = 0; turn < 40; ++turn)
        for (const scale of [1e-8, 1, 1e8]) {
          const axis: readonly number[] = [0, 1, 2, 3].map((index) => 2 * random.float(4 * (40 * shape + turn) + index) - 1);
          const length: number = Math.hypot(...axis);
          const [a, b, c, w] = axis.map((entry) => entry / length) as [number, number, number, number];
          const rows = [
            [1 - 2 * (b * b + c * c), 2 * (a * b - c * w), 2 * (a * c + b * w)],
            [2 * (a * b + c * w), 1 - 2 * (a * a + c * c), 2 * (b * c - a * w)],
            [2 * (a * c - b * w), 2 * (b * c + a * w), 1 - 2 * (a * a + b * b)],
          ];
          const admits = (moments: readonly number[]): boolean => {
            const entry = (row: number, column: number): number =>
              scale * moments.reduce((sum, moment, index) => sum + moment * rows[row]![index]! * rows[column]![index]!, 0);
            const rig: IAutoMovieRig = {
              ...drawRig([-1]),
              links: [{
                id: "l0", solids: [],
                mass: {
                  mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: entry(0, 0), y: entry(1, 1), z: entry(2, 2) },
                  products: { x: entry(1, 2), y: entry(2, 0), z: entry(0, 1) },
                },
              }],
            };
            return AutoMovieKinematicsRigAdmission.admit({ rig }).success;
          };
          assert.ok(admits([x, y, z]));
          const greatest: number = Math.max(x, y, z);
          // The rounding has a floor of 1 kg m², so a fault of a smaller inertia is told later.
          if (scale >= 1 && greatest > 0) assert.ok(admits([x, y, z + (x + y - z) + 1e-9 * greatest]) === false);
        }
  });

  test("a sum that no pose can meet is left out and told with what is possible", (): void => {
    const terms = ["j1", "j2"].map((of) => ({ coordinate: { of }, factor: 1 }));
    const rig: IAutoMovieRig = { ...drawRig([-1, 0, 1]), couplings: [{ type: "sum", id: "both", terms, range: { least: 100, most: 120 } }] };
    const [error, ...others] = refuseStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
    assert.equal(others.length, 0);
    assert.equal(error?.kind, "conflict");
    assert.ok(error?.expected.includes("-80 to 80"));
    assert.ok(AutoMovieKinematicsRigAdmission.admit({ rig: { ...rig, couplings: [{ type: "sum", id: "both", terms, range: { least: 80, most: 120 } }] } }).success);
  });

  test("couplings hold numbers, and one that can never be met is told", (): void => {
    const table = (id: string, leader: string, follower: string, rows: readonly (readonly [number, number])[]): IAutoMovieRigCoupling => ({
      type: "table", id, leader: { of: leader }, follower: { of: follower }, rows: rows.map(([first, second]) => ({ leader: first, follower: second })),
    });
    const whole: readonly (readonly [number, number])[] = [[-40, 0], [40, 30]];
    const admit = (couplings: readonly IAutoMovieRigCoupling[]) => AutoMovieKinematicsRigAdmission.admit({ rig: { ...drawRig([-1, 0, 1, 2]), couplings } });
    const kinds = (couplings: readonly IAutoMovieRigCoupling[]): readonly string[] => refuseStaged(admit(couplings)).map(({ kind }) => kind);
    assert.deepEqual(acceptStaged(admit([table("a", "j1", "j2", whole), table("b", "j2", "j3", whole)])).couplings, [
      { type: "table", leader: 0, follower: 1, rows: Float64Array.of(-40, 0, 40, 30) }, { type: "table", leader: 1, follower: 2, rows: Float64Array.of(-40, 0, 40, 30) },
    ]);
    assert.deepEqual(kinds([table("a", "j1", "j2", [[-30, 0], [40, 30]])]), ["range"]);
    assert.deepEqual(kinds([table("a", "j1", "j2", [[-40, 50], [40, 60]])]), ["conflict"]);
    assert.deepEqual(kinds([table("a", "j1", "j2", whole), table("b", "j3", "j2", whole)]), ["duplicate"]);
    assert.deepEqual(kinds([table("a", "j1", "j2", whole), table("b", "j2", "j1", whole)]), ["cycle"]);
    const latch: IAutoMovieRigCoupling = { type: "latch", id: "bolt", locked: { of: "j1" }, by: { of: "j2" }, free: { least: 50, most: 60 } };
    assert.equal(admit([latch]).warnings?.length, 1);
    const loop: IAutoMovieRigCoupling = { type: "loop", id: "bar", a: "l3", b: "l0", hold: { turnX: { type: "open" }, y: { type: "held", value: 2 } } };
    assert.deepEqual(acceptStaged(admit([loop])).couplings.map((one) => one.type === "loop" && [one.a.link, one.b.link]), [[3, 0]]);
    assert.deepEqual(kinds([{ ...loop, hold: { y: { type: "rested" } } }]), ["unsupported"]);
    assert.deepEqual(kinds([{ ...loop, hold: { turnX: { type: "held", value: 120 }, turnY: { type: "held", value: 140 } } }]), ["range"]);
  });

  test("a rod drives a slide by a turn, and its lengths let the crank go round", (): void => {
    const slide = (link: IAutoMovieRigJoint): IAutoMovieRigJoint => (link.motion.type === "axes" ? { ...link, motion: { ...link.motion, axes: link.motion.axes.map((axis) => ({ ...axis, motion: "slide" as const, range: { least: -1, most: 0 }, rest: 0 })) } } : link);
    const base: IAutoMovieRig = drawRig([-1, 0, 1]);
    const rig: IAutoMovieRig = { ...base, joints: base.joints!.map((joint, index) => (index === 1 ? slide(joint) : joint)) };
    const rod: IAutoMovieRigCouplingRod = { type: "rod", id: "piston", leader: { of: "j1" }, follower: { of: "j2" }, crank: 0.05, rod: 0.15 };
    const admit = (change: Partial<IAutoMovieRigCouplingRod>) => AutoMovieKinematicsRigAdmission.admit({ rig: { ...rig, couplings: [{ ...rod, ...change }] } });
    const faults = (change: Partial<IAutoMovieRigCouplingRod>): readonly (readonly [string, string])[] =>
      refuseStaged(admit(change)).map(({ kind, segments }) => [kind, segments.slice(2).join(".")] as const);
    assert.deepEqual(acceptStaged(admit({ holds: true })).couplings, [{ type: "rod", leader: 0, follower: 1, crank: 0.05, rod: 0.15, offset: 0, dead: 0, holds: true }]);
    assert.deepEqual(faults({ offset: -0.1 }), [["range", "rod"]]);
    assert.deepEqual(faults({ crank: 0 }), [["range", "crank"]]);
    assert.deepEqual(faults({ follower: { of: "j1" } }), [["reference", "follower"]]);
    // The slide is 0 at its farthest place and below 0 everywhere else.
    const above: IAutoMovieRig = { ...rig, joints: rig.joints!.map((joint, index) => (index === 1 && joint.motion.type === "axes" ? { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: 0.01, most: 1 }, rest: 0.01 })) } } : joint)) };
    assert.deepEqual(refuseStaged(AutoMovieKinematicsRigAdmission.admit({ rig: { ...above, couplings: [rod] } })).map(({ kind }) => kind), ["conflict"]);
  });

  test("what follows the swing of a ball is no part of it and tells a corner at the pole", (): void => {
    const arm = TWO_LEGGED_RIG.joints!.find(({ child }) => child === "upper-arm")!;
    const other = TWO_LEGGED_RIG.joints!.find(({ motion }) => motion.type === "axes" && motion.axes.length > 0)!;
    assert.ok(arm.motion.type === "ball" && other.motion.type === "axes");
    const [{ id, range }] = other.motion.axes as readonly [IAutoMovieRigAxis];
    const follower: IAutoMovieRigCoordinate = { of: other.id, ...(other.motion.axes.length > 1 ? { axis: id } : {}) };
    const swing: IAutoMovieRigCouplingSwing = {
      type: "swing", id: "along", ball: arm.id, from: arm.motion.axis, follower, rows: [{ angle: 0, follower: range!.least }, { angle: 30, follower: range!.least }, { angle: 180, follower: range!.most }],
    };
    const admit = (change: Partial<IAutoMovieRigCouplingSwing>) => AutoMovieKinematicsRigAdmission.admit({ rig: { ...TWO_LEGGED_RIG, couplings: [{ ...swing, ...change }] } });
    const faults = (change: Partial<IAutoMovieRigCouplingSwing>): readonly string[] => refuseStaged(admit(change)).map(({ segments }) => segments.slice(2).join("."));
    const [read] = acceptStaged(admit({})).couplings;
    assert.ok(read?.type === "swing");
    assert.deepEqual([read.ball, read.rows.length], [acceptStaged(admit({})).coordinates.findIndex(({ of }) => of === arm.id), 6]);
    assert.equal(admit({}).warnings, undefined);
    // Straight up from the pole the follower turns back with twice its slope.
    const steep = admit({ rows: [{ angle: 0, follower: range!.least }, { angle: 180, follower: range!.most }] });
    assert.deepEqual(steep.warnings?.map(({ segments }) => segments.slice(2).join(".")), ["rows.0"]);
    assert.deepEqual(faults({ ball: other.id }), ["ball"]);
    assert.deepEqual(faults({ follower: { of: arm.id, axis: "twist" } }), ["follower"]);
    assert.deepEqual(faults({ rows: [{ angle: 0, follower: 0 }, { angle: 190, follower: 0 }] }), ["rows.1.angle"]);
  });

  test("a comfort has one valley, and all or none of the joints state one", (): void => {
    const rows = (...slopes: readonly number[]): IAutoMovieRigComfort => ({ type: "rows", rows: slopes.map((slope, at) => ({ at, slope })) });
    const admit = (comfort: (link: number) => IAutoMovieRigComfort | null) => AutoMovieKinematicsRigAdmission.admit({
      rig: drawRig([-1, 0, 1, 2, 3], (link) => {
        const own: IAutoMovieRigComfort | null = comfort(link);
        return own ? { comfort: own } : {};
      }),
    });
    for (const wrong of [rows(-1, 2, 1), rows(1, 1, 2), rows(-2, -1, -1)]) assert.equal(admit(() => wrong).success, false);
    for (const right of [rows(-1, 0, 2), rows(-1, 3), rows(1, 2, 2), { type: "square", below: 1, above: 4 } as const]) {
      const result = admit(() => right);
      assert.ok(result.success && result.warnings === undefined);
    }
    assert.equal(admit(() => null).warnings, undefined);
    const partial = admit((link) => (link < 3 ? rows(-1, 1) : null));
    assert.ok(partial.success);
    assert.deepEqual(partial.warnings?.map(({ value }) => value), ["j3.turn, j4.turn"]);
  });

  test("each direction of a strength is checked by its own tables", (): void => {
    const admit = (strength: IAutoMovieRigStrength) => AutoMovieKinematicsRigAdmission.admit({ rig: drawRig([-1, 0], () => ({ strength })) });
    const falling = [{ at: 0, factor: 1 }, { at: 90, factor: 0.75 }];
    assert.ok(admit({ raising: { most: 200, byValue: falling, bySpeed: falling }, lowering: { most: 0, braking: 0 } }).success);
    const errors = refuseStaged(admit({
      raising: { most: -1, bySpeed: [...falling].reverse() },
      lowering: { most: 100, byValue: [], bySpeed: [{ at: 0, factor: -1 }], braking: -2 },
    }));
    assert.deepEqual(errors.map(({ segments }) => segments.slice(segments.indexOf("strength") + 1).join(".")).sort(), [
      "lowering.bySpeed.0.factor", "lowering.braking", "lowering.byValue", "raising.bySpeed.1.at", "raising.most",
    ].sort());
  });

  test("a range may depend on another joint and never comes back to itself", (): void => {
    const by = (others: Readonly<Record<number, number>>, most: number = 40) => AutoMovieKinematicsRigAdmission.admit({
      rig: drawRig([-1, 0, 1, 2], (link) => {
        const other: number | undefined = others[link];
        return other === undefined ? {} : { rangeBy: { coordinate: { of: `j${other}` }, rows: [{ at: 0, least: -10, most: 10 }, { at: 40, least: -40, most }] } };
      }),
    });
    const { coordinates } = acceptStaged(by({ 1: 2, 2: 3 }));
    assert.deepEqual(coordinates.map(({ by: own }) => own?.coordinate ?? -1), [1, 2, -1]);
    assert.deepEqual(coordinates[0]?.by?.rows, Float64Array.of(0, -10, 10, 40, -40, 40));
    assert.deepEqual(refuseStaged(by({ 1: 2, 2: 1 })).map(({ kind }) => kind), ["cycle"]);
    assert.deepEqual(refuseStaged(by({ 1: 1 })).map(({ kind }) => kind), ["cycle"]);
    assert.deepEqual(refuseStaged(by({ 1: 2 }, 41)).map(({ kind }) => kind), ["range"]);
  });

  test("a friction above 1 is matter, and two materials do not contradict each other", (): void => {
    const admit = (one: number, other: number) => AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...drawRig([-1]),
        materials: [{ id: "rubber", friction: 1.2, pairs: [{ with: "stone", friction: one }] }, { id: "stone", friction: 0.6, pairs: [{ with: "rubber", friction: other }, { with: "moss", friction: 0.2 }] }],
      },
    });
    assert.ok(admit(0.9, 0.9).success);
    const [error, ...others] = refuseStaged(admit(0.4, 0.5));
    assert.equal(others.length, 0);
    assert.equal(error?.kind, "conflict");
    assert.deepEqual(error?.segments, ["materials", 1, "pairs", 0, "friction"]);
    assert.ok(error?.expected.includes("materials.0.pairs.0.friction"));
    // Neither number is dropped.
    assert.deepEqual(admit(0.4, 0.5).value?.rig.materials?.map(({ pairs }) => pairs?.[0]?.friction), [0.4, 0.5]);
  });

  test("the friction of a slide is a number of its own", (): void => {
    const admit = (own: number, one: number, other: number) => AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...drawRig([-1]),
        materials: [{ id: "steel", friction: 0.7, sliding: own, pairs: [{ with: "ice", sliding: one }] }, { id: "ice", pairs: [{ with: "steel", sliding: other }] }],
      },
    });
    assert.ok(admit(0.5, 0.02, 0.02).success);
    assert.deepEqual(refuseStaged(admit(-0.5, 0.02, 0.02)).map(({ kind, segments }) => [kind, segments]), [["range", ["materials", 0, "sliding"]]]);
    assert.deepEqual(refuseStaged(admit(0.5, -1, 0.02)).map(({ segments }) => segments)[0], ["materials", 0, "pairs", 0, "sliding"]);
    assert.deepEqual(refuseStaged(admit(0.5, 0.02, 0.03)).map(({ kind, segments }) => [kind, segments]), [["conflict", ["materials", 1, "pairs", 0, "sliding"]]]);
  });

  test("the spectrum of a scrape falls or is even", (): void => {
    const admit = (scraping: number) => AutoMovieKinematicsRigAdmission.admit({ rig: { ...drawRig([-1]), materials: [{ id: "slate", scraping }] } });
    assert.ok(admit(-1.4).success && admit(0).success);
    assert.deepEqual(refuseStaged(admit(0.5)).map(({ kind, segments }) => [kind, segments]), [["range", ["materials", 0, "scraping"]]]);
  });

  test("the rows of a pressed surface grow deeper and stand alone", (): void => {
    const foam: IAutoMovieRigMaterial.IPressed = { area: 0.03, rows: [{ force: 100, depth: 0.02 }, { force: 100, depth: 0.03 }, { force: 300, depth: 0.05 }], greatest: 0.05 };
    const admit = (more: Omit<IAutoMovieRigMaterial, "id">) => AutoMovieKinematicsRigAdmission.admit({ rig: { ...drawRig([-1]), materials: [{ id: "foam", ...more }] } });
    const faults = (more: Omit<IAutoMovieRigMaterial, "id">) => refuseStaged(admit(more)).map(({ kind, segments }) => [kind, segments.slice(2).join(".")]);
    assert.ok(admit({ pressed: foam }).success);
    assert.deepEqual(faults({ pressed: foam, compliance: 0 }), [["conflict", "compliance"]]);
    assert.deepEqual(faults({ pressed: foam, maximumCompression: 0.05 }), [["conflict", "maximumCompression"]]);
    assert.deepEqual(faults({ pressed: { ...foam, area: 0 } }), [["range", "pressed.area"]]);
    assert.deepEqual(faults({ pressed: { ...foam, rows: [] } }), [["missing", "pressed.rows"]]);
    assert.deepEqual(faults({ pressed: { ...foam, rows: [{ force: 100, depth: 0.02 }, { force: 90, depth: 0.02 }] } }), [["range", "pressed.rows.1.force"], ["range", "pressed.rows.1.depth"]]);
    assert.deepEqual(faults({ pressed: { ...foam, greatest: 0.04 } }), [["range", "pressed.greatest"]]);
  });

  test("a symmetry is a permutation of its own order and keeps the tree", (): void => {
    const mirror: IAutoMovieRigSymmetry = {
      id: "other-side", map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
      parts: ["fore", "hind"].flatMap((pair) => ["", "-upper", "-lower", "-hoof"].flatMap((part) =>
        [["left", "right"], ["right", "left"]].map(([from, to]) => ({ from: `${pair}-${from}${part}`, to: `${pair}-${to}${part}` })))),
      values: [
        ...["loin", "chest"].map((of) => ({ coordinate: { of, axis: "side" }, factor: -1, offset: 0 })),
        ...["fore-left", "fore-right", "hind-left", "hind-right"].map((leg) => ({ coordinate: { of: `${leg}-upper`, axis: "out" }, factor: -1, offset: 0 })),
      ],
    };
    const order = (rig: IAutoMovieRig): readonly number[] => {
      const result = AutoMovieKinematicsRigAdmission.admit({ rig });
      assert.equal(result.warnings, undefined);
      const [symmetry] = acceptStaged(result).symmetries;
      assert.ok(symmetry);
      return [symmetry.links, symmetry.sites, symmetry.ends, symmetry.coordinates].map((images) => {
        let present: readonly number[] = Array.from(images, (_, index) => index);
        for (let times: number = 1; times <= 12; ++times) {
          present = present.map((index) => images[index]!);
          if (present.every((image, index) => image === index)) return times;
        }
        return 0;
      });
    };
    assert.deepEqual(order({ ...FOUR_LEGGED_RIG, symmetries: [mirror] }), [2, 2, 2, 2]);
    assert.deepEqual(order(TWO_LEGGED_RIG), [2, 2, 2, 2]);
    assert.deepEqual(order(SIX_LEGGED_RIG), [6, 6, 6, 6]);
    const faults = (parts: IAutoMovieRigSymmetry["parts"]): number => refuseStaged(AutoMovieKinematicsRigAdmission.admit({ rig: { ...FOUR_LEGGED_RIG, symmetries: [{ ...mirror, parts }] } })).length;
    assert.ok(faults(mirror.parts.filter(({ from, to }) => [from, to].every((id) => id.startsWith("fore") === false || id.endsWith("upper") === false))) > 0);
    assert.equal(faults(mirror.parts.slice(1)), 1);
    assert.equal(faults([...mirror.parts, { from: "loin", to: "nowhere" }]), 1);
  });

  test("faults in many parts are all named, in the order of the rig", (): void => {
    const [upper, ...lower] = FOUR_LEGGED_RIG.links;
    const [loin, ...joints] = FOUR_LEGGED_RIG.joints ?? [];
    const [hoof, ...hooves] = FOUR_LEGGED_RIG.sites ?? [];
    const [leg, ...legs] = FOUR_LEGGED_RIG.ends ?? [];
    assert.ok(upper && loin && hoof && leg);
    const errors = refuseStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...FOUR_LEGGED_RIG,
        links: [{ ...upper, drawn: -1 }, ...lower],
        joints: [{ ...loin, frame: { ...loin.frame, rotation: { x: 0, y: 0, z: 0, w: 2 } } }, ...joints],
        channels: [{ id: "light", unit: "share", range: { least: 0, most: 1 }, rest: 2 }],
        couplings: [{ type: "latch", id: "bolt", locked: { of: "nothing" }, by: { of: "light" }, free: { least: 0, most: 1 } }],
        shares: [{ id: "alone", parts: [{ coordinate: { of: "loin", axis: "flex" } }] }],
        sites: [{ ...hoof, load: 0 }, ...hooves],
        ends: [{ ...leg, cadence: -4 }, ...legs],
        carriers: [{ link: "chest", ends: ["wing"] }],
        symmetries: [{ id: "turned", map: { type: "turn", point: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 3, z: 0 }, angle: 180 }, parts: [], values: [] }],
        loose: [{ type: "joints", id: "tail", joints: ["wing"] }],
        materials: [{ id: "horn", friction: 0.6, restitution: 1.5 }],
        relations: [{ type: "covered", id: "shoe", of: "fore-left-hoof", on: "nowhere", tolerance: 0.001 }],
        landmarks: [{ id: "tips", label: "Tips", points: [{ id: "tip", source: [{ type: "joint", joint: "wing", weight: 1 }] }], layers: [] }],
      },
    }));
    assert.deepEqual(errors.map(({ segments }) => segments[0]), [
      "links", "joints", "channels", "couplings", "shares", "sites", "ends", "carriers", "symmetries", "loose", "materials", "relations", "landmarks",
    ]);
  });

  test("turns of a site, sides of a flow and what a gear bears are read, and each fault of them is named", (): void => {
    const rig: IAutoMovieRig = drawRig([-1, 0, 0, 0]);
    const [root, ...others] = rig.links;
    assert.ok(root);
    const site: NonNullable<IAutoMovieRig["sites"]>[number] = {
      id: "handle", on: { type: "link", id: "l1", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, surface: { type: "point" },
    };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const admit = (more: Partial<IAutoMovieRig>): Admitted => AutoMovieKinematicsRigAdmission.admit({ rig: { ...rig, ...more } });
    const faults = (more: Partial<IAutoMovieRig>): readonly unknown[] => refuseStaged(admit(more)).map(({ kind, segments }) => [kind, segments.join(".")]);

    assert.ok(admit({ sites: [{ ...site, turns: { about: up, count: 2 } }] }).success);
    assert.deepEqual(faults({ sites: [{ ...site, turns: { about: { ...up, x: 1 }, count: 2 } }] }), [["range", "sites.0.turns.about"]]);
    for (const count of [1, 2.5]) assert.deepEqual(faults({ sites: [{ ...site, turns: { about: up, count } }] }), [["range", "sites.0.turns.count"]]);

    const blown = (flow: IAutoMovieRigFlow): Partial<IAutoMovieRig> => ({ links: [{ ...root, flow }, ...others] });
    assert.ok(admit(blown({ drag: 0.4, lift: 0, settles: 1 })).success);
    for (const part of ["drag", "lift", "settles"] as const)
      assert.deepEqual(faults(blown({ [part]: -1 })), [["range", `links.0.flow.${part}`]]);

    const sum = (holds: string): Partial<IAutoMovieRig> => ({
      couplings: [{ type: "sum", id: "gear", terms: ["j1", "j2"].map((of) => ({ coordinate: { of }, factor: 1 })), range: { least: 0, most: 0 }, holds: { of: holds } }],
    });
    const [gear] = acceptStaged(admit(sum("j2"))).couplings;
    assert.ok(gear?.type === "sum" && gear.holds === gear.coordinates[1]);
    assert.deepEqual(faults(sum("j3")), [["reference", "couplings.0.holds"]]);
  });

  test("a cord, a sheet and a volume weigh what their size and density say", (): void => {
    const fixed = [{ link: "l0", points: Uint32Array.of(0) }];
    const matter = { material: "stuff", damping: 0.1, fixed };
    const cord: IAutoMovieRigLoose = {
      ...matter, type: "cord", id: "cord", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0,
      rest: Float64Array.of(0, 0, 0, 3, 4, 0, 3, 4, 2),
    };
    const sheet: IAutoMovieRigLoose = {
      ...matter, type: "sheet", id: "sheet", thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
      rest: Float64Array.of(0, 0, 0, 2, 0, 0, 2, 0, 3, 0, 0, 3), triangles: Uint32Array.of(0, 1, 2, 0, 2, 3),
    };
    const volume: IAutoMovieRigLoose = {
      ...matter, type: "volume", id: "volume", density: 600, stiffness: 1000, contraction: 0.4,
      rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1), tetrahedra: Uint32Array.of(0, 1, 2, 3),
    };
    const admit = (loose: readonly IAutoMovieRigLoose[], more: Partial<IAutoMovieRig> = {}) => {
      const rig: IAutoMovieRig = drawRig([-1, 0]);
      return AutoMovieKinematicsRigAdmission.admit({
        rig: {
          ...rig, materials: [{ id: "stuff" }], loose, ...more,
          links: rig.links.map((link) => ({ ...link, mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } } })),
        },
      });
    };
    const massOf = (...loose: readonly IAutoMovieRigLoose[]): number => acceptStaged(admit(loose)).mass ?? 0;
    // 7 m of cord, 6 m² of sheet and a sixth of a cubic metre, beside two links of 1 kg.
    assert.ok(Math.abs(massOf(cord) - 2 - 1.4) < 1e-12);
    assert.ok(Math.abs(massOf({ ...cord, closed: true }) - 2 - 0.2 * (7 + Math.sqrt(29))) < 1e-12);
    assert.ok(Math.abs(massOf(sheet) - 2 - 1.8) < 1e-12);
    assert.ok(Math.abs(massOf(volume) - 2 - 100) < 1e-12);

    const faults = (...loose: readonly IAutoMovieRigLoose[]) => refuseStaged(admit(loose)).map(({ kind, segments }) => [kind, segments.slice(2).join(".")]);
    assert.deepEqual(faults({ ...cord, density: 0 }), [["range", "density"]]);
    assert.deepEqual(faults({ ...cord, rest: Float64Array.of(0, 0, 0, 0, 0, 0) }), [["range", "rest"]]);
    assert.deepEqual(faults({ ...cord, yields: 0.2, breaks: 0.1 }), [["conflict", "yields"]]);
    assert.deepEqual(faults({ ...cord, material: "nothing" }), [["reference", "material"]]);
    assert.deepEqual(faults({ ...cord, fixed: [...fixed, { link: "l1", points: Uint32Array.of(0, 9) }] }), [["duplicate", "fixed.1.points.0"], ["range", "fixed.1.points.1"]]);
    assert.ok(admit([{ ...cord, fixed: [{ ...fixed[0]!, at: Float64Array.of(0, 1, 0) }] }]).success);
    assert.deepEqual(faults({ ...cord, fixed: [{ ...fixed[0]!, at: Float64Array.of(0, 1) }] }), [["range", "fixed.0.at"]]);
    assert.deepEqual(faults({ ...sheet, triangles: Uint32Array.of(0, 1, 4) }), [["range", "triangles.2"]]);
    assert.deepEqual(faults({ ...volume, tetrahedra: Uint32Array.of(0, 1, 2, 2) }), [["range", "tetrahedra"]]);
    const over = (id: string, below: string): IAutoMovieRigLoose => ({ ...sheet, id, over: [below] });
    assert.deepEqual(faults(over("one", "two"), over("two", "one")), [["cycle", "over"], ["cycle", "over"]]);

    // Even matter shears with a third to a half of its resistance to stretching, woven matter as it likes.
    for (const shear of [100 / 3, 50]) assert.ok(admit([{ ...sheet, shear }]).success);
    for (const shear of [33, 51]) assert.deepEqual(faults({ ...sheet, shear }), [["conflict", "shear"]]);
    const thread: Float64Array = Float64Array.of(1, 0, 0, 1, 0, 0);
    assert.ok(admit([{ ...sheet, shear: 1, thread }]).success);
    // What keeps every length keeps every angle, unless threads can turn against each other.
    assert.ok(admit([{ ...sheet, stretch: null, shear: null }]).success);
    for (const more of [{ stretch: null }, { shear: null }]) assert.deepEqual(faults({ ...sheet, ...more }), [["conflict", "shear"]]);
    for (const more of [{ stretch: null }, { shear: null }, { across: null }, { across: 20 }]) assert.ok(admit([{ ...sheet, ...more, thread }]).success);
    assert.deepEqual(faults({ ...sheet, across: 20 }), [["conflict", "across"]]);
    assert.deepEqual(faults({ ...sheet, across: 0, thread }), [["range", "across"]]);
    // Two flat triangles of 1.5 and 2 m², one turned over, sewn to the shape above.
    const flat: Float64Array = Float64Array.of(0, 0, 1, 0, 1, 3, 0, 0, 0, 2, 2, 0);
    assert.ok(Math.abs(massOf({ ...sheet, flat }) - 2 - 0.3 * 3.5) < 1e-12);
    assert.ok(admit([{ ...sheet, flat, thread }]).success);
    assert.deepEqual(faults({ ...sheet, flat: flat.slice(6) }), [["range", "flat"]]);
    assert.deepEqual(faults({ ...sheet, flat: Float64Array.of(0, 0, 1, 0, 2, 0, 0, 0, 0, 2, 2, 0) }), [["range", "flat"]]);
    assert.deepEqual(faults({ ...sheet, flat, thread: Float64Array.of(1, 0, 0, 0, 0.6, 0.8) }), [["range", "thread.5"]]);
    assert.ok(admit([{ ...cord, retardation: 0 }]).success);
    assert.deepEqual(faults({ ...cord, retardation: -0.1 }), [["range", "retardation"]]);
    // A run of other matter weighs by its own density, and has to be sound by itself.
    const panel = (...panels: NonNullable<Extract<IAutoMovieRigLoose, { type: "sheet" }>["panels"]>[number][]): IAutoMovieRigLoose => ({ ...sheet, panels });
    assert.ok(Math.abs(massOf(panel({ from: 1, count: 1, density: 0.9, thickness: 0.003, bend: 1 })) - 2 - 0.3 * 3 - 0.9 * 3) < 1e-12);
    assert.ok(admit([panel({ from: 0, count: 1, stretch: 300, shear: 120 }, { from: 1, count: 1 })]).success);
    assert.deepEqual(faults(panel({ from: 0, count: 2 }, { from: 1, count: 1 })), [["duplicate", "panels.1.from"]]);
    assert.deepEqual(faults(panel({ from: 2, count: 1 })), [["range", "panels.0.from"]]);
    for (const count of [0, 1.5, 2]) assert.deepEqual(faults(panel({ from: 1, count })), [["range", "panels.0.count"]]);
    assert.deepEqual(faults(panel({ from: 0, count: 1, density: 0 })), [["range", "panels.0.density"]]);
    assert.deepEqual(faults(panel({ from: 0, count: 1, stretch: 300 })), [["conflict", "panels.0.shear"]]);
    // A flat cord names the way out of its flat side for each piece, and never along the piece.
    const ribbon = (...out: number[]): IAutoMovieRigLoose => ({ ...cord, flat: { out: Float64Array.from(out), bend: 0.2 } });
    assert.ok(admit([ribbon(0, 0, 1, 1, 0, 0)]).success);
    assert.deepEqual(faults(ribbon(0, 0, 1)), [["range", "flat.out"]]);
    assert.deepEqual(faults(ribbon(0, 0, 1, 2, 0, 0)), [["range", "flat.out.3"]]);
    assert.deepEqual(faults(ribbon(0, 0, 1, 0, 0, -1)), [["range", "flat.out.3"]]);
    // Only what is closed, and whose outside is outside, holds a pressure.
    const closed: IAutoMovieRigLoose = { ...sheet, pressure: 200, rest: volume.rest, triangles: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3) };
    assert.ok(admit([closed]).success);
    assert.deepEqual(faults({ ...closed, triangles: closed.triangles.slice(3) }), [["conflict", "pressure"]]);
    assert.deepEqual(faults({ ...closed, triangles: closed.triangles.slice().reverse() }), [["conflict", "pressure"]]);

    const site = (first: number, second: number): Partial<IAutoMovieRig> => ({
      sites: [{ id: "knot", on: { type: "loose", id: "cord", points: [{ index: 0, weight: first }, { index: 2, weight: second }] }, surface: { type: "point" } }],
    });
    assert.ok(admit([cord], site(0.25, 0.75)).success);
    assert.deepEqual(refuseStaged(admit([cord], site(0.25, 0.7))).map(({ kind }) => kind), ["range"]);
  });

  test("a chain ends on loose matter at the link that all links share which hold it, with the place where the matter rests", (): void => {
    // The first link rests a quarter turn over, and two others branch from it 1 m further on.
    const rig: IAutoMovieRig = drawRig([-1, 0, 1, 1], (link) => ({ range: null, rest: link === 1 ? 90 : 0 }));
    type Fixed = Extract<IAutoMovieRigLoose, { type: "cord" }>["fixed"][number];
    const admit = (from: string, ...fixed: readonly Fixed[]): Admitted => AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...rig, materials: [{ id: "stuff" }],
        loose: [{
          type: "cord", id: "cord", material: "stuff", damping: 0.1, fixed, closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0,
          rest: Float64Array.of(0, 1, 1, 0, 1, 2, 0, 1, 3),
        }],
        sites: [{ id: "knot", on: { type: "loose", id: "cord", points: [{ index: 1, weight: 0.5 }, { index: 2, weight: 0.5 }] }, surface: { type: "point" } }],
        ends: [{ id: "tail", from, site: "knot", rest: { position: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
      },
    });
    const hold = (link: string, point: number, at?: readonly number[]): Fixed => ({ link, points: Uint32Array.of(point), ...(at && { at: Float64Array.from(at) }) });
    const agree = (fixed: readonly Fixed[], link: string, expected: readonly number[]): void => {
      const { links, sites, ends } = acceptStaged(admit("l0", ...fixed));
      const { carried, link: rigid } = sites[0]!;
      assert.ok(carried);
      assert.deepEqual([rigid, links[carried.link]!.id, ends.length, ends[0]!.links.length], [-1, link, 1, 0]);
      const { position, rotation } = carried.transform;
      [position.x, position.y, position.z].forEach((value, axis) => assert.ok(Math.abs(value - expected[axis]!) < 1e-12));
      // The axes of the root, seen from a link that is turned by a quarter about X.
      assert.ok(Math.abs(Math.abs(rotation.x - rotation.w) - Math.SQRT2) < 1e-12);
    };
    agree([hold("l2", 0), hold("l3", 2)], "l1", [0, 2.5, 0]);
    agree([hold("l2", 0)], "l2", [0, 1.5, 0]);
    // Held half a metre beside its rest shape at one of two points, the free point goes a quarter along.
    agree([hold("l2", 0, [0, 0, 0.5]), hold("l3", 2)], "l1", [0, 2.5, 0.125]);

    const faults = (answer: Admitted): readonly unknown[] => refuseStaged(answer).map(({ kind, segments }) => [kind, segments.join(".")]);
    assert.deepEqual(faults(admit("l0")), [["unsupported", "ends.0.site"]]);
    assert.deepEqual(faults(admit("l2", hold("l2", 0))), [["reference", "ends.0.from"]]);
  });

  test("a keypoint picture of any body stands on its links and sites, and draws its own points alone", (): void => {
    const picture = (joints: readonly [first: string, second: string]): IAutoMovieLandmarkSet => ({
      id: "two-points", label: "Two points",
      points: [
        { id: "first", source: [{ type: "joint", joint: joints[0], offset: { x: 0, y: 0.1, z: 0 }, weight: 1 }] },
        // As far beyond the first as the second lies before it.
        { id: "beyond", source: [{ type: "joint", joint: joints[0], weight: 2 }, { type: "joint", joint: joints[1], weight: -1 }], cover: 0 },
      ],
      layers: [[{ type: "line", from: "first", to: "beyond", width: 4, color: [1, 0.5, 0] }], [{ type: "disc", at: "beyond", radius: 4, color: [1, 1, 1] }]],
    });
    const admit = (rig: IAutoMovieRig, ...landmarks: readonly IAutoMovieLandmarkSet[]) => AutoMovieKinematicsRigAdmission.admit({ rig: { ...rig, landmarks } });
    const horse: IAutoMovieLandmarkSet = picture(["chest", "fore-left-hoof"]);
    for (const [rig, set] of [[EXCAVATOR_RIG, picture(["boom", "teeth"])], [FOUR_LEGGED_RIG, horse]] as const) {
      const admitted: IAutoMovieResolvedRig = acceptStaged(admit(rig, set));
      assert.deepEqual(admitted.rig.landmarks, [set]);
      assert.deepEqual({ ...admitted, rig, digest: "" }, { ...acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })), digest: "" });
    }
    const [first, beyond] = horse.points;
    assert.ok(first && beyond);
    const faults = (...sets: readonly IAutoMovieLandmarkSet[]) => refuseStaged(admit(FOUR_LEGGED_RIG, ...sets)).map(({ kind, segments }) => [kind, segments.slice(1).join(".")]);
    assert.deepEqual(faults(horse, horse), [["duplicate", "1.id"]]);
    assert.deepEqual(faults({ ...horse, points: [first, beyond, first] }), [["duplicate", "0.points.2.id"]]);
    assert.deepEqual(faults({ ...horse, points: [first, { ...beyond, source: beyond.source.slice(0, 1) }] }), [["range", "0.points.1.source"]]);
    assert.deepEqual(faults({ ...horse, points: [first, { ...beyond, cover: -0.01 }] }), [["range", "0.points.1.cover"]]);
    assert.deepEqual(faults({ ...horse, points: [first] }), [["reference", "0.layers.0.0.to"], ["reference", "0.layers.1.0.at"]]);
    assert.deepEqual(faults({ ...horse, height: 0, layers: [[{ type: "disc", at: "first", radius: 0, color: [0, 2, 0] }]] }), [
      ["range", "0.layers.0.0.radius"], ["range", "0.layers.0.0.color.1"], ["range", "0.height"],
    ]);
  });

  test("no name has a meaning", (): void => {
    for (const rig of [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, SIX_LEGGED_RIG, GROUND_RIG]) {
      const names: Map<string, string> = new Map();
      const rename = (value: unknown, key: string): unknown => {
        if (typeof value === "string") return ["type", "kind", "motion", "unit", "file"].includes(key) || ["x", "y", "twist"].includes(value) ? value : names.get(value) ?? names.set(value, `${names.size}-${value.length}`).get(value);
        if (Array.isArray(value)) return value.map((entry) => rename(entry, key));
        return typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value).map(([field, entry]) => [field, rename(entry, field)])) : value;
      };
      const numbers = (own: IAutoMovieRig): unknown => {
        const { links, coordinates, sites, shares, ends, carriers, symmetries, mass } = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: own }));
        return {
          links: links.map(({ parent, last, first, count, joint }) => [parent, last, first, count, joint]),
          coordinates: coordinates.map(({ link, least, most, rest }) => [link, least, most, rest]),
          sites: sites.map(({ link }) => link), shares, ends, carriers, symmetries, mass,
        };
      };
      assert.deepEqual(numbers(rename(rig, "") as IAutoMovieRig), numbers(rig));
    }
  });

  test("a ball keeps its rest inside of its border", (): void => {
    const [thigh, ...others] = TWO_LEGGED_RIG.joints ?? [];
    assert.ok(thigh?.motion.type === "ball");
    const { motion } = thigh;
    const rested = (x: number, y: number, side: IAutoMovieVector3 = motion.side) => AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...TWO_LEGGED_RIG,
        joints: [{ ...thigh, motion: { ...motion, side, x: { ...motion.x, range: { least: -30, most: 60 }, rest: x }, y: { ...motion.y, range: { least: -40, most: 20 }, rest: y } } }, ...others],
      },
    });
    // 36 and 12 are three and four fifths of their bounds, so together they reach the border.
    assert.ok(rested(36, 16).success);
    assert.ok(rested(-18, -32).success);
    assert.equal(refuseStaged(rested(37, 16)).length, 1);
    assert.equal(refuseStaged(rested(0, 0, { x: motion.side.x + 1e-3, y: motion.side.y + 1e-3, z: motion.side.z + 1e-3 })).length > 0, true);
  });

  test("a measured border around a pole bounds the rest in place of the ellipse", (): void => {
    const [thigh, ...others] = TWO_LEGGED_RIG.joints ?? [];
    assert.ok(thigh?.motion.type === "ball");
    const motion: IAutoMovieRigJointBall = { ...thigh.motion, axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 } };
    const faults = (border: IAutoMovieRigJointBall.IBorder, x: number, y: number): readonly string[] => {
      const answer = AutoMovieKinematicsRigAdmission.admit({
        rig: {
          ...TWO_LEGGED_RIG,
          joints: [{ ...thigh, motion: { ...motion, border, x: { rest: x, range: null }, y: { rest: y, range: null } } }, ...others],
        },
      });
      return answer.success ? [] : answer.errors.map(({ segments }) => segments.slice(3).join("."));
    };
    // About the hanging axis: 60 degrees toward a greater x, 30 the other way, so 45 to both sides.
    const around: IAutoMovieRigJointBall.IBorder = {
      pole: motion.axis, from: { x: 0, y: 0, z: 1 }, rows: [{ at: 0, most: 30 }, { at: 180, most: 60 }],
    };
    for (const [x, y] of [[0, 0], [60, 0], [-30, 0], [0, 45], [0, -45]] as const) assert.deepEqual(faults(around, x, y), []);
    for (const [x, y] of [[61, 0], [-31, 0], [0, 46], [0, -46]] as const) assert.deepEqual(faults(around, x, y), ["x.rest"]);
    // The border may lie far to one side of the zero of the ball, and needs no row at its azimuth.
    const [cosine, sine] = [Math.cos((80 * Math.PI) / 180), Math.sin((80 * Math.PI) / 180)];
    const aside = (most: number): IAutoMovieRigJointBall.IBorder => ({
      pole: { x: 0, y: -cosine, z: -sine }, from: { x: 1, y: 0, z: 0 }, rows: [{ at: 270, most }],
    });
    assert.deepEqual(faults(aside(82), 0, 0), []);
    assert.deepEqual(faults(aside(78), 0, 0), ["x.rest"]);
    assert.deepEqual(faults(aside(78), 160, 0), ["x.rest"]);
    assert.deepEqual(faults(aside(78), 157, 0), []);

    assert.deepEqual(faults({ ...around, pole: { x: 0, y: -2, z: 0 } }, 0, 0), ["border.pole"]);
    assert.deepEqual(faults({ ...around, from: { x: 0, y: -0.6, z: 0.8 } }, 0, 0), ["border.from"]);
    assert.deepEqual(faults({ ...around, rows: [] }, 0, 0), ["border.rows"]);
    assert.deepEqual(faults({ ...around, rows: [{ at: 90, most: 30 }, { at: 90, most: 30 }] }, 0, 0), ["border.rows.1.at"]);
    assert.deepEqual(faults({ ...around, rows: [{ at: 0, most: 0 }, { at: 360, most: 181 }] }, 0, 0), ["border.rows.0.most", "border.rows.1.at", "border.rows.1.most"]);
  });

  test("a fault takes the least away, and says what is read in its place", (): void => {
    const hinge = (freedom: Partial<IAutoMovieRigFreedom>): IAutoMovieRigFreedom => {
      const { errors, value } = mended(drawRig([-1, 0], () => freedom));
      assert.equal(errors.length, 1);
      const [joint] = value.rig.joints ?? [];
      assert.ok(joint?.motion.type === "axes" && joint.motion.axes[0]);
      return joint.motion.axes[0];
    };
    assert.equal(hinge({ rest: 50 }).rest, 40);
    assert.deepEqual(hinge({ range: { least: 40, most: -40 } }).range, { least: -40, most: 40 });
    assert.equal(hinge({ stiffness: -3 }).stiffness, 0);
    // No speed lies next to 0, and a strength below 0 is no strength of 0.
    assert.equal("speed" in hinge({ speed: 0 }), false);
    assert.equal("strength" in hinge({ strength: { raising: { most: -1 }, lowering: { most: 5 } } }), false);
    assert.equal("rangeBy" in hinge({ rangeBy: { coordinate: { of: "nothing" }, rows: [{ at: 0, least: 0, most: 0 }, { at: 1, least: 0, most: 0 }] } }), false);

    const rig: IAutoMovieRig = drawRig([-1, 0, 1]);
    const [first, second] = rig.joints ?? [];
    assert.ok(first && second && second.motion.type === "axes");
    const bent: IAutoMovieRigJoint = { ...second, motion: { type: "axes", axes: second.motion.axes.map((axis) => ({ ...axis, direction: { x: 0, y: 3, z: 4 } })) } };
    const straight = mended({ ...rig, joints: [first, bent] }).value.rig.joints?.[1];
    assert.ok(straight?.motion.type === "axes");
    assert.deepEqual(straight.motion.axes[0]?.direction, { x: 0, y: 3 * (1 / 5), z: 4 * (1 / 5) });

    // A joint without its parent begins at the root, and a second one of a name gets its own.
    assert.deepEqual(mended({ ...rig, joints: [first, { ...second, parent: "nothing" }] }).value.links.map(({ id, parent }) => [id, parent]), [["l0", -1], ["l1", 0], ["l2", 0]]);
    const twice = mended({ ...rig, joints: [first, { ...second, id: first.id }] });
    assert.deepEqual(twice.errors.map(({ kind }) => kind), ["duplicate"]);
    assert.deepEqual(twice.value.coordinates.map(({ of }) => of), ["j1", "j1-2"]);

    // Two solids of one unknown material share the one that is read for it.
    const [root, ...links] = rig.links;
    assert.ok(root);
    const solid = (id: string) => ({ kind: "sphere" as const, id, material: "amber", radius: 1, transform: first.frame });
    const covered = mended({ ...rig, links: [{ ...root, solids: [solid("one"), solid("two")] }, ...links] });
    assert.equal(covered.errors.length, 2);
    assert.deepEqual(covered.value.rig.materials, [{ id: "amber" }]);
    assert.equal(covered.value.rig.links[0]?.solids.length, 2);

    const parts = [1, 2].map((link) => ({ coordinate: { of: `j${link}` }, share: 0.25 * link }));
    assert.deepEqual(mended({ ...rig, shares: [{ id: "both", parts }] }).value.shares[0]?.shares, Float64Array.of(0.25 / 0.75, 0.5 / 0.75));
  });

  test("what hangs on a part that is left out names it as its cause", (): void => {
    const rig: IAutoMovieRig = {
      ...drawRig([-1, 0]), shares: [{ id: "alone", parts: [{ coordinate: { of: "j1" } }] }],
      couplings: [{ type: "sum", id: "held", terms: [{ coordinate: { of: "alone" }, factor: 1 }], range: { least: 0, most: 1 } }],
    };
    const { errors, value } = mended(rig);
    assert.deepEqual(errors.map(({ segments, causes = [] }) => [segments[0], causes.map((cause) => cause.segments[0])]), [["couplings", ["shares"]], ["shares", []]]);
    assert.deepEqual([value.couplings, value.shares], [[], []]);
  });

  test("a rig without a link gives no value", (): void => {
    const answer: Admitted = AutoMovieKinematicsRigAdmission.admit({ rig: { ...drawRig([-1]), links: [] } });
    assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]), [["missing", ["links"]]]);
    assert.equal(answer.value, null);
  });

  test("any single wrong value of a rig ends in a rig that is sound", (): void => {
    const isTag = (path: readonly (string | number)[]): boolean => {
      const field: string = `${path.at(-1)}`;
      return ["type", "kind", "unit", "location", "acoustic"].includes(field)
        || (field === "motion" && path.length > 3) || (field === "of" && path[2] === "parts" && path[0] === "symmetries");
    };
    for (const sound of [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, EXCAVATOR_RIG, SIX_LEGGED_RIG])
      for (const { path, wrong } of listWrongValues(sound, isTag)) {
        const answer: Admitted = AutoMovieKinematicsRigAdmission.admit({ rig: wrong });
        const name: string = `${sound.id}: ${path.join(".")}`;
        assert.ok(answer.value !== null, name);
        const again: Admitted = AutoMovieKinematicsRigAdmission.admit({ rig: answer.value.rig });
        assert.ok(again.success, name);
        assert.equal(again.value.digest, answer.value.digest, name);
        if (answer.success) assert.equal(answer.value.rig, wrong, name);
        else assert.ok(answer.value.links.length > 0, name);
      }
  });

  test("admits valid cord guides and rejects or mends faulty guide links, radii, directions and drives (#8853)", (): void => {
    const base = drawRig([-1, 0]);
    const soundCord: IAutoMovieRigLoose = {
      type: "cord",
      id: "belt",
      closed: false,
      rest: Float64Array.of(-1, 0, 0.18, 0, 0, 0.2, 1, 0, 0.18),
      begin: Float64Array.of(-1, 0, 0.18, 0, 0, 0.2, 1, 0, 0.18),
      fixed: [{ link: "l0", points: Uint32Array.of(0, 2) }],
      material: "rubber",
      radius: 0.002,
      density: 0.05,
      stretch: 250,
      bend: 0,
      twist: 0.001,
      damping: 0.1,
      guides: [
        {
          link: "l1",
          center: { x: 0, y: 0, z: 0 },
          radius: 0.2,
          axis: { x: 0, y: 1, z: 0 },
          side: { x: 0, y: 0, z: 1 },
          drive: { friction: 0.4, sliding: 0.3 },
        },
        {
          link: "l1",
          center: { x: 0.1, y: 0, z: 0 },
          radius: 0.15,
          axis: null,
          side: null,
        },
      ],
    };
    const soundRig: IAutoMovieRig = {
      ...base,
      materials: [{ id: "rubber" }],
      loose: [soundCord],
    };
    const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: soundRig }));
    assert.equal(admitted.rig.loose?.length, 1);

    const checkFault = (
      cordPatch: Partial<Extract<IAutoMovieRigLoose, { readonly type: "cord" }>>,
      expectedPath: readonly (string | number)[],
    ): void => {
      const result = mended({
        ...soundRig,
        loose: [{ ...soundCord, ...cordPatch }],
      });
      assert.ok(
        result.errors.some((err) => JSON.stringify(err.segments) === JSON.stringify(expectedPath)),
        `Expected error at ${expectedPath.join(".")}, got ${JSON.stringify(result.errors.map((e) => e.segments))}`,
      );
      const again = AutoMovieKinematicsRigAdmission.admit({ rig: result.value.rig });
      assert.ok(again.success);
    };

    checkFault(
      { guides: [{ ...soundCord.guides![0]!, link: "missing-link" }] },
      ["loose", 0, "guides", 0, "link"],
    );
    checkFault(
      { guides: [{ ...soundCord.guides![0]!, radius: 0.002 }] },
      ["loose", 0, "guides", 0, "radius"],
    );
    checkFault(
      {
        flat: { out: Float64Array.of(0, 0, 1, 0, 0, 1), thickness: 0.01, bend: 0 },
        guides: [{ ...soundCord.guides![0]!, radius: 0.005 }],
      },
      ["loose", 0, "guides", 0, "radius"],
    );
    checkFault(
      { guides: [{ ...soundCord.guides![0]!, axis: { x: 0, y: 2, z: 0 } }] },
      ["loose", 0, "guides", 0, "axis"],
    );
    checkFault(
      { guides: [{ ...soundCord.guides![0]!, side: { x: 0, y: 0, z: 0 } }] },
      ["loose", 0, "guides", 0, "side"],
    );
    checkFault(
      { guides: [{ ...soundCord.guides![0]!, drive: { friction: -0.1 } }] },
      ["loose", 0, "guides", 0, "drive", "friction"],
    );
    checkFault(
      { guides: [{ ...soundCord.guides![0]!, drive: { friction: 0.2, sliding: 0.3 } }] },
      ["loose", 0, "guides", 0, "drive", "sliding"],
    );
    checkFault(
      { guides: [{ ...soundCord.guides![0]!, center: { x: Number.NaN, y: 0, z: 0 } }] },
      ["loose", 0, "guides", 0, "center", "x"],
    );
  });
});
