import assert from "node:assert/strict";
import { AutoMovieCoreFraming, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieEnvironment,
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";

describe("createLivingRoomKit", (): void => {
  test("keeps the gap from the sofa to the table and again from the table to the armchairs", (): void => {
    for (const tableGap of [0.45, 0.7])
      for (const seed of [1, 2, 3]) {
        const result = AutoMovieArchetypeEnvironment.create({
          id: "flat",
          seed,
          items: {
            room: {
              use: AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({
                room: { width: 6, depth: 6 },
                tableGap,
              }),
            },
          },
        });
        assert.ok(result.success, JSON.stringify(result));
        // The sofa stands on the -z wall and faces +Z.
        const [sofa, coffee] = [span(result.value, "sofa"), span(result.value, "coffee")];
        const label: string = `gap ${tableGap}, seed ${seed}`;
        assert.ok(
          Math.abs(coffee.min - sofa.max - tableGap) < 1e-9,
          `${label}: sofa to table ${coffee.min - sofa.max}`,
        );
        for (const role of ["armchair-left", "armchair-right"]) {
          const armchair = span(result.value, role);
          assert.ok(
            Math.abs(armchair.min - coffee.max - tableGap) < 1e-9,
            `${label}: table to ${role} ${armchair.min - coffee.max}`,
          );
        }
      }
  });
});

/** A piece's world extent along Z. */
function span(
  environment: IAutoMovieEnvironment,
  role: string,
): { min: number; max: number } {
  const model: IAutoMovieModel = environment.runtime.models.find(
    (candidate: IAutoMovieModel): boolean => candidate.id === `flat/room/${role}`,
  )!;
  const rest: IAutoMoviePropBox = AutoMovieCoreFraming.computeModelRestExtent(model)!;
  const frame: IAutoMovieTransform = environment.anchors[`room/${role}`]!;
  const zs: number[] = [];
  for (const x of [rest.min.x, rest.max.x])
    for (const z of [rest.min.z, rest.max.z]) {
      const turned: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        frame.rotation,
        { x, y: 0, z },
      );
      zs.push(frame.translation.z + turned.z);
    }
  return { min: Math.min(...zs), max: Math.max(...zs) };
}
