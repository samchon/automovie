import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readLeggedAttitudeDegrees } from "../leggedFittedArticulation-operations/readLeggedAttitudeDegrees";
import { prepareAdvance } from "./prepareAdvance";
import { prepareLeggedArticulationProjection } from "./prepareLeggedArticulationProjection";
import { prepareLeggedReachAdjustment } from "./prepareLeggedReachAdjustment";

const IDENTITY: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: IDENTITY,
};
const AXES = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 0, y: 1, z: 0 },
} as const;

describe("prepareLeggedReachAdjustment", () => {
  test("converges on a clinically boxed multi-link chain with locked hinge axes", () => {
    const chain: readonly IAutoMovieMotionChain.ILink[] = [
      {
        link: "hip",
        rest: { position: { x: 0, y: 1.0, z: 0 }, rotation: IDENTITY },
        axes: AXES,
        limit: {
          type: "clinical",
          constraint: {
            flexion: { min: -60, max: 60 },
            abduction: { min: -20, max: 20 },
            twist: { min: -15, max: 15 },
          },
        },
      },
      {
        link: "knee",
        rest: { position: { x: 0, y: -0.4, z: 0.05 }, rotation: IDENTITY },
        axes: AXES,
        limit: {
          type: "clinical",
          constraint: {
            flexion: { min: -90, max: 10 },
            abduction: null,
            twist: null,
          },
        },
      },
      {
        link: "hock",
        rest: { position: { x: 0, y: -0.35, z: -0.08 }, rotation: IDENTITY },
        axes: AXES,
        limit: {
          type: "clinical",
          constraint: {
            flexion: { min: -10, max: 90 },
            abduction: null,
            twist: null,
          },
        },
      },
      {
        link: "hoof",
        rest: { position: { x: 0, y: -0.2, z: 0 }, rotation: IDENTITY },
        axes: AXES,
        limit: {
          type: "clinical",
          constraint: {
            flexion: { min: -45, max: 45 },
            abduction: { min: -10, max: 10 },
            twist: { min: -10, max: 10 },
          },
        },
      },
    ];
    const point: IAutoMovieVector3 = { x: 0, y: -0.05, z: 0 };
    const advances = chain.map(({ rest }) => prepareAdvance(rest));
    const project = prepareLeggedArticulationProjection(chain);
    const length: number = chain
      .slice(1)
      .reduce((sum, link) => sum + AutoMovieEngineVector3.length(link.rest.position), 0);

    // Build an admitted target pose inside all joint limits.
    const compose = AutoMovieEngineKinematics.prepareJointToQuaternion(AXES);
    const desiredTurns: readonly IAutoMovieQuaternion[] = [
      compose({ flexion: 22, abduction: 5, twist: -3 }),
      compose({ flexion: -42, abduction: 0, twist: 0 }),
      compose({ flexion: 30, abduction: 0, twist: 0 }),
      compose({ flexion: -10, abduction: -4, twist: 2 }),
    ];
    const forward = (turns: readonly IAutoMovieQuaternion[]): IAutoMovieRigidTransform => {
      let frame: IAutoMovieRigidTransform = ORIGIN;
      for (let i: number = 0; i < advances.length; ++i)
        frame = advances[i]!(frame, turns[i]!);
      return {
        position: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
        ),
        rotation: frame.rotation,
      };
    };
    const target: IAutoMovieRigidTransform = forward(desiredTurns);

    for (const rigid of [true, false]) {
      const adjust = prepareLeggedReachAdjustment(project, advances, point, length, chain, rigid);
      const solved = adjust(ORIGIN, target, [IDENTITY, IDENTITY, IDENTITY, IDENTITY]);
      const reached: IAutoMovieRigidTransform = forward(solved);
      const positionError: number = AutoMovieEngineVector3.distance(reached.position, target.position);
      const attitudeError: number = readLeggedAttitudeDegrees(reached.rotation, target.rotation);
      assert.ok(
        positionError <= AutoMovieEngineFilmTolerance.REFINEMENT,
        `rigid=${rigid} position miss ${positionError} m`,
      );
      assert.ok(
        attitudeError <= AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
        `rigid=${rigid} attitude miss ${attitudeError} deg`,
      );
      // Verify all solved rotations stay inside their clinical box limits.
      const decompose = AutoMovieEngineKinematics.prepareDecomposeJointRotation(AXES);
      for (let i: number = 0; i < chain.length; ++i) {
        const limit = chain[i]!.limit;
        if (limit.type !== "clinical") continue;
        const angles = decompose(solved[i]!);
        const c = limit.constraint;
        const check = (value: number, range: { min: number; max: number } | null, label: string): void => {
          const min: number = range?.min ?? 0;
          const max: number = range?.max ?? 0;
          assert.ok(value >= min - 1e-6 && value <= max + 1e-6, `${label}: ${value} outside [${min}, ${max}]`);
        };
        check(angles.flexion, c.flexion, `${chain[i]!.link}.flexion`);
        check(angles.abduction, c.abduction, `${chain[i]!.link}.abduction`);
        check(angles.twist, c.twist, `${chain[i]!.link}.twist`);
      }
    }
  });
});
