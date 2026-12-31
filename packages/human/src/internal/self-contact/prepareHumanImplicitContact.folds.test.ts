import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinning,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieSkinRig } from "@automovie/interface";
import { beforeAll, expect, test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import { humanContactClearance } from "./humanContactClearance";
import { prepareHumanImplicitContact } from "./prepareHumanImplicitContact";

/** Radii of the calf and the thigh, metres. */
const [CALF, THIGH]: [number, number] = [0.06, 0.067];
const KNEE: AutoMovieVector3Tuple = [0, 0.3, 0];
/** The limbs enclose 50 degrees. */
const MOST: number = 130;
/** Half the way over which the skin goes from one bone to the other. */
const BLEND: number = 0.03;
const [RINGS, SIDES, STEP]: [number, number, number] = [101, 48, 0.005];

const rig: IAutoMovieSkinRig = createHumanHingeRig("leftUpperLeg", { x: 1, y: 0, z: 0 }, [
  { link: "leftLowerLeg", parent: "leftUpperLeg", at: { x: KNEE[0], y: KNEE[1], z: KNEE[2] }, most: MOST },
]);
const leg: IAutoMovieMesh = drawLeg();
const poser: ReturnType<typeof prepareHumanSkinPoser> = prepareHumanSkinPoser(rig);
let targets: IAutoMovieMeshMorphTarget[];

beforeAll(() => {
  ({ targets } = prepareHumanImplicitContact({
    mesh: leg, rig, coordinates: new Float64Array(leg.positions.length), owners: ["leg"], lining: new Set(), accuracy: HUMAN_SKIN_ACCURACY,
  }));
});

test.each([70, 101, 117, MOST])("round limbs that a hinge bends by %d degrees meet in one plane", (angle) => {
  const { points, limbs } = bend(angle);
  for (const { along, normal, rings } of limbs)
    for (const i of rings) {
      const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(at(points, i), KNEE);
      if (AutoMovieGeometrySolidVector.dot(way, along) >= BLEND) expect(AutoMovieGeometrySolidVector.dot(way, normal), `vertex ${i}`).toBeGreaterThan(0);
    }
});

test("limbs that lie on each other touch over their whole contact", () => {
  const { points, limbs } = bend(MOST);
  for (const { along, normal, rings } of limbs)
    for (const station of [0.06, 0.08, 0.1]) {
      const ways: number[] = rings.map((i) => AutoMovieGeometrySolidVector.sub(at(points, i), KNEE))
        .filter((way) => Math.abs(AutoMovieGeometrySolidVector.dot(way, along) - station) < STEP).map((way) => AutoMovieGeometrySolidVector.dot(way, normal));
      expect(Math.min(...ways)).toBeLessThan(2 * humanContactClearance(HUMAN_SKIN_ACCURACY));
    }
});

test("limbs that are pressed flat keep their girth", () => {
  const { points, limbs } = bend(MOST);
  limbs.forEach(({ along, side }, k) => {
    for (const station of [0.06, 0.08, 0.1, 0.14]) {
      const girth: number = 2 * [CALF, THIGH][k]! * SIDES * AutoMovieGeometryMath.sin(Math.PI / SIDES);
      expect(Math.abs(girthOf(points, along, station, side) / girth - 1), `limb ${k} at ${station}`).toBeLessThan(0.01);
    }
  });
});

test("no face of a pressed limb turns over", () => {
  const before: Float64Array = bend(MOST, false).points;
  const { points } = bend(MOST);
  const turned: number[] = [];
  for (let t: number = 0; t < leg.indices!.length; t += 3) {
    const corners: number[] = [0, 1, 2].map((k) => leg.indices![t + k]!);
    const face = (from: Float64Array): AutoMovieVector3Tuple => {
      const [a, b, c]: AutoMovieVector3Tuple[] = corners.map((i) => at(from, i));
      return AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!));
    };
    if (corners.every((i) => Math.abs(leg.positions[3 * i + 1]! - KNEE[1]) >= BLEND) && AutoMovieGeometrySolidVector.dot(face(before), face(points)) < 0) turned.push(t / 3);
  }
  expect(turned).toEqual([]);
});

