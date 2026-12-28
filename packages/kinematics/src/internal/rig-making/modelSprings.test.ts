import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieModelPlace, IAutoMovieModelProducts, IAutoMovieRigLink, IAutoMovieRigMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IRigFinding } from "./IRigFinding";
import { modelSprings } from "./modelSprings";

const frame = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const zero = { x: 0, y: 0, z: 0 };
const beam = { length: 2, radius: 0.02, tip: 0.01, stiffness: 1e9, density: 600, leaves: 0, damping: 0.1 };

const joint = (id: string, parent: string | null, x: number): IAutoMovieModelProducts.IJoint => ({
  id, kind: "hinge", parent, parts: [], rest: { ...frame, translation: { x, y: 0, z: 0 } },
  axes: [{ channel: "travel", direction: { x: 0, y: 0, z: 1 }, unit: "deg", range: [-30, 30] }],
});
const contact = (id: string): IAutoMovieModelPlace => ({ id, kind: "hinge", frame, extent: null, beam });
const source = modelSource({ joints: [joint("rod", null, 3), joint("cap", "rod", 2)], affordances: [contact("rod")] });

/** A mass at a point of its link. */
const point = (mass: number, x: number): IAutoMovieRigMass => ({ mass, centre: { x, y: 0, z: 0 }, moments: zero, products: zero });
const link = (id: string, mass: IAutoMovieRigMass | null): IAutoMovieRigLink => ({ id, mass, solids: [] });

describe("A hinge that stands for a bent beam", (): void => {
  test("gives way at its tip as the beam does and dies out by its damping ratio", (): void => {
    const report: IRigFinding[] = [];
    const { joints, loose } = modelSprings(source, AutoMovieGeometryRigReadingOperations.modelTree(source), [link("root", null), link("rod", point(1, 1)), link("cap", point(2, 0))], report);
    assert.deepEqual(loose, [{ type: "joints", id: "root#springs", joints: ["rod"] }]);
    const { motion } = joints[0]!;
    assert.ok(motion.type === "axes");
    const { stiffness, damping, friction } = motion.axes[0]!;
    // A slope of the bending moment over a round section that thins from 20 to 10 mm, summed along the beam.
    let aside: number = 0;
    const steps: number = 20_000;
    for (let step: number = 0; step < steps; ++step) {
      const left: number = 2 - ((step + 0.5) * 2) / steps;
      const radius: number = 0.01 + (0.01 * left) / 2;
      const radius2: number = radius * radius;
      aside += (left ** 2 / ((1e9 * Math.PI * radius2 * radius2) / 4)) * (2 / steps);
    }
    assert.ok(nclose(4 / stiffness! / aside, 1, 0.001));
    // 1 kg at 1 m and 2 kg at 2 m turn with 9 kg m².
    assert.ok(nclose(damping! / (0.2 * Math.sqrt(stiffness! * 9)), 1, 0.001));
    assert.equal(friction, 0);
    assert.equal(joints[1]!.motion.type === "axes" && joints[1]!.motion.axes[0]!.stiffness, undefined);
    assert.deepEqual(report, []);
  });

  test("has no damping while a mass that it carries is unknown", (): void => {
    const report: IRigFinding[] = [];
    const { joints } = modelSprings(source, AutoMovieGeometryRigReadingOperations.modelTree(source), [link("root", null), link("rod", point(1, 1)), link("cap", null)], report);
    const { motion } = joints[0]!;
    assert.ok(motion.type === "axes" && motion.axes[0]!.stiffness! > 0);
    assert.equal(motion.axes[0]!.damping, undefined);
    assert.deepEqual(report.map(({ kind, severity, value }) => [kind, severity, value]), [["missing", "warning", "rod"]]);
  });

  test("forwards range findings for invalid beam dimensions without dropping the joint", (): void => {
    const invalid: IAutoMovieModelPlace = { id: "rod", kind: "hinge", frame, extent: null, beam: { ...beam, length: 0, radius: -0.02 } };
    const badSource = modelSource({ joints: [joint("rod", null, 3), joint("cap", "rod", 2)], affordances: [invalid] });
    const report: IRigFinding[] = [];
    const { joints, loose } = modelSprings(badSource, AutoMovieGeometryRigReadingOperations.modelTree(badSource), [link("root", null), link("rod", point(1, 1)), link("cap", point(2, 0))], report);
    assert.deepEqual(loose, [{ type: "joints", id: "root#springs", joints: ["rod"] }]);
    const { motion } = joints[0]!;
    assert.ok(motion.type === "axes");
    assert.equal(motion.axes[0]!.stiffness, 0);
    assert.equal(motion.axes[0]!.damping, undefined);
    assert.deepEqual(
      report.map(({ kind, severity, value }) => [kind, severity, value]),
      [["range", "error", 0], ["range", "error", -0.02]],
    );
  });
});
