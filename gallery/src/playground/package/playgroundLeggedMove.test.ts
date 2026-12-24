import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieModelPart,
  IAutoMovieMotionTrajectory,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieMotionQuadrupedGait } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { GALLERY_GAITS } from "../data/GALLERY_GAITS";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playgroundLeggedMove } from "./playgroundLeggedMove";
import { slowestPace } from "./slowestPace";

/** A producer, its parameters, its gaits and the speed it travels at. */
type Walker = [string, IPlaygroundComposition.IObjectParameters, AutoMovieMotionQuadrupedGait.ITable, number];

const WALKERS: readonly Walker[] = [
  ["createHorse", SceneBuild.stock("horse", "saddledHorse", 0, 0).params!, GALLERY_GAITS.equine, 3.5],
  ["createDog", { mass: 22 }, GALLERY_GAITS.dog, slowestPace(GALLERY_GAITS.dog)],
  ["createOx", SceneBuild.stock("ox", "ox", 0, 0, 0, { mass: 300 }).params!, GALLERY_GAITS.ox, slowestPace(GALLERY_GAITS.ox)],
];

for (const [producer, params, gait, speed] of WALKERS)
  test(`every foot of ${producer} rests on the ground when it lands`, (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const animal: ArchetypeRegistry.Model = ArchetypeRegistry.build(producer, { ...params, id: producer }, 7, compiler);
      const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 9 }],
        cruise: speed,
        startSpeed: speed,
        endSpeed: speed,
      };
      const moved: ReturnType<typeof playgroundLeggedMove> =
        playgroundLeggedMove(animal, trajectory, producer, gait, compiler);
      assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
      for (const { effector } of gait.limbs) {
        const landings: ArchetypeRegistry.IInstant[] = moved.value.instants.filter(
          ({ label, seconds }): boolean => label.startsWith(`${effector}On`) && seconds > 0,
        );
        assert.ok(landings.length > 0, `${effector} never lands`);
        for (const { label, seconds } of landings) {
          const sample: ArchetypeRegistry.ISample = moved.value.at(seconds);
          const foot: IAutoMovieModelPart | undefined =
            sample.archetype?.parts.find(({ id }): boolean => id === `${effector}Pastern`);
          assert.ok(foot !== undefined, `${effector} has no drawn foot`);
          const height: number = lowest(foot, sample.placement);
          assert.ok(Math.abs(height) <= 0.001, `${label} at ${seconds} s leaves the foot at ${height} m`);
        }
      }
    } finally {
      compiler.close();
    }
  });

/** The height of the lowest world point of a rod, its radius included. */
function lowest(part: IAutoMovieModelPart, frame: IAutoMovieTransform): number {
  assert.ok(part.transform && part.geometry.type === "primitive");
  const { shape } = part.geometry;
  assert.ok(shape.type === "capsule" || shape.type === "cylinder");
  const axis = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.multiply(frame.rotation, part.transform.rotation),
    { x: 0, y: 1, z: 0 },
  );
  const middle: number = AutoMovieGeometryRigidTransform.preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  })(part.transform.translation).y;
  return middle
    - (Math.abs(axis.y) * shape.height) / 2
    - shape.radius * (shape.type === "capsule" ? 1 : Math.hypot(axis.x, axis.z));
}
