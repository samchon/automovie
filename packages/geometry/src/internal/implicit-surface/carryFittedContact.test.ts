import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMeshContact,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildTestSeamStrip } from "../test/implicit-surface/buildTestSeamStrip";
import type { IFittedContact } from "./IFittedContact";
import { carryFittedContact } from "./carryFittedContact";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";

const NO_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A quarter turn about z, which takes x to y. */
const QUARTER: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

/** The corners of two boxes of 2 x 4 x 6 m, the first about the origin and the second about x 10. */
const POSITIONS: readonly number[] = [0, 10].flatMap((middle) =>
  [-1, 1].flatMap((x) => [-2, 2].flatMap((y) => [-3, 3].flatMap((z) => [middle + x, y, z]))),
);

function link(
  bone: string,
  worldPosition: IAutoMovieVector3,
  worldRotation: IAutoMovieQuaternion = NO_TURN,
): IAutoMovieResolvedBone {
  return { bone, worldPosition, worldRotation, localRotation: worldRotation };
}

const REST: readonly IAutoMovieResolvedBone[] = [
  link("near", { x: 0, y: 0, z: 0 }),
  link("far", { x: 10, y: 0, z: 0 }),
];

/** A field that grows by 1, 2 and 3 along the axes and is the number of its region at the origin. */
function fit(): IFittedContact {
  const contact: IAutoMovieMeshContact = {
    regions: [0, 10].map((x): IAutoMovieImplicitRegion => ({
      centres: [x, 0, 0],
      alphas: [1],
      betas: [0, 0, 0],
      radius: 0.5,
      bounds: [x - 2, -3, -4, x + 2, 3, 4],
    })),
    carriers: ["near", "far"],
    vertexRegions: POSITIONS.filter((_, at) => at % 3 === 0).map((x) => (x > 5 ? 1 : 0)),
    pairs: [[0, 1]],
    clearance: 0.001,
  };
  return {
    contact,
    positions: POSITIONS,
    rest: REST,
    index: {
      ...prepareImplicitRegionIndex({
        regions: contact.regions,
        restPositions: POSITIONS,
        vertexRegions: contact.vertexRegions,
      }),
      gridOf: (region) => (x, y, z, gradient): number => {
        gradient?.set([1, 2, 3]);
        return region + x + 2 * y + 3 * z;
      },
    },
  };
}

function near(actual: ArrayLike<number>, expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, at) => assert.ok(Math.abs(actual[at]! - value) < 1e-12, `${at}: ${actual[at]}`));
}

