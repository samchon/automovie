import { nclose, throwsError } from "@automovie/config";
import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanNailPlate,
  IAutoMovieHumanNailWindow,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanDigitProfile } from "../../../generation/digit/AutoMovieHumanDigitProfile";
import { AutoMovieHumanFootToeSpan } from "../../../generation/foot/toe/AutoMovieHumanFootToeSpan";
import { AutoMovieHumanNailPlate } from "../../../generation/hand/nail/AutoMovieHumanNailPlate";
import { AutoMovieHumanHandDigitBones } from "../../../generation/hand/palm/AutoMovieHumanHandDigitBones";
import { humanFootToeChainNail } from "../../digit/foot-toe-chain/humanFootToeChainNail";
import { humanFootToeChainOf } from "../../digit/foot-toe-chain/humanFootToeChainOf";
import { humanFootBonesOf } from "../../foot/foot-bones/humanFootBonesOf";
import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";

const PLATE: IAutoMovieHumanNailPlate.IInput = {
  origin: [10, 20, 30],
  along: [0, 1, 0],
  normal: [0, 0, 1],
  phalanx: 16,
  width: 12,
};
const SHARES: IHumanNailPlateParams = {
  lengthShare: 0.5,
  widthShare: 0.5,
  sagShare: 0.25,
  liftShare: 0.125,
};

test("a plate refuses non-finite local measurements and collapsed dimensions", (): void => {
  for (const width of [NaN, Infinity, Number.MIN_VALUE])
    assert.ok(throwsError(() => AutoMovieHumanNailPlate.size(
      { ...PLATE, width }, SHARES,
    ), "width"));
  for (const share of ["lengthShare", "widthShare", "sagShare", "liftShare"])
    for (const value of [NaN, Infinity, Number.MAX_VALUE])
      assert.ok(throwsError(() => AutoMovieHumanNailPlate.size(
        PLATE, { ...SHARES, [share]: value },
      ), "plate"));
});

test("a collapsed nail frame cannot provide a transverse axis", (): void => {
  assert.ok(throwsError(() => AutoMovieHumanNailPlate.across(
    { ...PLATE, normal: PLATE.along },
  ), "axis"));
});

test("one measured plate governs its arch, free edge and proximal fold", (): void => {
  // Axis-aligned frame and binary fractions make all coordinates exact.
  assert.deepEqual(AutoMovieHumanNailPlate.point(PLATE, 1, 1, SHARES), [7, 28, 31]);
  assert.deepEqual(AutoMovieHumanNailPlate.point(PLATE, 0, 0, SHARES), [10, 20, 31.5]);
  const digit: IAutoMovieHumanDigitProfile.IInput = {
    base: (s: number): [number, number, number] => [12 - s / 8, 5, 4],
    root: 8, joints: [24, 40], length: 56, cap: 52, softness: 0.5, thumb: false,
  };
  // Eight millimetres behind the cap the full section is 13 mm wide.
  assert.deepEqual(AutoMovieHumanDigitProfile.nail(digit, SHARES), {
    root: 44, edge: 52, width: 6.5,
  });
  assert.deepEqual(AutoMovieHumanDigitProfile.windows(digit, SHARES).at(-1), {
    at: 48, half: 4,
  });
  const flat: IHumanNailPlateParams = { ...SHARES, sagShare: 0 };
  assert.ok(AutoMovieHumanDigitProfile.of(digit, SHARES)(48).dorsalApex >
    AutoMovieHumanDigitProfile.of(digit, flat)(48).dorsalApex);
});

