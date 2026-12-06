import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
  IAutoMovieWearableSoftFrame,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/** Standard gravity, m/s^2 (CGPM 1901). */
const G: number = 9.80665;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A chest bone at a height with a rotation. */
function chestBone(position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = IDENTITY): IAutoMovieResolvedBone {
  return { bone: "chest", localRotation: rotation, worldPosition: position, worldRotation: rotation };
}

/** Skin particles to the chest alone with a back stop. */
function chestSkin(particles: readonly number[], maxDistance: number, radius: number): IAutoMovieSoftSkin {
  return {
    actor: "actor",
    particles: particles.map((particle) => ({
      particle,
      weights: [{ bone: "chest", weight: 1 }],
      maxDistance,
      backStop: { distance: 0, radius },
    })),
  };
}

describe("AutoMovieEngineSoftBody long-range attachments (Jolt LRA tethers)", () => {
  it("keeps every particle of a one-sweep hung sheet within its geodesic tether, which the lattice alone overstretches", () => {
    const [columns, rows, spacing] = [4, 12, 0.1];
    // The worst ratio of a particle's distance from its column's top anchor to the rest length down the column.
    const stretch = (tethered: boolean): number => {
      const domain = softPanel({
        columns,
        rows,
        spacing: { u: spacing, v: spacing },
        overrides: {
          solver: {
            fixedStepDuration: 1 / 60,
            gravity: { x: 0, y: -4 * G, z: 0 },
            drag: 0,
            iterations: 1,
            stiffness: { structural: 1, shear: 1, bend: 1 },
            compliance: { structural: 0, shear: 0, bend: 0 },
            referenceSpeed: 4,
            maxSteps: 120,
          },
          mass: new Array(columns * rows).fill(1),
          anchors: Array.from({ length: columns }, (_, column): IAutoMovieSoftAnchor => ({ id: `top-${column}`, particle: column, position: null })),
          ...(tethered ? { tethers: { distance: "geodesic", stretch: 1 } as const } : {}),
        },
      });
      const positions = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(120).positions;
      let worst: number = 0;
      for (let row: number = 1; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column)
          worst = Math.max(worst, AutoMovieEngineSoftBody.softBodyParticleDistance(positions, column, row * columns + column) / (row * spacing));
      return worst;
    };
    assert.ok(stretch(false) > 1.05);
    assert.ok(stretch(true) <= 1 + 1e-12);
  });
});

describe("AutoMovieEngineSoftBody dihedral bending", () => {
  // A 3 x 2 sheet hinged along column 1 (the z axis): column 0 along -x, column 2
  // turned `fold` from +x. Columns 0 and 1 are held with column 0 turned 0.1 rad
  // about the hinge; the share is how far column 2 follows in one step.
  const [h, s, delta, dt] = [0.2, 0.2, 0.1, 1 / 60];
  function share(fold: number, dihedral: boolean): number {
    const angles: readonly number[] = [Math.PI, 0, fold];
    const rest: number[] = [];
    for (let row: number = 0; row < 2; ++row)
      for (let column: number = 0; column < 3; ++column)
        rest.push(column === 1 ? 0 : h * Math.cos(angles[column]!), column === 1 ? 0 : h * Math.sin(angles[column]!), row * s);
    const positions = AutoMovieEngineSoftBody.prepareSimulateSoftBody({
      ...softPanel({ columns: 3, rows: 2 }),
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: 0, z: 0 },
        drag: 0,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 1e-3, ...(dihedral ? { dihedral: 25 * dt * dt } : {}) },
        referenceSpeed: 1,
        maxSteps: 1,
      },
      rest,
      mass: new Array(6).fill(1),
      anchors: [0, 1, 3, 4].map((particle): IAutoMovieSoftAnchor => ({
        id: `held-${particle}`,
        particle,
        position: particle % 3 === 0 ? { x: h * Math.cos(Math.PI + delta), y: h * Math.sin(Math.PI + delta), z: rest[particle * 3 + 2]! } : null,
      })),
    })(1).positions;
    const turned = [2, 5].reduce((sum, particle) => sum + Math.atan2(positions[particle * 3 + 1]!, positions[particle * 3]!) - fold, 0);
    return turned / 2 / delta;
  }

  it("turns the free half by the same share whether the rest is flat or folded 60 degrees", () => {
    const [flat, folded] = [share(0, true), share(Math.PI / 3, true)];
    assert.ok(flat > 0.1 && flat < 1);
    assert.ok(nclose(flat, folded, 1e-9));
  });

  it("differs from the second-neighbour distance bend, whose share depends on the rest fold", () => {
    const [flat, folded] = [share(0, false), share(Math.PI / 3, false)];
    assert.ok(Math.abs(flat - folded) > 0.25 * Math.max(Math.abs(flat), Math.abs(folded)));
  });
});