describe("carryFittedContact", (): void => {
  const fitted: IFittedContact = fit();
  const gradient: Float64Array = new Float64Array(3);

  test("keeps the contact of a shape that did not change", (): void => {
    const carried = carryFittedContact(fitted, {
      mesh: { positions: [...POSITIONS], normals: null, indices: null },
      rest: REST,
    });
    assert.equal(carried.contact, fitted.contact);
    assert.equal(carried.index, fitted.index);
  });

  test("scales and moves the field with the box of its region, and leaves the other region", (): void => {
    // The first box becomes twice as wide and moves by 5 m along z.
    const carried = carryFittedContact(fitted, {
      mesh: {
        positions: POSITIONS.map((value, at) =>
          at >= POSITIONS.length / 2 ? value : at % 3 === 0 ? 2 * value : at % 3 === 2 ? value + 5 : value,
        ),
        normals: null,
        indices: null,
      },
      rest: REST,
    });
    const [first, second] = carried.contact.regions;
    near(first!.bounds, [-4, -3, 1, 4, 3, 9]);
    assert.equal(first!.radius, 1);
    assert.equal(second, fitted.contact.regions[1]);
    near([carried.index.gridOf(0)(3, 1, 7, gradient)], [1.5 + 2 * 1 + 3 * 2]);
    near(gradient, [0.5, 2, 3]);
    near([carried.index.gridOf(1)(3, 1, 7, gradient)], [1 + 3 + 2 * 1 + 3 * 7]);
    near(gradient, [1, 2, 3]);
  });

  test("turns the field with the link that carries it", (): void => {
    const carried = carryFittedContact(fitted, {
      mesh: {
        positions: POSITIONS.map((value, at) =>
          at >= POSITIONS.length / 2
            ? value
            : at % 3 === 0 ? -POSITIONS[at + 1]! : at % 3 === 1 ? POSITIONS[at - 1]! : value,
        ),
        normals: null,
        indices: null,
      },
      rest: [link("near", { x: 0, y: 0, z: 0 }, QUARTER), REST[1]!],
    });
    near(carried.contact.regions[0]!.bounds, [-3, -2, -4, 3, 2, 4]);
    // The point that was at (1, 2, 3) is at (-2, 1, 3) now.
    near([carried.index.gridOf(0)(-2, 1, 3, gradient)], [1 + 2 * 2 + 3 * 3]);
    near(gradient, [-2, 1, 3]);
  });

  test("answers as a fresh index after an edit inside one region, and keeps what the other region reads alone", (): void => {
    const strip = buildTestSeamStrip();
    const contact: IAutoMovieMeshContact = {
      regions: [0, 3].map((x): IAutoMovieImplicitRegion => ({
        centres: [], alphas: [], betas: [], radius: 2, bounds: [x, 0, 0, x + 1, 1, 1],
      })),
      carriers: ["near", "far"], vertexRegions: strip.vertexRegions, pairs: [[0, 1]], clearance: 0,
    };
    const from: IFittedContact = {
      contact, positions: strip.restPositions, normals: strip.restNormals, rest: REST,
      index: prepareImplicitRegionIndex({ ...strip, regions: contact.regions }),
    };
    const before: IFittedContact["index"] = from.index;
    const kept = [before.restSurfaceOf(1), before.regionRingsOf!(1)] as const;
    assert.equal(before.geodesicToPartner(0, 1)!.get(1), 3);
    // The upper end of the strip goes a quarter of a metre inward. The lower one still spans the box of the region.
    const positions: number[] = strip.restPositions.slice();
    positions[3] = 0.25;
    const carried = carryFittedContact(from, {
      mesh: { positions, normals: strip.restNormals, indices: strip.indices }, rest: REST,
    });
    const fresh = prepareImplicitRegionIndex({ ...strip, restPositions: positions, regions: contact.regions });
    assert.equal(carried.contact, contact);
    assert.equal(carried.index.geodesicToPartner(0, 1)!.get(1), 2.75);
    for (const [self, partner] of [[0, 1], [1, 0]] as const) {
      assert.deepEqual(carried.index.geodesicToPartner(self, partner), fresh.geodesicToPartner(self, partner));
      assert.deepEqual(carried.index.regionRingsOf!(self), fresh.regionRingsOf!(self));
      for (const [x, y, z] of [[0.1, 0.9, 0.2], [1.5, 0.5, -0.3], [3.5, 0.5, 0.4]] as const)
        assert.equal(
          carried.index.restSurfaceOf(self)!.signedDistance(x, y, z, positions),
          fresh.restSurfaceOf(self)!.signedDistance(x, y, z, positions),
        );
    }
    assert.equal(carried.index.restSurfaceOf(1), kept[0]);
    assert.equal(carried.index.regionRingsOf!(1), kept[1]);
  });

  test("indexes rest bones once instead of scanning quadratically across many regions", (): void => {
    const count: number = 24;
    let restBoneReads: number = 0;
    let toBoneReads: number = 0;
    const makeRest = (onRead: () => void): IAutoMovieResolvedBone[] =>
      Array.from({ length: count }, (_, i) => {
        const name: string = `bone_${i}`;
        const base: IAutoMovieResolvedBone = link(name, { x: i * 10, y: 0, z: 0 });
        return {
          ...base,
          get bone(): string {
            onRead();
            return name;
          },
        };
      });
    const manyPositions: number[] = [];
    const vertexRegions: number[] = [];
    const regions: IAutoMovieImplicitRegion[] = [];
    const carriers: string[] = [];
    for (let r: number = 0; r < count; ++r) {
      const cx: number = r * 10;
      for (const dx of [-1, 1]) {
        manyPositions.push(cx + dx, 0, 0);
        vertexRegions.push(r);
      }
      regions.push({
        centres: [cx, 0, 0],
        alphas: [1],
        betas: [0, 0, 0],
        radius: 0.5,
        bounds: [cx - 2, -2, -2, cx + 2, 2, 2],
      });
      carriers.push(`bone_${r}`);
    }
    const contact: IAutoMovieMeshContact = {
      regions,
      carriers,
      vertexRegions,
      pairs: [],
      clearance: 0.001,
    };
    const beforeRest = makeRest(() => {
      ++restBoneReads;
    });
    const afterRest = makeRest(() => {
      ++toBoneReads;
    });
    const source: IFittedContact = {
      contact,
      positions: manyPositions,
      rest: beforeRest,
      index: prepareImplicitRegionIndex({
        regions,
        restPositions: manyPositions,
        vertexRegions,
      }),
    };
    const carried = carryFittedContact(source, {
      mesh: { positions: [...manyPositions], normals: null, indices: null },
      rest: afterRest,
    });
    assert.equal(carried.contact, contact);
    // Old carryFittedContact called rest.find and to.rest.find per region (300 reads each);
    // indexing rest bones once reads each bone name once (<= 2 * count).
    assert.ok(restBoneReads <= 2 * count, `expected <= ${2 * count} rest.bone reads, got ${restBoneReads}`);
    assert.ok(toBoneReads <= 2 * count, `expected <= ${2 * count} to.rest.bone reads, got ${toBoneReads}`);
  });
});
