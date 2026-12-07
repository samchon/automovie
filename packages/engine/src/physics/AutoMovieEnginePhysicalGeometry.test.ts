import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAuditPhysicalOutcomes,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalGeometry as Geometry,
  AutoMovieEnginePhysicalSimulation,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

/**
 * How far a native clearance query may stand from the closed-form height,
 * metres: the query's iterative distance stops within ten micrometres.
 */
const CLEARANCE: number = 1e-5;

describe("AutoMovieEnginePhysicalGeometry.prepare", (): void => {
  /**
   * Native geometry finds penetrations and reads a rotated box's clearance. Its
   * contact receipts have no measured impulse and cannot satisfy an outcome that
   * requires solver contact.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Checks that native geometry reads overlap and clearance without manufacturing solver impulse.
   * @evidence contracts/development/testing.md#behavioral-verification Queries spheres, a quarter-turned box and a floor, then feeds the sphere receipt to a solver-authority outcome audit.
   * @evidence contracts/development/testing.md#independent-expectations Radius 0.1 m gives overlap at separation 0.15 m and a miss at 0.25 m. The box's rotated vertical extent leaves 0.775 m clearance, and a geometric receipt cannot satisfy the solver promise.
   */
  test("native geometry finds penetrations and reads a rotated box's clearance", async (): Promise<void> => {
    const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
      await Geometry.prepare();
    const sphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "surface",
      radius: 0.1,
      material: "solid",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    function collider(
      body: string,
      x: number,
    ): IAutoMoviePreparePhysicalGeometry.ICollider {
      return {
        body,
        bone: "root",
        shape: sphere,
        pose: {
          position: { x, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      };
    }
    const hit: ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]> =
      geometry.contact(collider("a", 0), collider("b", 0.15), 1);
    assert.ok(hit !== null &&
        hit.separation < 0 &&
        hit.impulse === null &&
        geometry.contact(collider("a", 0), collider("b", 0.25), 1) === null, "geometry contacts surfaces without inventing impulse");
    const box: IAutoMoviePreparePhysicalGeometry.ICollider = {
      body: "box",
      bone: "root",
      shape: {
        id: "box",
        kind: "box",
        halfExtents: { x: 0.225, y: 0.27, z: 0.108 },
        material: "solid",
        transform: sphere.transform,
      },
      pose: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    };
    const floor: IAutoMoviePreparePhysicalGeometry.ICollider = {
      body: "floor",
      bone: "root",
      shape: {
        id: "floor",
        kind: "box",
        halfExtents: { x: 20, y: 0.5, z: 20 },
        material: "solid",
        transform: sphere.transform,
      },
      pose: {
        position: { x: 0, y: -0.5, z: 0 },
        rotation: sphere.transform.rotation,
      },
    };
    const clearance: ReturnType<
      IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
    > = geometry.contact(box, floor, 0, 1);
    assert.ok(Math.abs(geometry.minimumY(box) - 0.775) < PhysicalTolerance.ROUNDING &&
        clearance !== null &&
        Math.abs(clearance.separation - 0.775) < CLEARANCE &&
        clearance.normal.y < -0.999 &&
        clearance.impulse === null &&
        geometry.contact(box, floor, 0) === null, "a quarter-turn swaps the vertical box extent without inventing floor overlap");
    const outcome: IAutoMovieAuditPhysicalOutcomes.IFinding[] =
      AutoMovieEnginePhysicalSimulation.auditOutcomes({
        actions: [
          {
            id: "planned-hit",
            time: 1,
            tolerance: 0.01,
            actor: "a",
            target: "b",
            actorShapes: ["surface"],
            targetShapes: ["surface"],
            expected: "contact",
            source: "solver",
          },
        ],
        contacts: hit ? [hit] : [],
        falls: [],
        observedFalls: {},
        missDistance: (): number => 0.05,
        allowUnplanned: (): boolean => true,
      });
    assert.ok(outcome.some(
          (finding: (typeof outcome)[number]): boolean =>
            finding.actionId === "planned-hit" && finding.missDistance === 0.05,
        ), "a solver promise fails loudly on geometric evidence");
  });
});
