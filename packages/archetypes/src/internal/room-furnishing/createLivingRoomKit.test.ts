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
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createLivingRoomKit", (): void => {
  test("keeps the gap from the sofa to the table, again to the armchairs, and between them about the sofa", (): void => {
    for (const tableGap of [0.45, 0.7])
      for (const seed of [1, 2, 3]) {
        const result = AutoMovieArchetypeEnvironment.create({
          id: "flat",
          entries: [
            {
              id: "room",
              content: requireArchetypeFixture(
                AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(
                  { room: { width: 6, depth: 6 }, tableGap },
                  deriveArchetypeSeed(seed, "flat/room"),
                ),
              ),
            },
          ],
        });
        assert.ok(result.success, JSON.stringify(result));
        // The sofa stands on the -z wall and faces +Z.
        const [sofa, coffee] = [span(result.value, "sofa", "z"), span(result.value, "coffee", "z")];
        const label: string = `gap ${tableGap}, seed ${seed}`;
        assert.ok(
          Math.abs(coffee.min - sofa.max - tableGap) < 1e-9,
          `${label}: sofa to table ${coffee.min - sofa.max}`,
        );
        for (const role of ["armchair-left", "armchair-right"]) {
          const armchair = span(result.value, role, "z");
          assert.ok(
            Math.abs(armchair.min - coffee.max - tableGap) < 1e-9,
            `${label}: table to ${role} ${armchair.min - coffee.max}`,
          );
        }
        // Across the room, the armchairs stand the gap apart about the sofa's middle.
        const middle: number = (({ min, max }) => (min + max) / 2)(
          span(result.value, "sofa", "x"),
        );
        const [left, right] = [
          span(result.value, "armchair-left", "x"),
          span(result.value, "armchair-right", "x"),
        ];
        assert.ok(
          Math.abs(right.min - left.max - tableGap) < 1e-9,
          `${label}: between the armchairs ${right.min - left.max}`,
        );
        assert.ok(
          Math.abs(middle - left.max - (right.min - middle)) < 1e-9,
          `${label}: about the sofa's middle ${middle - left.max} and ${right.min - middle}`,
        );
      }
  });
});

/** A piece's world extent along one floor axis. */
function span(
  environment: IAutoMovieEnvironment,
  role: string,
  axis: "x" | "z",
): { min: number; max: number } {
  const model: IAutoMovieModel = environment.runtime.models.find(
    (candidate: IAutoMovieModel): boolean => candidate.id === `flat/room/${role}`,
  )!;
  const rest: IAutoMoviePropBox = AutoMovieCoreFraming.computeModelRestExtent(model)!;
  const frame: IAutoMovieTransform = environment.anchors[`room/${role}`]!;
  const values: number[] = [];
  for (const x of [rest.min.x, rest.max.x])
    for (const z of [rest.min.z, rest.max.z]) {
      const turned: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        frame.rotation,
        { x, y: 0, z },
      );
      values.push(frame.translation[axis] + turned[axis]);
    }
  return { min: Math.min(...values), max: Math.max(...values) };
}
