import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import { assert, describe, it } from "vitest";

import type { IRetainedProps } from "../performance/retainedProps";
import { shaftOpening } from "./shaftOpening";

const identity: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

function makeProps(openingDiameter: number, shaftDiameter: number): IRetainedProps {
  return {
    declarations: [],
    participants: new Map([
      ["spoon", {
        id: "spoon",
        affordances: [{ id: "handle", kind: "handle", symmetry: "round", aperture: shaftDiameter, frame: { translation: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } }],
      }],
      ["pot", {
        id: "pot",
        affordances: [{ id: "rim", kind: "surface", width: openingDiameter, depth: openingDiameter, frame: { translation: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } }],
      }],
    ]) as unknown as IRetainedProps["participants"],
    sites: new Map([
      ["spoon", new Map<string, Frame>([
        ["handle", identity],
        ["tip", { position: { x: 0, y: 0, z: 0.25 }, rotation: Q.identity() }],
      ])],
    ]),
  };
}

describe("shaftOpening", () => {
  const held = {
    type: "held" as const,
    prop: "spoon",
    site: "tip",
    axis: { from: "handle", to: "tip" },
  };
  const opening = { type: "site" as const, entity: "pot", site: "rim" };
  const center: Frame = { position: { x: 0, y: 0.02, z: 0 }, rotation: Q.identity() };
  const rim: Frame = { position: { x: 0, y: 0.14, z: 0 }, rotation: Q.identity() };

  it("returns the full admissible inclination interval [0, maxInclinationDeg] and valid offsets", () => {
    const res = shaftOpening(makeProps(0.22, 0.016), held, opening, center, rim, 0.05);
    assert.equal(res.status, "admitted");
    if (res.status !== "admitted") return;
    assert.equal(res.minInclinationDeg, 0);
    assert.ok(res.maxInclinationDeg > 5 && res.maxInclinationDeg < 90);
    const atZero = res.offsetAt(0);
    const atMax = res.offsetAt(res.maxInclinationDeg);
    assert.ok(Q.angle(atZero.rotation, atMax.rotation) > 0);
  });

  it("reports infeasible with negative available clearance when the swept shaft exceeds the opening", () => {
    const res = shaftOpening(makeProps(0.10, 0.02), held, opening, center, rim, 0.05);
    assert.equal(res.status, "infeasible");
    if (res.status !== "infeasible") return;
    assert.ok(res.availableMetres <= 0);
  });

  it("reports missingEvidence when the opening surface is absent", () => {
    const res = shaftOpening(makeProps(0.22, 0.016), held, { type: "site", entity: "pot", site: "missing" }, center, rim, 0.05);
    assert.equal(res.status, "missingEvidence");
  });
});