test("each finger carries its own plate and ring in the registered hand frame", (): void => {
  for (const sign of [1, -1] as const) {
    for (let ray: number = 0; ray < 5; ++ray) {
      const distal: number = 15 + ray + sign;
      const start: AutoMovieVector3Tuple = [5, ray * 14, sign * 60];
      const across: AutoMovieVector3Tuple = [0, 0, sign];
      for (const count of [16, 32]) {
        const digit: IAutoMovieHumanHandDigit = {
          centre: [0, 0, 0], pole: [60, 0, 0], cap: 54, clear: [], first: 8,
          line: [54, 0, 0].map((end: number): IAutoMovieNaturalCubicSpline => ({
            xs: [0, 54], ys: [0, end], curvatures: [0, 0],
          })),
          width: [{ length: 0, halfWidth: 6 }, { length: 54, halfWidth: 6 }],
          depth: [{ length: 0, halfDepth: 5 }, { length: 54, halfDepth: 5 }],
          angles: Array.from({ length: count }, (_: unknown, i: number): number =>
            i * 2 * Math.PI / count),
        };
        const finger: IAutoMovieHumanHandFinger = AutoMovieHumanHandDigitBones.onBones(
          digit, start,
          [
            { direction: [1, 0, 0], length: 24 },
            { direction: [1, 0, 0], length: 16 },
            { direction: [1, 0, 0], length: distal },
          ],
          ray === 0 ? 0 : 8, [24, 40],
          { length: 180, palm: 105, breadth: 82, thumb: 56,
            across: 1, through: 1, along: 1, wrist: 1 },
          across, SHARES,
        );
        // For a straight digit along X, signed Z crossed with X is signed Y.
        assert.ok(nclose(finger.nail.dorsal[1], -sign, 1e-12));
        assert.ok(nclose(finger.nail.edge - finger.nail.root, distal / 2, 1e-10));
        assert.ok(nclose(finger.joints[1]![0] - start[0], 40, 1e-10));
        const ring: AutoMovieVector3Tuple[] = finger.ring(finger.nail.root);
        assert.equal(ring.length, count);
        for (const point of ring)
          assert.ok(nclose(point[0] - start[0], finger.nail.root, 1e-10));
      }
    }
  }
});

test("asymmetric toe nails follow the shaft and loft frame at two densities", (): void => {
  for (const sign of [1, -1] as const) {
    const foot: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf({
      length: sign === 1 ? 255 : 270, breadth: 98, ankle: 68, yaw: 0.2,
    }, sign);
    for (let index: number = 0; index < 5; ++index) {
      const input: IAutoMovieHumanFootToeSpan.IInput = {
        frame: foot.frame, lines: foot.lines, index,
      };
      const toe: IAutoMovieHumanFootToeSpan.IToe =
        AutoMovieHumanFootToeSpan.of(input, SHARES);
      const original: IAutoMovieHumanFootToeSpan.IToe =
        AutoMovieHumanFootToeSpan.of(input);
      assert.deepEqual(toe.pole, original.pole);
      assert.equal(toe.cap, original.cap);
      assert.equal(toe.first, original.first);
      const bones: AutoMovieVector3Tuple[] = foot.bones.toes[index]!;
      const distal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
        bones.at(-1)!, bones.at(-2)!,
      );
      const nail: IAutoMovieHumanNailWindow = humanFootToeChainNail(toe, toe.name, sign);
      // Coordinate subtraction and normalization accumulate roundoff in mm.
      assert.ok(nclose(nail.root, AutoMovieCoreSolidVector.norm(distal) / 2, 1e-10));
      assert.ok(nclose(nail.width, toe.size(toe.nail.root)[0], 1e-10));
      assert.equal(nail.edge, 0);
      assert.ok(nail.dorsal[1] > 0);
      assert.ok(nclose(AutoMovieCoreSolidVector.dot(nail.dorsal, distal), 0, 1e-10));
      for (const sections of [9, 17]) {
        const chain: IAutoMovieLoftChain = humanFootToeChainOf(
          { ...toe, sections }, toe.name, sign,
        );
        for (const layer of chain.layers) {
          const frame: IAutoMovieLoftSectionFrame = layer.frame!;
          assert.ok(nclose(AutoMovieCoreSolidVector.dot(frame.u, nail.dorsal), 1, 1e-12));
          const normal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(frame.v, frame.u);
          assert.ok(AutoMovieCoreSolidVector.dot(normal, distal) < 0);
        }
      }
    }
  }
});
