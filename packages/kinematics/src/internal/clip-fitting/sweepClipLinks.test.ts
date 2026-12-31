import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipLink } from "./IClipLink";
import { placeClipSpot } from "./placeClipSpot";
import { sweepClipLinks } from "./sweepClipLinks";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const SIGNS: readonly IAutoMovieVector3[] = [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => AutoMovieGeometryVector3.create(x, y, z))));

describe("A recorded tree with mirrored links", (): void => {
  /** A place in a link as its parent sees it, by the transform that the file states. */
  const lift = ({ translation, rotation, scale }: IAutoMovieTransform, point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.add(translation, AutoMovieGeometryQuaternion.rotateVector(rotation, AutoMovieGeometryVector3.create(scale.x * point.x, scale.y * point.y, scale.z * point.z)));
  const link = (id: string, parent: number, rest: IAutoMovieTransform): IClipLink =>
    ({ id, parent, used: true, rest, compare: rest.rotation, translation: null, rotation: null, scale: null });

  test("every joint and every point on a link stands where its transforms bring it", (): void => {
    const turns: readonly IAutoMovieQuaternion[] = [
      AutoMovieGeometryQuaternion.normalize({ x: 0.3, y: -0.2, z: 0.5, w: 0.7 }), AutoMovieGeometryQuaternion.normalize({ x: -0.6, y: 0.4, z: 0.1, w: 0.5 }), AutoMovieGeometryQuaternion.normalize({ x: 0.2, y: 0.8, z: -0.3, w: 0.4 }),
    ];
    const at: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0.3, -0.7, 0.2);
    for (const first of SIGNS)
      for (const second of SIGNS)
        for (const third of SIGNS) {
          // Sizes are equal along the axes, because a sweep leaves out the shear of unequal ones.
          const rests: readonly IAutoMovieTransform[] = [
            { translation: AutoMovieGeometryVector3.create(0.1, 0.2, 0.3), rotation: turns[0]!, scale: AutoMovieGeometryVector3.scale(first, 2) },
            { translation: AutoMovieGeometryVector3.create(-0.4, 0.5, 0.6), rotation: turns[1]!, scale: AutoMovieGeometryVector3.scale(second, 0.5) },
            { translation: AutoMovieGeometryVector3.create(0.7, -0.8, 0.9), rotation: turns[2]!, scale: third },
          ];
          const swept = sweepClipLinks(rests.map((rest, index) => link(`${index}`, index - 1, rest)), ({ rest }) => rest);
          rests.forEach((_, index) => {
            const world = (point: IAutoMovieVector3): IAutoMovieVector3 => rests.slice(0, index + 1).reduceRight((place, rest) => lift(rest, place), point);
            assert.ok(AutoMovieGeometryVector3.distance(vectorAt(swept.places, 3 * index), world(AutoMovieGeometryVector3.create(0, 0, 0))) < 1e-12);
            // A spot is stated in the metres of the recording, so it is not made larger with its link.
            const size: number = index === 0 ? 2 : 1;
            const spot = placeClipSpot(swept, { link: index, at: { position: at, rotation: STILL } });
            assert.ok(AutoMovieGeometryVector3.distance(spot.position, world(AutoMovieGeometryVector3.scale(at, 1 / size))) < 1e-12);
          });
        }
  });

  test("a frame on a mirrored link keeps its own axes, seen in the mirror", (): void => {
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: 0.1, y: 0.5, z: -0.4, w: 0.6 });
    const swept = sweepClipLinks([link("only", -1, { translation: AutoMovieGeometryVector3.create(0, 0, 0), rotation: STILL, scale: AutoMovieGeometryVector3.create(-1, 1, 1) })], ({ rest }) => rest);
    const seen = placeClipSpot(swept, { link: 0, at: { position: AutoMovieGeometryVector3.create(0, 0, 0), rotation } });
    for (const axis of [AutoMovieGeometryVector3.create(0, 1, 0), AutoMovieGeometryVector3.create(0, 0, 1)]) {
      const own: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, axis);
      assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryQuaternion.rotateVector(seen.rotation, axis), { ...own, x: -own.x }) < 1e-12);
    }
  });
});
