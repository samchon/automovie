import type {
  IAutoMovieMotionAudit,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { createNativePhysicalGeometryQueries } from "../physical-geometry/createNativePhysicalGeometryQueries";
import { preparePhysicalGeometryContact } from "../physical-geometry/preparePhysicalGeometryContact";
import { preparePhysicalGeometryShape } from "../physical-geometry/preparePhysicalGeometryShape";
import type { IMotionAuditOverlapPiece } from "./IMotionAuditOverlapPiece";
import { prepareMotionAuditOverlaps } from "./prepareMotionAuditOverlaps";

type Finding = IAutoMovieMotionAudit.IFinding;
type Pose = IAutoMovieRigidTransform;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A 0.1 m ball about its bone. */
function ball(index: number): IAutoMoviePhysicalShapeSphere {
  return {
    id: `s${index}`,
    kind: "sphere",
    material: "solid",
    radius: 0.1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
  };
}

/**
 * `bodies` owners of `each` balls, every owner's tolerance read counted, the
 * second owner's balls compressible by 0.01 m.
 */
function scene(bodies: number, each: number): {
  pieces: IMotionAuditOverlapPiece[];
  reads: () => number;
} {
  let reads: number = 0;
  const owners = Array.from({ length: bodies }, (_, k: number) => ({
    id: `body${k}`,
    get overlapTolerance(): number {
      ++reads;
      return 0.01 * (k + 1);
    },
  }));
  const pieces: IMotionAuditOverlapPiece[] = owners.flatMap((owner, k: number) =>
    Array.from({ length: each }, (_, slot: number): IMotionAuditOverlapPiece => ({
      owner,
      bone: `bone${slot}`,
      shape: ball(k * each + slot),
      compression: k === 1 ? 0.01 : 0,
    })),
  );
  return { pieces, reads: () => reads };
}

/** Each owner's balls in a row along x, owners `gap` metres apart along z. */
function poses(bodies: number, each: number, gap: number, shift: number): Pose[] {
  return Array.from({ length: bodies * each }, (_, index: number): Pose => {
    const owner: number = Math.floor(index / each);
    const slot: number = index % each;
    return {
      position: { x: 0.12 * slot + 0.05 * owner * shift, y: 0.03 * (slot % 2), z: gap * owner },
      rotation: IDENTITY,
    };
  });
}

/** An exemption that reads only its arguments. */
function allowed(a: string, boneA: string, b: string, boneB: string): boolean {
  return a === "body0" && b === "body2" && boneA === "bone1" && boneB === "bone1";
}

/** The plain double loop over every inter-body pair, ascending. */
function reference(pieces: readonly IMotionAuditOverlapPiece[], at: readonly Pose[], t: number): Finding[] {
  const geometry = createNativePhysicalGeometryQueries();
  const shapes = pieces.map(({ owner, bone, shape }) =>
    preparePhysicalGeometryShape(geometry, { body: owner.id, bone, shape }),
  );
  const found: Finding[] = [];
  for (let i: number = 0; i < pieces.length; ++i)
    for (let j: number = i + 1; j < pieces.length; ++j) {
      const a = pieces[i]!;
      const b = pieces[j]!;
      if (a.owner.id === b.owner.id || allowed(a.owner.id, a.bone, b.owner.id, b.bone)) continue;
      const receipt = preparePhysicalGeometryContact(geometry, shapes[i]!, shapes[j]!)(at[i]!, at[j]!, t);
      const limit: number = Math.min(a.owner.overlapTolerance, b.owner.overlapTolerance);
      if (receipt && -receipt.separation - a.compression - b.compression > limit)
        found.push({
          time: t,
          body: a.owner.id,
          label: `${a.bone}/${b.owner.id}/${b.bone}`,
          kind: "overlap",
          actual: -receipt.separation - a.compression - b.compression,
          limit,
        });
    }
  return found;
}

describe("prepareMotionAuditOverlaps", () => {
  it("finds every overlap of the plain pair loop bit for bit and in its order", () => {
    const { pieces } = scene(3, 5);
    const check = prepareMotionAuditOverlaps(createNativePhysicalGeometryQueries(), pieces, allowed);
    let overlapping: number = 0;
    // The owners close in along z and slide along x, so pairs meet and part.
    for (const [frame, gap] of [0.3, 0.15, 0.08, 0.02, 0].entries()) {
      const at: Pose[] = poses(3, 5, gap, frame);
      const t: number = frame / 24;
      const found: Finding[] = [];
      check(at, t, found);
      assert.deepStrictEqual(found, reference(pieces, at, t));
      overlapping += found.length;
    }
    assert.ok(overlapping > 0);
  });

  it("asks no exemption and reads no tolerance for bodies whose boxes stay apart, however many pieces", () => {
    for (const each of [4, 16]) {
      const { pieces, reads } = scene(4, each);
      let asked: number = 0;
      const check = prepareMotionAuditOverlaps(
        createNativePhysicalGeometryQueries(),
        pieces,
        (a: string, boneA: string, b: string, boneB: string): boolean => {
          ++asked;
          return allowed(a, boneA, b, boneB);
        },
      );
      const found: Finding[] = [];
      check(poses(4, each, 2, 0), 0, found);
      assert.deepStrictEqual([asked, reads(), found], [0, 0, []], `${each} balls a body`);
    }
  });

  it("asks one exemption and reads two tolerances per meeting pair it does not exempt", () => {
    const { pieces, reads } = scene(2, 3);
    let asked: number = 0;
    const check = prepareMotionAuditOverlaps(createNativePhysicalGeometryQueries(), pieces, () => {
      ++asked;
      return false;
    });
    // Two rows of three balls 0.12 m apart, the rows 0.05 m apart along z:
    // each ball meets the other row's ball at its slot and its neighbours'.
    check(poses(2, 3, 0.05, 0), 0, []);
    assert.deepStrictEqual([asked, reads()], [7, 14]);
  });

  it("prepares nothing and finds nothing when one body owns every piece", () => {
    const { pieces, reads } = scene(1, 4);
    let asked: number = 0;
    const check = prepareMotionAuditOverlaps(createNativePhysicalGeometryQueries(), pieces, () => {
      ++asked;
      return false;
    });
    const found: Finding[] = [];
    check(poses(1, 4, 0, 0), 0, found);
    assert.deepStrictEqual([asked, reads(), found], [0, 0, []]);
  });
});
