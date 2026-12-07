import { AutoMovieEngineGeometry as Geometry } from "@automovie/engine";
import type {
  IAutoMovieFitSubdivisionDomain,
  IAutoMovieFitSubdivisionRegions,
  IAutoMovieSubdivisionCage,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit.ts";

describe("subdivision cage and topology admission", () => {
  test("assigns corner owners and UVs without borrowing authored buffers", () => {
    const cage = strip();
    const level = Geometry.admitSubdivisionCage(cage);
    assert.notEqual(level.positions, cage.positions);
    assert.deepEqual(level.positions, cage.positions);
    assert.deepEqual(level.parameterFaces, [0, 0, 0, 0, 1, 1, 1, 1]);
    assert.deepEqual(level.parameterCorners, Array(8).fill(-1));
    assert.deepEqual(level.parameterU, [0, 1, 1, 0, 0, 1, 1, 0]);
    assert.deepEqual(level.parameterV, [0, 0, 1, 1, 0, 0, 1, 1]);
    assert.deepEqual([level.uvs, level.cornerUvs, level.cage], [null, null, true]);
    const triangle = Geometry.admitSubdivisionCage({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], faces: [[0, 1, 2]] });
    assert.deepEqual(triangle.parameterCorners, [0, 1, 2]);
    const uvs = [0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1];
    const prepared = Geometry.admitSubdivisionCage({
      ...cage, uvs, uvFaces: cage.faces, creases: [{ from: 4, to: 1, sharpness: 2 }],
    });
    assert.equal(prepared.topology.edgeSharpness[1], 2);
    assert.deepEqual([prepared.uvs, prepared.cornerUvs], [uvs, cage.faces.flat()]);
  });

  test("refuses malformed cage positions, indices, creases and UV ownership", () => {
    const cage = strip();
    const uvs = [0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1];
    for (const [patch, reason] of [
      [{ positions: [] }, /positions must hold x, y, z/],
      [{ faces: [] }, /needs at least one face/],
      [{ faces: [[0, 1]] }, /face 0 needs at least three corners/],
      [{ faces: [[0, 1, 6]] }, /corner 2 must index a cage vertex/],
      [{ faces: [[0, 1, 1]] }, /face 0 repeats vertex 1/],
      [{ creases: [{ from: 0, to: 0, sharpness: 1 }] }, /must join two cage vertices/],
      [{ creases: [{ from: 1, to: 4, sharpness: 11 }] }, /sharpness must be from 0 to 10/],
      [{ creases: [{ from: 0, to: 2, sharpness: 1 }] }, /names no cage edge/],
      [{ creases: [{ from: 1, to: 4, sharpness: 1 }, { from: 4, to: 1, sharpness: 2 }] }, /crease 1 repeats edge/],
      [{ uvs }, /uvs and uvFaces must be given together/],
      [{ uvs: [0, 0, 1], uvFaces: cage.faces }, /uvs must hold u, v pairs/],
      [{ uvs, uvFaces: [[0, 1, 4], [1, 2, 5, 4]] }, /must name one UV per corner/],
      [{ uvs, uvFaces: [[0, 1, 4, 6], [1, 2, 5, 4]] }, /must index a cage UV/],
      [{ uvs, uvFaces: [[0, 1, 4, 3], [1, 2, 5, 1]] }, /uv 1 is used by vertices 1 and 4/],
      [{ uvs: [...uvs, 9, 9], uvFaces: cage.faces }, /uv 6 is used by no face corner/],
    ] satisfies [Partial<IAutoMovieSubdivisionCage>, RegExp][])
      assert.throws(() => Geometry.admitSubdivisionCage({ ...cage, ...patch }), reason);
  });

  test("joins opposite shared edges and rejects nonmanifold edge and fan topology", () => {
    const topology = build(6, strip().faces);
    assert.deepEqual(topology.edgeVertices, [0, 1, 1, 4, 4, 3, 3, 0, 1, 2, 2, 5, 5, 4]);
    assert.deepEqual(topology.edgeCorners, [0, -1, 1, 7, 2, -1, 3, -1, 4, -1, 5, -1, 6, -1]);
    assert.deepEqual(topology.edgeSharpness, [10, 0.5, 10, 10, 10, 10, 10]);
    assert.deepEqual(topology.cornerEdges, [0, 1, 2, 3, 4, 5, 6, 1]);
    assert.deepEqual(topology.cornerFaces, [0, 0, 0, 0, 1, 1, 1, 1]);
    assert.deepEqual(topology.fanCorners.slice(0, 3), [0, 4, 1]);
    assert.deepEqual(topology.fanCornerOffsets.slice(0, 3), [0, 1, 3]);
    assert.deepEqual(topology.fanEdges.slice(0, 5), [0, 3, 4, 1, 0]);
    assert.deepEqual(topology.fanEdgeOffsets.slice(0, 3), [0, 2, 5]);
    for (const [count, faces, reason] of [
      [5, [[0, 1, 2], [1, 0, 3], [0, 1, 4]], /edge 0-1 belongs to more than two faces/],
      [4, [[0, 1, 2], [0, 1, 3]], /traverse edge 0-1 in the same direction/],
      [4, [[0, 1, 2]], /vertex 3 belongs to no face/],
      [5, [[0, 1, 2], [0, 3, 4]], /vertex 0 joins more than one fan/],
    ] satisfies [number, number[][], RegExp][]) {
      assert.throws(() => build(count, faces), reason);
    }
  });
});

