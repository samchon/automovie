import { nclose } from "@automovie/config";
import type { IAutoMovieHumanSkinSites } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { weighHumanSkinPlaces } from "./weighHumanSkinPlaces";

type IPlace = keyof IAutoMovieHumanSkinSites;
type ISkin = Parameters<typeof weighHumanSkinPlaces>[0];

/** A point of skin on one joint, facing forward or back. */
interface IPoint {
  readonly joint: string;
  readonly front: number;
  readonly at?: readonly [number, number, number];
  readonly facial?: number;
  readonly bare?: number;
}

const PLACES: readonly IPlace[] = [
  "forehead", "nose", "cheeks", "perioral", "scalp", "neck", "chest", "back", "abdomen", "arms", "hands",
  "legs", "feet",
];
const EMPTY: { vertices: Uint32Array; weights: Float32Array } = {
  vertices: new Uint32Array(0), weights: new Float32Array(0),
};

/** Eyes 60 mm over the lips, on a cylinder of 90 mm about the vertical axis. */
const FACE: IHumanFaceLandmarks = {
  axis: 0, radius: 0.09, eye: [32, 1660], eyeOuter: [47, 1660], eyeRadius: [15, 6], browPeak: [32, 1678],
  noseRoot: [0, 1662], noseWing: [17, 1637], mouthCorner: [25, 1600], chin: [0, 1572], foreheadTop: 1725,
  noseBase: 1622, upperLipBorder: 1608, lowerLipBorder: 1590, mouthLine: 1600, menton: 1555,
};

function weigher(
  points: readonly IPoint[], face: IHumanFaceLandmarks | null, nail: typeof EMPTY = EMPTY,
): (shares: IAutoMovieHumanSkinSites) => Float32Array {
  const mesh = {
    positions: points.flatMap(({ at }: IPoint): number[] => [...(at ?? [0, 1, 0])]),
    normals: points.flatMap(({ front }: IPoint): number[] => [front, 0, 0]),
    skin: {
      joints: points.map(({ joint }: IPoint): string => joint), influences: 1,
      boneIndices: points.map((_: IPoint, i: number): number => i), weights: points.map((): number => 1),
    },
  };
  return weighHumanSkinPlaces(
    { bodyMesh: mesh } as unknown as ISkin, { nail, edge: EMPTY },
    {
      bare: Float32Array.from(points, ({ bare }: IPoint): number => bare ?? 1),
      face: Float32Array.from(points, ({ facial }: IPoint): number => facial ?? 0),
    }, face,
  );
}

/** Place that takes most of one point. */
function placeOf(read: (shares: IAutoMovieHumanSkinSites) => Float32Array, point: number): IPlace {
  return PLACES.find((place: IPlace): boolean => read({ [place]: 1 })[point]! > 0.5)!;
}

test("every joint's skin lies on its own place of the body", (): void => {
  const cases: readonly [string, number, IPlace][] = [
    ["head", 1, "scalp"], ["jaw", 1, "scalp"], ["leftUpperLid", 1, "scalp"], ["neck", 1, "neck"], ["atlas", -1, "neck"],
    ["upperChest", 1, "chest"], ["upperChest", -1, "back"], ["leftShoulder", 1, "chest"], ["rightScapula", -1, "back"],
    ["spine", 1, "abdomen"], ["hips", -1, "back"], ["hips", 1, "abdomen"], ["leftUpperArm", 1, "arms"],
    ["rightLowerArmTwist2", -1, "arms"], ["leftHand", 1, "hands"], ["rightMiddleDistal", 1, "hands"],
    ["leftThumbMetacarpal", 1, "hands"], ["leftUpperLegTwist", 1, "legs"], ["rightLowerLeg", 1, "legs"],
    ["leftFoot", 1, "feet"], ["rightToe2Proximal", 1, "feet"], ["leftMidfoot", 1, "feet"], ["rightHalluxDistal", 1, "feet"],
  ];
  const read: ReturnType<typeof weigher> = weigher(
    cases.map(([joint, front]: readonly [string, number, IPlace]): IPoint => ({ joint, front })), null,
  );
  cases.forEach(([joint, front, place]: readonly [string, number, IPlace], v: number): void =>
    assert.equal(placeOf(read, v), place, `${joint} ${front}`));
});

test("the landmarks part the face and every vertex is shared out whole", (): void => {
  function on(across: number, up: number): readonly [number, number, number] {
    const angle: number = across / 90;
    return [0.09 * Math.cos(angle), up / 1000, 0.09 * Math.sin(angle)];
  }
  const cases: readonly [number, number, IPlace][] = [
    [0, 1700, "forehead"], [-35, 1700, "forehead"], [0, 1645, "nose"], [14, 1630, "nose"], [-40, 1640, "cheeks"],
    [45, 1600, "cheeks"], [0, 1613, "perioral"], [-20, 1580, "perioral"], [22, 1655, "cheeks"],
  ];
  const points: IPoint[] = cases.map(([across, up]: readonly [number, number, IPlace]): IPoint =>
    ({ joint: "head", front: 1, at: on(across, up), facial: 1 }));
  // Between places, on the back of the head, under the chin and on a lip.
  points.push(
    { joint: "head", front: 0.1, at: on(18, 1622), facial: 0.4 }, { joint: "head", front: -1, at: on(170, 1680) },
    { joint: "jaw", front: 0, at: on(5, 1550) }, { joint: "neck", front: 0.05, at: on(5, 1556), facial: 0.3 },
    { joint: "upperChest", front: 0.05 }, { joint: "head", front: 1, at: on(3, 1603), facial: 1, bare: 0.2 },
  );
  const read: ReturnType<typeof weigher> = weigher(points, FACE);
  cases.forEach(([across, up, place]: readonly [number, number, IPlace], v: number): void =>
    assert.equal(placeOf(read, v), place, `${across} ${up}`));
  assert.equal(placeOf(read, cases.length + 1), "scalp");
  assert.equal(placeOf(read, cases.length + 2), "neck");
  const whole: Float32Array = read(Object.fromEntries(PLACES.map((place: IPlace): [IPlace, number] => [place, 1])));
  points.forEach(({ bare }: IPoint, v: number): void => assert.ok(nclose(whole[v]!, bare ?? 1, 1e-6), `${v}: ${whole[v]}`));
  // Shares scale their own place and an omitted one takes nothing.
  assert.ok(read({ nose: 0.25 }).every((weight: number, v: number): boolean => nclose(weight, 0.25 * read({ nose: 1 })[v]!, 1e-6)));
  assert.ok(read({}).every((weight: number): boolean => weight === 0));
});

test("no mark centres on a nail", (): void => {
  const read: ReturnType<typeof weigher> = weigher(
    [{ joint: "leftIndexDistal", front: 1 }, { joint: "leftIndexDistal", front: 1 }], null,
    { vertices: Uint32Array.from([1]), weights: Float32Array.from([1]) },
  );
  assert.deepEqual([...read({ hands: 1 })], [1, 0]);
});