describe("AutoMovieEngineSoftBody skin back stops", () => {
  it("keeps a sheet pulled onto a lifting, turning chest outside every back-stop sphere, even under an arm's capsule", () => {
    const [columns, rows, steps, radius] = [3, 3, 30, 40];
    const bind: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0 };
    // Flat 0.1 m over the chest, +x cross -z pointing up, away from the body.
    const base = softPanel({
      columns,
      rows,
      spacing: { u: 0.1, v: 0.1 },
      origin: { x: -0.1, y: 0.9, z: 0.1 },
      axisU: { x: 1, y: 0, z: 0 },
      axisV: { x: 0, y: 0, z: -1 },
      overrides: {
        solver: {
          fixedStepDuration: 1 / 60,
          gravity: { x: 0, y: -4 * G, z: 0 },
          drag: 0,
          iterations: 4,
          stiffness: { structural: 1, shear: 1, bend: 1 },
          compliance: { structural: 0, shear: 0, bend: 1e-2 },
          referenceSpeed: 4,
          maxSteps: steps,
        },
      },
    });
    // The chest lifts 0.05 m and turns 20 degrees about x over ten steps.
    const tilt = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    const chest = (step: number): IAutoMovieResolvedBone => {
      const ramp: number = Math.min(1, step / 10);
      return chestBone({ x: 0, y: bind.y + 0.05 * ramp, z: 0 }, tilt(20 * ramp));
    };
    /** A point in the chest's frame at a step, in the world. */
    const onChest = (step: number, local: IAutoMovieVector3): IAutoMovieVector3 => {
      const { worldPosition, worldRotation } = chest(step);
      const moved = AutoMovieEngineQuaternion.rotateVector(worldRotation, local);
      return { x: worldPosition.x + moved.x, y: worldPosition.y + moved.y, z: worldPosition.z + moved.z };
    };
    // An arm lies across the middle column, its capsule's underside 0.03 m below the skinned surface.
    const armRadius: number = 0.05;
    const frames: IAutoMovieWearableSoftFrame[] = Array.from({ length: steps + 1 }, (_, step) => ({
      step,
      nodes: [],
      actors: [
        {
          actor: "actor",
          bones: [
            chest(step),
            ...(["leftUpperArm", "leftLowerArm"] as const).map((bone, end): IAutoMovieResolvedBone => ({
              bone,
              localRotation: chest(step).worldRotation,
              worldPosition: onChest(step, { x: 0, y: 0.1 + armRadius - 0.03, z: end === 0 ? 0.15 : -0.15 }),
              worldRotation: chest(step).worldRotation,
            })),
          ],
        },
      ],
    }));
    /** The deepest any particle reaches into its back-stop sphere over the run, metres. */
    const depth = (backStop: boolean, arm: boolean): number => {
      const skin = chestSkin(Array.from({ length: columns * rows }, (_, particle) => particle), 0.3, radius);
      const domain: IAutoMovieSoftBodyDomain = {
        ...base,
        skin: backStop ? skin : { ...skin, particles: skin.particles.map((particle) => ({ ...particle, backStop: null })) },
        colliders: arm
          ? [{ kind: "body-capsule", id: "arm", actor: "actor", capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: armRadius } }]
          : [],
      };
      assert.ok(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success);
      const simulate = AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({ domain, subjectIndex: 0, maxSubjects: 1 });
      let deepest: number = -Infinity;
      for (let step: number = 1; step <= steps; ++step) {
        const positions = simulate({ step, frames: frames.slice(0, step + 1) }).state.positions;
        // The rigid chest carries the sheet's up normal and every rest point; each sphere sits one radius below.
        const { worldRotation } = chest(step);
        const normal = AutoMovieEngineQuaternion.rotateVector(worldRotation, { x: 0, y: 1, z: 0 });
        for (let particle: number = 0; particle < columns * rows; ++particle) {
          const surface = onChest(step, {
            x: base.rest[particle * 3]! - bind.x,
            y: base.rest[particle * 3 + 1]! - bind.y,
            z: base.rest[particle * 3 + 2]! - bind.z,
          });
          const centre: number[] = [surface.x - normal.x * radius, surface.y - normal.y * radius, surface.z - normal.z * radius];
          deepest = Math.max(deepest, radius - AutoMovieEngineSoftBody.softBodyParticleDistance([...positions.slice(particle * 3, particle * 3 + 3), ...centre], 0, 1));
        }
      }
      return deepest;
    };
    assert.ok(depth(false, false) > 0.01, "without a back stop the sheet sinks into the body");
    assert.ok(depth(true, false) <= 1e-12, "the back stop keeps it out at every step");
    assert.ok(depth(true, true) <= 1e-12, "and holds under the arm capsule's push");
  });

  it("uses both unit face normals at a folded skin's shared corner, and the sole remaining face otherwise", () => {
    const [dt, radius] = [1 / 64, 0.5];
    const panel = softPanel({ columns: 2, rows: 2 });
    const boundaries: IAutoMovieSoftBodyBoundarySample[] = [0, 1].map((step) => ({
      step,
      anchors: [],
      capsules: [],
      bones: [chestBone({ x: 0, y: 0, z: 0 })],
    }));
    /** Particle 0 after one step under diagonal gravity, with particle 2 at `corner`. */
    const shared = (particles: readonly number[], corner: IAutoMovieVector3): number[] =>
      AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries({
        ...panel,
        rest: [0, 0, 0, 1, 0, 0, corner.x, corner.y, corner.z, 0, 0, 1],
        solver: { ...panel.solver, fixedStepDuration: dt, gravity: { x: 64, y: 64, z: 0 }, iterations: 1, stiffness: { structural: 0, shear: 0, bend: 0 } },
        skin: chestSkin(particles, 1, radius),
      })(1, boundaries).positions.slice(0, 3);
    // The face normals are -y and -x; gravity moves the corner along their bisector and the back stop returns it.
    assert.ok(shared([3, 1, 0, 2], { x: 0, y: 1, z: 0 }).every((value) => nclose(value, 0, 1e-12)));
    // With only the -y face, (dt, dt, 0) projects onto the half-metre sphere about (0, 1/2, 0).
    const length: number = Math.hypot(dt, dt - radius);
    const expected: number[] = [(dt * radius) / length, radius + ((dt - radius) * radius) / length, 0];
    for (const observed of [shared([3, 1, 0], { x: 0, y: 1, z: 0 }), shared([3, 1, 0, 2], { x: 0, y: 0, z: 0.5 })])
      assert.ok(observed.every((value, axis) => nclose(value, expected[axis]!, 1e-12)), "absent or collapsed face");
  });

  it("places each integration's back stops from its own boundary, a rewound step included", () => {
    const panel = softPanel({ columns: 2, rows: 2, axisV: { x: 0, y: 0, z: -1 } });
    const begin = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries({
      ...panel,
      solver: { ...panel.solver, gravity: { x: 0, y: 0, z: 0 }, iterations: 4, stiffness: { structural: 0, shear: 0, bend: 0 } },
      skin: chestSkin([0, 1, 2, 3], Infinity, 0.5),
    });
    const at = (step: number, y: number): IAutoMovieSoftBodyBoundarySample => ({ step, anchors: [], capsules: [], bones: [chestBone({ x: 0, y, z: 0 })] });
    // The flat panel's normal is +y, so each sphere's top is the chest height.
    const [first, second] = [begin(at(0, 0)), begin(at(0, 0))];
    first.advance(at(1, 0.125));
    second.advance(at(1, 0.5));
    assert.ok(nclose(first.read().positions[1]!, 0.125, 1e-12));
    first.advance(at(2, 0.375), null, true);
    assert.ok(nclose(first.read().positions[1]!, 0.375, 1e-12));
    first.rewind();
    first.advance(at(2, 0.5));
    assert.ok(nclose(first.read().positions[1]!, 0.5, 1e-12));
    assert.ok(nclose(second.read().positions[1]!, 0.5, 1e-12));
  });
});