describe("subdivision evaluation and fitting", () => {
  test("evaluates quad storage directly and refines each nonquad corner separately", () => {
    const quad = Geometry.admitSubdivisionCage(square());
    const read = Geometry.evaluateSubdivisionLevel(quad);
    assert.equal(read.faces, quad.topology.faceVertices);
    assert.equal(read.positions, quad.positions);
    assert.equal(read.normalFaces.length, 4);
    assert.equal(read.limitPositions.length, 12);
    assert.equal(read.normals.length, 12);
    for (let i = 0; i < read.normals.length; i += 3) {
      assert.ok(Math.abs(read.normals[i]!) <= 1e-12);
      assert.ok(Math.abs(read.normals[i + 1]!) <= 1e-12);
      assert.ok(Math.abs(read.normals[i + 2]! - 1) <= 1e-12);
    }
    for (const cage of [
      { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], faces: [[0, 1, 2]] },
      {
        positions: [0, 0, 0, 2, 0, 0, 3, 1, 0, 1, 2, 0, 0, 1, 0],
        faces: [[0, 1, 2, 3, 4]],
      },
    ] satisfies IAutoMovieSubdivisionCage[]) {
      const nonquad = Geometry.admitSubdivisionCage(cage);
      assert.throws(
        () => Geometry.evaluateSubdivisionLevel(nonquad),
        /requires a quad generating level/,
      );
      const explicit = Geometry.evaluateSubdivisionLevel(
        Geometry.refineSubdivisionLevel(nonquad),
      );
      const corners = 4 * cage.faces[0]!.length;
      assert.equal(explicit.faces.length, corners);
      assert.equal(explicit.normalFaces.length, corners);
      assert.deepEqual(
        Geometry.subdivideSurface({ cage, levels: 1 }).faces,
        explicit.faces,
      );
    }
  });

  test("checks published level bounds and detects a vanishing limit normal", () => {
    const cage = square();
    assert.equal(Geometry.subdivideSurface({ cage, levels: 6 }).faces.length, 4 ** 7);
    for (const levels of [0, 7])
      assert.throws(() => Geometry.subdivideSurface({ cage, levels }), /integer from 1 to 6/);
    for (const sharpness of [0, 2.5, 10]) {
      const stripCage = { ...strip(), creases: [{ from: 1, to: 4, sharpness }] };
      assert.equal(Geometry.subdivideSurface({ cage: stripCage, levels: 2 }).faces.length, 128);
    }
    assert.throws(() => Geometry.subdivideSurface({
      cage: { ...cage, faces: [[0, 1, 2, 3], [3, 2, 1, 0]] }, levels: 1,
    }), /limit normal at vertex/);
  });

  test("keeps fully anchored control positions and diagnoses an incomplete fit domain", () => {
    const cage = square();
    const input: IAutoMovieFitSubdivisionDomain.IProps = {
      cage,
      controlPositions: cage.positions,
      anchors: [true, true, true, true],
      limitTargets: [null, null, null, null],
      regionFaces: new Set([0]),
    };
    const result = Geometry.fitSubdivisionDomain(input);
    assert.equal(result.coarseControls.length, cage.positions.length);
    result.coarseControls.forEach((value, i) => assert.ok(Math.abs(value - cage.positions[i]!) <= 1e-12));
    assert.equal(result.level.topology.faceOffsets.length, 17);
    assert.ok(result.maximumEqualityError <= 1e-12);
    assert.throws(() => Geometry.fitSubdivisionDomain({ ...input, regionFaces: new Set([1]) }), /face is out of range/);
    assert.throws(() => Geometry.fitSubdivisionDomain({ ...input, limitTargets: [null] }), /match the source vertex count/);
  });

  test("fits a region with finite UVs and refuses invalid faces, depth and arithmetic", () => {
    const cage = { ...square(), uvs: [0, 0, 1, 0, 1, 1, 0, 1], uvFaces: [[0, 1, 2, 3]] };
    const common: IAutoMovieFitSubdivisionRegions.IProps = { cage, regions: [] };
    const region: IAutoMovieFitSubdivisionRegions.IRegion = {
      faces: new Set([0]), anchors: new Set([0, 1, 2, 3]), samples: new Map(), limitTargets: new Map(),
    };
    const plain = Geometry.fitSubdivisionRegions(common);
    const fitted = Geometry.fitSubdivisionRegions({ ...common, regions: [region], levels: 2 });
    assert.equal(plain.level.parameterFaces.length / 4, 16);
    assert.equal(plain.maximumEqualityError, 0);
    for (const levels of [3, 6])
      assert.equal(
        Geometry.fitSubdivisionRegions({ ...common, levels }).level.parameterFaces.length / 4,
        4 ** levels,
      );
    fitted.level.positions.forEach((value, i) => assert.ok(Math.abs(value - plain.level.positions[i]!) <= 1e-12));
    const uvs = fitted.level.uvs;
    assert.ok(uvs !== undefined && uvs !== null && uvs.length > 0);
    for (const uv of uvs) assert.ok(uv >= -1e-12 && uv <= 1 + 1e-12);
    assert.ok(fitted.maximumEqualityError <= 1e-12);
    for (const levels of [1, 7])
      assert.throws(() => Geometry.fitSubdivisionRegions({ ...common, levels }), /integer from 2 to 6/);
    assert.throws(() => Geometry.fitSubdivisionRegions({ ...common, regions: [{ ...region, faces: new Set([1]) }] }), /disjoint valid source faces/);
    assert.throws(() => Geometry.fitSubdivisionRegions({
      ...common,
      cage: { ...cage, positions: [1.2e308, 0, 0, 1.3e308, 0, 0, 1.3e308, 1, 0, 1.2e308, 1, 0] },
    }), /subdivision arithmetic must remain finite/);
  });
});

function square(): IAutoMovieSubdivisionCage {
  return { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3]] };
}

function strip(): IAutoMovieSubdivisionCage {
  return {
    positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0],
    faces: [[0, 1, 4, 3], [1, 2, 5, 4]],
  };
}

function build(count: number, faces: readonly (readonly number[])[]) {
  const offsets = [0];
  for (const face of faces) offsets.push(offsets.at(-1)! + face.length);
  return Geometry.buildSubdivisionTopology(count, offsets, faces.flat(), () => 0.5);
}
