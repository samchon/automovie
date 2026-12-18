import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionJointTiming } from "@automovie/interface";

import type {
  IAgreeMotionJointTimingRole,
} from "./IAgreeMotionJointTimingRole";
import { agreeMotionJointTiming } from "./agreeMotionJointTiming";
import { requireMotionValue } from "../test/motions/requireMotionValue";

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

    const agreed: IAutoMovieMotionJointTiming = requireMotionValue(agreeMotionJointTiming([
      helped,
      helper,
    ]));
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

    const turned: IAutoMovieMotionJointTiming = requireMotionValue(agreeMotionJointTiming([
      helped,
      {
        ...helper,
        needs: [
          { name: "clasped", least: 0.9 },
          { name: "turned", least: 0.3 },
          { name: "standing", least: 0.4 },
        ],
      },
    ]));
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
    const late = requireMotionValue(agreeMotionJointTiming([
      helped,
      { ...helper, start: 5, needs: [{ name: "standing", least: 0.4 }] },
    ]));
    assert.equal(late.phases[0]!.end, 5, "the first phase waits for every role to set out");
    assert.ok(nclose(late.phases[1]!.end, 5.55, 1e-12));

    function refusedOnNeeds(roles: IAgreeMotionJointTimingRole[]): boolean {
      const result: ReturnType<typeof agreeMotionJointTiming> = agreeMotionJointTiming(roles);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.location?.subject, "helper");
      assert.equal(result.errors[0]?.location?.filmTime, 2.2);
      return result.errors[0]?.kind === "parameter" && result.errors[0]?.axis === "needs";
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
    for (const least of [Infinity, NaN])
      assert.ok(
        refusedOnNeeds([
          helped,
          { ...helper, needs: [{ name: "clasped", least }] },
        ]),
        "an unbounded need cannot become a shared phase ending",
      );
    for (const blocked of [
      [{ left: 2, right: 1 }],
      [{ left: 1, right: 1 }],
      [{ left: NaN, right: null }],
      [{ left: 1, right: Infinity }],
    ])
      assert.ok(
        refusedOnNeeds([
          helped,
          { ...helper, needs: [{ name: "clasped", least: 0.9, blocked }] },
        ]),
        "a gap must have increasing finite ends",
      );
  },
);

test("moves a shared phase past every role's gap and names the roles that leave none", () => {
  const swinging: IAgreeMotionJointTimingRole = {
    subject: "swinging",
    start: 2,
    needs: [
      { name: "meet", least: 0.5, blocked: [{ left: 0.75, right: 1.5 }] },
      { name: "return", least: 0.25, blocked: [{ left: 0.5, right: 1 }] },
    ],
  };
  const waiting: IAgreeMotionJointTimingRole = {
    subject: "waiting",
    start: 2.5,
    needs: [
      { name: "meet", least: 0.5 },
      { name: "return", least: 0.75, blocked: [{ left: 0.75, right: 1.25 }] },
    ],
  };
  for (const roles of [[swinging, waiting], [waiting, swinging]])
    assert.deepEqual(
      requireMotionValue(agreeMotionJointTiming(roles)).phases,
      [
        // waiting arrives at 3.0 s, 1.0 s after swinging set out and inside
        // its gap, so both meet at 2 + 1.5 s.
        { name: "meet", start: 2, end: 3.5 },
        // 0.75 s is inside swinging's gap, whose end at 1 s is inside
        // waiting's, so the phase lasts 1.25 s.
        { name: "return", start: 3.5, end: 4.75 },
      ],
      "either role order gives the same agreement",
    );

  const limited: IAgreeMotionJointTimingRole = {
    subject: "limited",
    start: 2,
    needs: [{ name: "meet", least: 0.25, blocked: [{ left: 1, right: null }] }],
  };
  assert.equal(
    requireMotionValue(agreeMotionJointTiming([limited, waiting])).phases[0]!.end,
    3,
    "the end of a greatest length can still be taken",
  );
  const refused: ReturnType<typeof agreeMotionJointTiming> =
    agreeMotionJointTiming([{ ...waiting, start: 2.75 }, limited]);
  assert.ok(!refused.success);
  assert.equal(refused.errors.length, 1);
  assert.equal(refused.errors[0]!.kind, "participant");
  assert.equal(refused.errors[0]!.axis, "roles");
  assert.equal(refused.errors[0]!.location?.subject, "limited");
  assert.deepEqual(refused.errors[0]!.value, ["waiting", "limited"]);
  assert.match(refused.errors[0]!.reason, /"meet".*waiting.*limited can take at least 0.25 s, at most 1 s/);
});
