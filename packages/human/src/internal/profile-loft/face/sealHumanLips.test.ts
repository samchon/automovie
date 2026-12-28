import assert from "node:assert/strict";
import { AutoMovieGeometrySceneGraphOperations, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { moveHumanFaceSkin } from "../../face-motion/moveHumanFaceSkin";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_LINING_OWNERS } from "../../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanMouthTargetInput } from "../../skin-rig/IHumanMouthTargetInput";
import { deriveHumanJawRig } from "../../skin-rig/deriveHumanJawRig";
import { humanSurfaceOwners } from "../../skin-rig/humanSurfaceOwners";
import { prepareHumanLipContact } from "../../skin-rig/prepareHumanLipContact";
import { prepareHumanLipOpening } from "../../skin-rig/prepareHumanLipOpening";
import { prepareHumanLipSeal } from "../../skin-rig/prepareHumanLipSeal";
import { prepareHumanMouthTargets } from "../../skin-rig/prepareHumanMouthTargets";
import { prepareHumanOralTransfer } from "../../skin-rig/prepareHumanOralTransfer";
import { readHumanMouthRimSides } from "../../skin-rig/readHumanMouthRimSides";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { settleHumanOpenings } from "../../skin-rig/settleHumanOpenings";
import { splitHumanOpeningRim } from "../../skin-rig/splitHumanOpeningRim";
import { traceHumanOpeningRim } from "../../skin-rig/traceHumanOpeningRim";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { meshHumanSurface } from "../meshHumanSurface";
import { drawHumanFace } from "./drawHumanFace";
import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import type { IHumanMouth } from "./IHumanMouth";
import { sealHumanLips } from "./sealHumanLips";

/** A mouth 50 mm wide on a straight line 1.5 m up and 0.14 m ahead. */
const MOUTH: Pick<IHumanMouth, "half" | "middle" | "contact" | "slit"> = {
  half: 25,
  middle: (): number => 1500,
  contact: (): readonly [number, number] => [1500, 140],
  slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
};

/** Height over the line, in millimetres, of a point that stood `off` over it, `behind` it and `side` of the midline. */
function sealed(off: number, behind: number = 0, side: number = 0, mouth: typeof MOUTH = MOUTH): number {
  const positions: Float64Array = Float64Array.from([(140 - behind) / 1000, (1500 + off) / 1000, side / 1000]);
  sealHumanLips(mouth as IHumanMouth, positions);
  return 1000 * positions[1]! - 1500;
}

