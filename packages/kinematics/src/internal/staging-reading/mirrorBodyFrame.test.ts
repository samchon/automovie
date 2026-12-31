import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieSurfacePlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMirror } from "./IMirror";
import type { IReading } from "./IReading";
import { mirrorBodyFrame } from "./mirrorBodyFrame";

const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Mirror a place of the left of two sites at 0.1 m beside the plane `x = 0`. */
function mirrored(at: IAutoMovieSurfacePlace, right: IAutoMovieQuaternion = still) {
  const report = AutoMovieGeometryRigReadingOperations.openReport();
  const site = (id: string, x: number, rotation: IAutoMovieQuaternion) => ({ id, on: { type: "link", id: "base", frame: { position: { x, y: 0, z: 0 }, rotation } } });
  const mirror = {
    body: 0, hand: -1, signs: { x: -1, y: 1, z: 1 },
    declared: { map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } } },
    images: { links: [0], sites: [1, 0] },
    layout: {
      rig: { sites: [site("left", 0.1, still), site("right", -0.1, right)] },
      links: [], places: [0],
      names: { frames: new Map([["base", { kind: "link", index: 0 }], ["left", { kind: "site", index: 0 }], ["right", { kind: "site", index: 1 }]]) },
    },
  } as unknown as IMirror;
  const reading = { report, rigs: [], rests: new Map([[0, Float64Array.of(0, 0, 0, 0, 0, 0, 1)]]) } as unknown as IReading;
  const { image } = mirrorBodyFrame(reading, mirror, ["frame"], { type: "body", body: "thing", frame: "left", at });
  return { image, reasons: report.errors.map(({ reason }) => reason) };
}

describe("The mirrored place on the surface of a site", (): void => {
  test("is on the other site, turned over, in the unit that was stated", (): void => {
    const { image, reasons } = mirrored({ along: 0.5, across: 0.25, unit: "share" });
    assert.deepEqual(reasons, []);
    assert.equal(image.frame, "right");
    assert.ok(Math.abs(image.at!.along + 0.5) < 1e-12 && Math.abs(image.at!.across! - 0.25) < 1e-12);
    assert.equal(image.at!.unit, "share");
    assert.equal(mirrored({ along: 0.5 }).image.at!.unit, undefined);
  });

  test("has no shares where the axes of the sites do not mirror each other", (): void => {
    // An eighth of a turn about the normal keeps the surface and leaves no axis on an axis.
    const turned: IAutoMovieQuaternion = { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) };
    assert.deepEqual(mirrored({ along: 0.5, unit: "share" }, turned).reasons, [`The shares of "left" count along axes that no axis of "right" mirrors.`]);
    // Metres turn with the axes.
    assert.deepEqual(mirrored({ along: 0.5 }, turned).reasons, []);
  });
});
