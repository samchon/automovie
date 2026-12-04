import type { IAutoMovieMotionJointTiming } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import type {
  IAgreeMotionJointTimingRole,
} from "../../internal/authored-motion-timing/IAgreeMotionJointTimingRole";
import { agreeMotionJointTiming } from "../../internal/authored-motion-timing/agreeMotionJointTiming";

test(
  "agrees shared phase endings and refuses inconsistent or invalid role timing",
  () => {
    const helped: IAgreeMotionJointTimingRole = {
      subject: "helped",
      start: 2.0,
      needs: [
        { name: "clasped", least: 0.55 },
        { name: "standing", least: 0.55 },
        { name: "seated", least: 0.5 },
      ],
    };
    const helper: IAgreeMotionJointTimingRole = {
      subject: "helper",
      start: 2.2,
      needs: [
        { name: "clasped", least: 0.9 },
        { name: "standing", least: 0.4 },
        { name: "seated", least: 0.6 },
      ],
    };

    const agreed: IAutoMovieMotionJointTiming = agreeMotionJointTiming([
      helped,
      helper,
    ]);
    const expected: IAutoMovieMotionJointTiming.IPhase[] = [
      { name: "clasped", start: 2.0, end: 3.1 },
      { name: "standing", start: 3.1, end: 3.65 },
      { name: "seated", start: 3.65, end: 4.25 },
    ];
    assert.ok(
      agreed.phases.length === expected.length &&
      agreed.phases.every(
        (p: IAutoMovieMotionJointTiming.IPhase, i: number): boolean =>
          p.name === expected[i]!.name &&
          nclose(p.start, expected[i]!.start, 1e-12) &&
          nclose(p.end, expected[i]!.end, 1e-12),
      ),
      "each phase lasts its slowest role's need",
    );
    assert.deepEqual(
      agreed.starts,
      {
        helped: 2.0,
        helper: 2.2,
      },
      "set-out seconds",
    );

    const turned: IAutoMovieMotionJointTiming = agreeMotionJointTiming([
      helped,
      {
        ...helper,
        needs: [
          { name: "clasped", least: 0.9 },
          { name: "turned", least: 0.3 },
          { name: "standing", least: 0.4 },
        ],
      },
    ]);
    assert.deepEqual(
      turned.phases.map(
        (p: IAutoMovieMotionJointTiming.IPhase): string => p.name,
      ),
      ["clasped", "turned", "standing", "seated"],
      "a lone phase follows its predecessor",
    );
    assert.ok(
      nclose(turned.phases[1]!.end - turned.phases[1]!.start, 0.3, 1e-12),
      "a lone phase lasts its one need",
    );

    function refusedOnNeeds(roles: IAgreeMotionJointTimingRole[]): boolean {
      try {
        agreeMotionJointTiming(roles);
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "needs"
        );
      }
    }
    assert.ok(
      refusedOnNeeds([
        helped,
        {
          ...helper,
          needs: [
            { name: "standing", least: 0.4 },
            { name: "clasped", least: 0.9 },
          ],
        },
      ]),
      "phases in different orders are refused",
    );
    assert.ok(
      refusedOnNeeds([
        helped,
        { ...helper, needs: [{ name: "clasped", least: -0.1 }] },
      ]),
      "a negative need is refused",
    );
  },
);