describe("sealHumanLips", () => {
  test.each([8, 16])("Prepare lip rims on demand and skip depth reads on stationary sealed points — leaves %i points on the seal in place without reading contact depth", (count) => {
    const work = { width: 0, contact: 0, behind: 0 };
    const mouth = {
      ...MOUTH,
      get half() {
        ++work.width;
        return MOUTH.half;
      },
      contact: (side: number) => {
        ++work.contact;
        return MOUTH.contact(side);
      },
      slit: {
        ...MOUTH.slit,
        behind: (side: number) => {
          ++work.behind;
          return MOUTH.slit.behind(side);
        },
      },
    };
    const line = Float64Array.from(Array.from({ length: count }, (_, i) => [0.14, 1.5, i / 1000]).flat());
    const before = line.slice();
    sealHumanLips(mouth as IHumanMouth, line);
    assert.deepEqual(line, before);
    const idle = { ...work };
    line[1] = 1.5009;
    sealHumanLips(mouth as IHumanMouth, line);
    assert.equal(1000 * line[1]! - 1500, sealed(0.9));
    assert.deepEqual({ idle, work }, {
      idle: { width: 1, contact: 0, behind: 0 },
      work: { width: 2, contact: 1, behind: 1 },
    });
  });

  test("a curved seal holds its clearance on shared intervals and crosses on staggered ones", () => {
    const middle = (side: number): number => {
      const z: number = MOUTH.half * side;
      return 1500 + 0.03 * z * z / 2;
    };
    const mouth = {
      ...MOUTH, middle,
      contact: (side: number): readonly [number, number] => [middle(side), 140],
    };
    const wall = (sign: number, stations: number[]): number[] => {
      const points = Float64Array.from(stations.flatMap((z) =>
        [0.14, (middle(Math.abs(z) / MOUTH.half) + sign * MOUTH.slit.cut) / 1000, z / 1000]));
      sealHumanLips(mouth as IHumanMouth, points);
      return stations.map((_, i) => 1000 * points[3 * i + 1]!);
    };
    const stations = [-1, -0.5, 0, 0.5, 1];
    const upper = wall(1, stations);
    const lower = wall(-1, stations);
    // Each difference is linear on a common interval. Its extrema
    // occur at the ends even when the construction curve bends.
    for (let i = 0; i < stations.length; ++i)
      assert.ok(Math.abs(upper[i]! - lower[i]! - 0.001) < 1e-9);
    // Negative control: removing alternate vertices leaves a chord
    // 0.03 / 8 mm above the curve. The sign reverses at the next knot.
    const atZero = upper[2]! - (lower[1]! + lower[3]!) / 2;
    const atHalf = (upper[2]! + upper[4]!) / 2 - lower[3]!;
    assert.ok(Math.abs(atZero - (0.001 - 0.03 / 8)) < 1e-9);
    assert.ok(Math.abs(atHalf - (0.001 + 0.03 / 8)) < 1e-9);
  });

  test("brings both walls of the slit onto one line, each on its own side of it", () => {
    for (const side of [-15, 0, 15]) for (const behind of [-5, 0, 1.8, 3.6]) {
      const [upper, lower]: [number, number] = [sealed(0.9, behind, side), sealed(-0.9, behind, side)];
      assert.ok(upper > 0 && upper < 0.01, `upper ${upper}`);
      assert.ok(Math.abs(upper + lower) < 1e-9);
    }
  });

  test("the round edges of the slit close with its walls, up to its ends", () => {
    // The mesh rounds the edge at which a wall goes over into the front of the lip. A row of its points that stays
    // behind stands along the line as teeth, and an end that stays open turns the corner of the mouth down in a hook.
    for (const side of [0, 12, 20, 23]) for (const off of [0.9, 1.1, 1.25]) {
      const left: number = sealed(off, 0, side);
      assert.ok(left > 0 && left < 0.01, JSON.stringify({ side, off, left }));
    }
    // Past the slit the skin of the corner stays as it is.
    assert.ok(sealed(0.9, 0, 24.9) > 0.85);
  });

  test("each sealed wall releases smoothly across the skin from the slit end to the corner", () => {
    // The seal keeps the two walls 0.001 mm apart. Each side must
    // stay within its own half of this clearance.
    const clearance = 0.001 / 2;
    for (const count of [16, 32]) for (const side of [-1, 1]) for (const off of [0.9, 1.25]) {
      const start = MOUTH.half * HUMAN_LIP_SLIT_END;
      const width = MOUTH.half - start;
      const first = sealed(off, 0, side * start);
      assert.ok(first > 0 && first < 0.01);
      let previous = first;
      for (let i = 1; i <= count; ++i) {
        const z = side * (start + width * i / count);
        const now = sealed(off, 0, z);
        // The steepest slope of a cubic with level ends is 3/2
        // of the mean. A second pinch makes a local hook.
        assert.ok(now >= previous && now - previous <= 1.5 * (off - first) / count,
          JSON.stringify({ z, off, previous, now }));
        assert.ok(Math.abs(now + sealed(-off, 0, z)) < clearance);
        previous = now;
      }
      assert.ok(Math.abs(previous - off) < clearance);
    }
  });

  test("keeps points that stood within the slit on their own sides", () => {
    for (const off of [0.1, 0.3, 0.6]) {
      assert.ok(sealed(off) > 0, `${off}`);
      assert.ok(Math.abs(sealed(off) + sealed(-off)) < 1e-9);
    }
  });

  test("keeps the order of the skin over the line and all skin far from it", () => {
    let last: number = -Infinity;
    for (let off: number = 0.9; off < 5; off += 0.1) {
      const now: number = sealed(off);
      assert.ok(now > last, `${off}`);
      last = now;
    }
    for (const off of [-3, 3, 8]) assert.ok(Math.abs(sealed(off) - off) < 1e-9);
  });

  test("leaves the lips parted before the teeth and the cheek beside the mouth", () => {
    assert.ok(Math.abs(sealed(1.4, 7) - 1.4) < 1e-9);
    assert.ok(Math.abs(sealed(0.9, 0, 25.1) - 0.9) < 1e-9);
  });

  test("asks for the depth of the lips only close to their line", () => {
    let asked: number = 0;
    const counted: typeof MOUTH = { ...MOUTH, contact: (side) => (++asked, MOUTH.contact(side)) };
    sealed(0.5, 0, 0, counted);
    assert.ok(asked > 0);
    asked = 0;
    for (const [off, side] of [[100, 0], [-100, 10], [-300, -5], [0.5, 40]] as const) sealed(off, 0, side, counted);
    assert.equal(asked, 0);
  });
});