describe("AutoMovieEngineSoftBody.prepareSoftBodyHeldLoads", () => {
  it("gives held particles their tether and dihedral shares, lambda grad / dt^2", () => {
    // Particles 0-3 form one bend in z = 0: shared edge 0-1 of unit length, 2 and 3
    // at (1/2, +-1, 0), so grad2 = (0, 0, 1) and grad0 = (0, 0, -1). Particle 5 hangs
    // 2 m below its tether root 4. At dt = 1/2, 1 / dt^2 = 4: the bend's lambda 1/4
    // pushes held 0 and 2 by -+1 N in z, and the tether's lambda -1/2 pulls root 4 by -2 N in y.
    const loads = AutoMovieEngineSoftBody.prepareSoftBodyHeldLoads({
      columns: 6,
      rows: 1,
      restLength: new Float64Array(6 * 12).fill(-1),
      dt: 0.5,
      vertices: Int32Array.of(0, 1, 2, 3),
    })({
      position: Float64Array.of(0, 0, 0, 1, 0, 0, 0.5, 1, 0, 0.5, -1, 0, 3, 0, 0, 3, -2, 0),
      inverseMass: Float64Array.of(0, 1, 0, 1, 0, 1),
      lambda: new Float64Array(6 * 12),
      tethers: { root: Int32Array.of(-1, -1, -1, -1, -1, 4), lambda: Float64Array.of(0, 0, 0, 0, 0, -0.5) },
      bendLambda: Float64Array.of(0.25),
    });
    assert.deepEqual(
      Array.from(loads.entries()).filter(([, load]) => load !== undefined),
      [
        [0, { x: 0, y: 0, z: -1 }],
        [2, { x: 0, y: 0, z: 1 }],
        [4, { x: 0, y: -2, z: 0 }],
      ],
    );
  });

  it("loads a tethered anchor with a settled one-sweep cord's weight, divided by the step's drag", () => {
    // Each step's prediction drops a free particle g dt^2 / (1 + dt drag) and the
    // constraints lift it back, so the anchor bears (rows - 1) m g / (1 + dt drag);
    // at one sweep the tethers carry the share the stretched edges leave.
    const [rows, dt, drag] = [6, 1 / 60, 10];
    const cord = softPanel({
      columns: 1,
      rows,
      spacing: { u: 0.1, v: 0.1 },
      overrides: {
        solver: {
          fixedStepDuration: dt,
          gravity: { x: 0, y: -G, z: 0 },
          drag,
          iterations: 1,
          stiffness: { structural: 1, shear: 1, bend: 1 },
          compliance: { structural: 0, shear: 0, bend: 0 },
          referenceSpeed: 1,
          maxSteps: 600,
        },
        mass: new Array(rows).fill(1),
        anchors: [{ id: "top", particle: 0, position: null }],
        tethers: { distance: "geodesic", stretch: 1 },
      },
    });
    let last: IAutoMovieVector3 | undefined;
    AutoMovieEngineSoftBody.prepareSimulateSoftBodyCore(cord, null)(600, null, {
      step: (_step, _positions, _velocities, held) => {
        last = held[0];
      },
    });
    const weight: number = ((rows - 1) * G) / (1 + dt * drag);
    assert.ok(last !== undefined && nclose(last.y, -weight, 1e-6 * weight) && nclose(last.x, 0, 1e-9) && nclose(last.z, 0, 1e-9));
  });
});