test("a straight leg keeps its form", () => {
  const { points } = bend(0);
  points.forEach((value, i) => expect(Math.abs(value - leg.positions[i]!)).toBeLessThan(HUMAN_SKIN_ACCURACY / 1000));
});

/** The skin at one bend, and both limbs with the direction from the plane between them into each. */
function bend(angle: number, pressed: boolean = true): {
  readonly points: Float64Array;
  readonly limbs: readonly { readonly along: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple; readonly rings: number[]; readonly side: number }[];
} {
  const { posed, bones } = poser.place([{ coordinate: { of: "leftLowerLeg", axis: "flexion" }, value: angle }]);
  const points: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto({ ...leg, targets }, poser.rest)(
    bones, new Float64Array(leg.positions.length), pressed ? AutoMovieGeometryRigPoseOperations.prepareShapeWeights(targets, poser.poser)(posed) : undefined,
  );
  const turn: number = angle / 180 * Math.PI;
  const calf: AutoMovieVector3Tuple = [0, AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
  const normal: AutoMovieVector3Tuple = [0, AutoMovieGeometryMath.cos(turn / 2), AutoMovieGeometryMath.sin(turn / 2)];
  const ringsOf = (side: number): number[] =>
    [...Array(RINGS * SIDES).keys()].filter((i) => side * (leg.positions[3 * i + 1]! - KNEE[1]) > 0);
  return {
    points,
    limbs: [
      { along: calf, normal, rings: ringsOf(1), side: 1 },
      { along: [0, -1, 0], normal: AutoMovieGeometrySolidVector.scale(normal, -1), rings: ringsOf(-1), side: -1 },
    ],
  };
}

/** Length of the cut across one limb. */
function girthOf(points: Float64Array, along: AutoMovieVector3Tuple, station: number, side: number): number {
  let girth: number = 0;
  for (let t: number = 0; t < leg.indices!.length; t += 3) {
    const corners: number[] = [0, 1, 2].map((k) => leg.indices![t + k]!);
    if (corners.some((i) => side * (leg.positions[3 * i + 1]! - KNEE[1]) <= 0)) continue;
    const places: AutoMovieVector3Tuple[] = corners.map((i) => at(points, i));
    const ways: number[] = places.map((place) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(place, KNEE), along) - station);
    const cut: AutoMovieVector3Tuple[] = [0, 1, 2].flatMap((k) => {
      const [a, b]: [number, number] = [ways[k]!, ways[(k + 1) % 3]!];
      return a < 0 === b < 0 ? [] : [AutoMovieGeometrySolidVector.add(places[k]!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(places[(k + 1) % 3]!, places[k]!), a / (a - b)))];
    });
    if (cut.length === 2) girth += AutoMovieGeometrySolidVector.distance(cut[0]!, cut[1]!);
  }
  return girth;
}

function at(points: Float64Array, i: number): AutoMovieVector3Tuple {
  return [points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!];
}

/** A straight round leg along y. */
function drawLeg(): IAutoMovieMesh {
  const [positions, normals, indices, boneIndices, weights]: number[][] = [[], [], [], [], []];
  for (let j: number = 0; j < RINGS; ++j) {
    const y: number = KNEE[1] + (j - (RINGS - 1) / 2) * STEP;
    const share: number = Math.min(1, Math.max(0, (y - KNEE[1] + BLEND) / 2 / BLEND));
    for (let k: number = 0; k < SIDES; ++k) {
      const angle: number = 2 * Math.PI * k / SIDES;
      const radius: number = THIGH + share * (CALF - THIGH);
      positions!.push(radius * AutoMovieGeometryMath.cos(angle), y, radius * AutoMovieGeometryMath.sin(angle));
      normals!.push(AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle));
      boneIndices!.push(0, 1, 0, 0);
      weights!.push(1 - share, share, 0, 0);
      if (j + 1 === RINGS) continue;
      const [a, b]: [number, number] = [j * SIDES + k, j * SIDES + (k + 1) % SIDES];
      indices!.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
  return {
    positions: positions!, normals: normals!, indices: indices!, uvs: null,
    skin: { joints: ["leftUpperLeg", "leftLowerLeg"], boneIndices: boneIndices!, weights: weights!, method: "dual-quaternion" },
  };
}