test.each(["averageWoman", "averageMan"] as const)("the measured slit of %s keeps its winding and seals through articulation", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const face = drawHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  // Isolate the skin and its cutter from the head, lining, jaw and
  // motion filters. Keep the same cut radius and symmetry plane.
  const cut = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["lips", "lipSlit"]))!;
  const { positions, indices, normals, parts, owners, notes, charts } = meshHumanSurface(cut, face.sketches);
  const { mouth } = face;
  const sealed = positions.slice();
  sealHumanLips(mouth, sealed);
  const point = (array: Float64Array, v: number): AutoMovieVector3Tuple => [
    array[3 * v]!, array[3 * v + 1]!, array[3 * v + 2]!,
  ];
  const normal = ([a, b, c]: AutoMovieVector3Tuple[]) => V.cross(V.sub(b!, a!), V.sub(c!, a!));
  let moved = 0;
  let raw = 0;
  const folds = [];
  for (let i = 0; i < indices.length; i += 3) {
    const ids = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (!ids.some((v) => positions[3 * v + 1] !== sealed[3 * v + 1])) continue;
    const original = ids.map((v) => point(positions, v));
    const centre = V.combine(original.map((p) => [1 / 3, p]));
    const side = Math.abs(1000 * centre[2]) / mouth.half;
    if (side > 1 || mouth.contact(side)[1] - centre[0] * 1000 > mouth.slit.behind(side) * mouth.slit.open.from) continue;
    ++moved;
    const rest = normal(original);
    if (V.dot(rest, V.combine(ids.map((v) => [1, point(normals, v)]))) <= 0) ++raw;
    const chord = normal(ids.map((v) => point(sealed, v)));
    // Transport a shrinking triangle about the centroid through the
    // same seal. Unlike the normal at rest it turns with the tangent.
    const compare = (scale: number) => {
      const tiny = Float64Array.from(original.flatMap((p) => V.add(centre, V.scale(V.sub(p, centre), scale))));
      sealHumanLips(mouth, tiny);
      const tangent = normal([0, 1, 2].map((v) => point(tiny, v)));
      return V.dot(tangent, chord) / (V.norm(tangent) * V.norm(chord));
    };
    const dot = compare(1 / 64);
    if (!(dot > 0)) folds.push({
      dot, finer: compare(1 / 128), ids, parts: ids.map((v) => parts[owners[v]!]),
      centre: V.scale(centre, 1000), side, twiceArea: V.norm(chord) * 1e6,
      before: original.map((p) => V.scale(p, 1000)),
      after: ids.map((v) => V.scale(point(sealed, v), 1000)),
    });
  }
  const issues = notes.filter(({ node, contract }) =>
    contract !== "every part in the skin" || node === "lips" || node === "lipSlit");
  assert.ok(moved > 0 && !raw && !folds.length && !issues.length, JSON.stringify({
    moved, raw, issues, folded: folds.length, onOuter: folds.filter((f) => f.parts.every((p) => p === "lips")).length,
    atCorner: folds.filter((f) => f.side > HUMAN_LIP_SLIT_END).length, first: folds.slice(0, 3),
  }));

  // Hold the skeleton fixed to isolate the curve of the free edges.
  // A correct lining and a well-wound cut must still meet as polylines
  // after the opening and the closing correctives have both been applied.
  const { mouth: anatomy, faceLandmarks } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition);
  const labels = humanSurfaceOwners(parts);
  const coordinates = settleHumanOpenings({
    positions: sealed, indices, owners: labels,
    coordinates: Float64Array.from({ length: sealed.length }, (_, i) =>
      i % 3 === 0 ? owners[i / 3]! : charts[2 * Math.floor(i / 3) + i % 3 - 1]!),
  }, [[...HUMAN_MOUTH_LINING_OWNERS]]);
  const faults: IAutoMovieConstructionDiagnostic[] = [];
  const sides = readHumanMouthRimSides(indices, coordinates, labels, sealed, faults);
  assert.equal(faults.length, 0, JSON.stringify(faults));
  const seal = prepareHumanLipSeal({
    positions: sealed, indices, rimSides: sides, lining: new Uint8Array(sides.length),
    upper: { red: anatomy.upper / 1000, reach: (anatomy.subnasale - anatomy.stomion) / 1000 },
    lower: { red: anatomy.lower / 1000, reach: (anatomy.stomion - anatomy.menton[1]) / 1000 },
  });
  assert.ok(seal);
  const rig = deriveHumanJawRig(anatomy, identity);
  const open = rig.channels.find((ch) => ch.channel === "jawOpen")!;
  const contact = prepareHumanLipContact(sealed, sides, anatomy);
  const apply = prepareHumanLipOpening(anatomy, sides, contact, sealed, new Uint8Array(sides.length), () => {}, rig.pivot)(
    open, rig.flexionLimit,
  );
  const opening = new Float64Array(sealed.length);
  for (let v = 0; v < sides.length; ++v) {
    const p = point(sealed, v);
    apply(v, p, p, opening);
  }
  const shape: IHumanMouthTargetInput["shape"] = (shift, ids) => ({
    indices: [...ids], normals: new Array<number>(3 * ids.length).fill(0),
    positions: ids.flatMap((v) => [shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!]),
  });
  const pose = (active: readonly (readonly [IAutoMovieMeshMorphTarget, number])[]) => {
    const skin = sealed.slice();
    for (const [target, w] of active)
      target.indices!.forEach((v, i) => {
        for (let j = 0; j < 3; ++j) skin[3 * v + j]! += w * target.positions[3 * i + j]!;
      });
    return skin;
  };
  const through = opening.slice();
  const transfer = prepareHumanOralTransfer({
    positions: sealed, indices, mouth: anatomy, lining: new Uint8Array(sides.length),
    attached: new Uint8Array(sides.length), pivot: rig.pivot, jawWeights: new Float64Array(sides.length),
    opening,
  });
  assert.ok(transfer);
  transfer.apply(through);
  const vertices = Int32Array.from([...seal.edges].sort((a, b) => a - b));
  const rolls = moveHumanFaceSkin({
    region: {
      vertices, lips: Int8Array.from(vertices, (v) => sides[v]!), lipSides: sides,
      lining: [], head: new Float64Array(vertices.length).fill(1),
    },
    positions: sealed, stations: faceLandmarks, mobility: new Float64Array(vertices.length).fill(1),
    accuracy: HUMAN_SKIN_ACCURACY,
  }, faults).filter((target) => target.name.startsWith("mouthRoll")).map((target) => ({
    ...target, normals: new Array<number>(target.positions.length).fill(0),
  }));
  assert.equal(rolls.length, 2);
  assert.deepEqual(faults.filter(({ node }) => node.startsWith("mouthRoll")), []);
  // The actual boundary may turn back between consecutive vertices.
  // Walk the mesh as well as the two laterally ordered material curves.
  const links = traceHumanOpeningRim(indices, (v) => !HUMAN_MOUTH_LINING_OWNERS.has(labels[coordinates[3 * v]!]!));
  const paths = splitHumanOpeningRim(sealed, links, [...links.keys()]);
  assert.ok(paths);
  assert.deepEqual(new Set(paths.flat()), new Set(seal.edges));
  const upper = seal.edges.filter((v) => sides[v] === 1);
  const lower = seal.edges.filter((v) => sides[v] === -1);
  // Both paths include the shared corners, which belong to the upper rim.
  lower.unshift(upper[0]!);
  lower.push(upper.at(-1)!);
  assert.ok(upper.length > 2 && lower.length > 2);
  const limit = 2 * HUMAN_MOUTH_CLOSED / 1000;
  // Independently check every point against the opposite polyline in 3D,
  // including points on segments that double back in the lateral direction.
  function misses(posed: Float64Array, from: number[], to: number[]) {
    const points = to.map((v) => point(posed, v));
    const segments = points.slice(1).map((b, i) => {
      const a = points[i]!;
      const ab = V.sub(b, a);
      return { a, ab, squared: V.dot(ab, ab), low: Math.min(a[2], b[2]), high: Math.max(a[2], b[2]) };
    });
    return from.filter((v) => {
      const p = point(posed, v);
      return !segments.some(({ a, ab, squared, low, high }) => {
        if (p[2] + limit < low || p[2] - limit > high) return false;
        const ap = V.sub(p, a);
        const t = squared ? Math.min(1, Math.max(0, V.dot(ap, ab) / squared)) : 0;
        return V.norm(V.sub(ap, V.scale(ab, t))) <= limit;
      });
    });
  }

  // Separate lateral travel from the same jaw motion with height
  // and depth alone. Include both raw and transferred tissue paths.
  const fixed = through.map((d, i) => i % 3 === 2 ? 0 : d);
  // The comparison is meaningful only if the transferred rim travels
  // laterally and the applied expressions actually move this mouth.
  assert.ok(seal.edges.some((v) => through[3 * v + 2] !== 0));
  for (const roll of rolls) assert.ok(roll.positions.some((shift) => shift !== 0), roll.name);
  const failures = [];
  for (const [mode, displacement] of Object.entries({ opening, through, fixed })) {
    const corrective = { name: "jaw_open_corrective", ...shape(displacement, seal.edges) };
    const targets = prepareHumanMouthTargets({
      seal, accuracy: HUMAN_SKIN_ACCURACY, positions: sealed, shape, face: rolls,
      jaw: {
        full: open.flexion, limit: rig.flexionLimit, corrective,
        pose: (_, active) => ({
          skin: pose(active),
          turnBack: (_, delta, result) => {
            for (let k = 0; k < 3; ++k) result[k] = delta[k]!;
          },
        }),
      },
    });
    const prepared = targets.map((target) => ({
      target,
      factors: target.weight?.factors.map(({ coordinate, curve }) => ({
        name: coordinate.of,
        evaluate: AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve),
      })),
    }));
    for (const pp of [false, true]) for (const drive of [0, 0.13, 0.5, 1, rig.flexionLimit / open.flexion]) {
      const weights: Record<string, number> = {
        mouthRollUpper: pp ? 0.6 : 0, mouthRollLower: pp ? 0.22 : 0,
        mouthClose: 1, jaw: drive * open.flexion,
      };
      const active = prepared.map(({ target, factors }) => [
        target,
        factors?.reduce((w, f) => w * f.evaluate(weights[f.name]!), 1) ?? weights[target.name]!,
      ] as const);
      assert.ok(active.every(([, weight]) => Number.isFinite(weight)));
      const posed = pose([[corrective, drive], ...active]);
      const unsealed = [...misses(posed, upper, lower), ...misses(posed, lower, upper)];
      const rim = [...misses(posed, paths[0], paths[1]), ...misses(posed, paths[1], paths[0])];
      if (unsealed.length || rim.length) failures.push({ mode, pp, drive, unsealed, rim });
    }
  }
  assert.deepEqual(failures, []);
});
