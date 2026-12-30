import type {
  AutoMovieModelJointKind,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryAffordanceArticulation } from "./AutoMovieGeometryAffordanceArticulation";

const place = (value: object): IAutoMovieModelPlace => value as IAutoMovieModelPlace;
const part = (id: string, over: object = {}): IAutoMovieModelPart =>
  ({ id, attachedBone: null, geometry: { type: "box" }, ...over }) as unknown as IAutoMovieModelPart;

describe("AutoMovieGeometryAffordanceArticulation", (): void => {
  test("kinds returns a fresh list of articulation joint kinds without aliasing", (): void => {
    const first: AutoMovieModelJointKind[] = AutoMovieGeometryAffordanceArticulation.kinds();
    assert.ok(first.includes("hinge"));
    assert.ok(first.includes("slider"));
    first.pop();
    const second: AutoMovieModelJointKind[] = AutoMovieGeometryAffordanceArticulation.kinds();
    assert.equal(second.length, first.length + 1);
  });

  test("surfaceCarrier resolves unique rigid carriers across hinge and slider rigs and returns undefined when missing, ambiguous, or deformable", (): void => {
    const tray = part("tray");
    const frame = part("frame");
    const hinge = place({ id: "hingeJoint", kind: "hinge", parts: ["tray"] });
    const slider = place({ id: "slideJoint", kind: "slider", parts: ["tray", "frame"] });

    // Single driven part on a hinge.
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        [hinge],
        [tray],
      ),
      tray,
    );
    // Ambiguous multi-part slider returns undefined unless materialPart disambiguates it.
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "rail", rides: "slideJoint" }),
        [slider],
        [tray, frame],
      ),
      undefined,
    );
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "rail", rides: "slideJoint", materialPart: "frame" }),
        [slider],
        [tray, frame],
      ),
      frame,
    );
    // Missing rides, missing affordances, or bone-skinned carrier returns undefined.
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(place({ id: "static" }), [hinge], [tray]),
      undefined,
    );
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        null,
        [tray],
      ),
      undefined,
    );
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        [hinge],
        [part("tray", { attachedBone: "arm" })],
      ),
      undefined,
    );
    // Skinned mesh, morph-target mesh, duplicate joint id, and duplicate part id return undefined (stopping on second match).
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        [hinge],
        [part("tray", { geometry: { type: "mesh", mesh: { skin: { joints: ["j"] }, targets: [] } } })],
      ),
      undefined,
    );
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        [hinge],
        [part("tray", { geometry: { type: "mesh", mesh: { skin: null, targets: [{ name: "morph" }] } } })],
      ),
      undefined,
    );
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        [hinge, hinge],
        [tray],
      ),
      undefined,
    );
    assert.equal(
      AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
        place({ id: "top", rides: "hingeJoint" }),
        [hinge],
        [tray, tray],
      ),
      undefined,
    );
  });
});
