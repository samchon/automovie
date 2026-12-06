import type {
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Preparing an act assembles its public records and refuses contradictory parts.
 *
 * Scenarios:
 *
 * 1. A two-second act retains phase and authored events, the decisive event,
 *    physical window, claims, defaults, attachments, launch, forces, contacts,
 *    joint limits and end base. Cues are ordered by time, entity and name.
 * 2. Conflicting modifiers, claims, tools, joint limits, force windows,
 *    subjects, bases, flights, inputs and a missing decisive event identify
 *    the offending field.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each reported field, the law wrapper and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts of in-memory parts and reads the plans' records and the refusals' fields.
 * @evidence contracts/development/testing.md#independent-expectations The expected records are the parts' own inputs in list order with their tags removed; the refusal axes are the parts' positions.
 */
export async function test_motions_authoring_act_report(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const base = preparedMotion.part();
  const phases =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: 1.2, fixed: true, event: false },
        { name: "taken", length: 0.8, fixed: true },
      ],
    });
  const giver: IAutoMovieMotionHumanPreparedPart = preparedMotion.part({
    events: [{ name: "closed", time: 1.4 }],
    claims: [claim("cup", "handle", 0.5, 2)],
    defaults: [
      {
        key: "grip.closure",
        value: 0.2,
        unit: "s",
        source: {
          type: "provisional",
          missing: "closure time across grasp widths",
        },
        overridden: false,
      },
    ],
    holds: [{ side: "right", prop: "cup", start: 0.6 }],
    wields: { prop: "cup", side: "right", tip: "rim" },
    forces: [PULL],
  });
  const sitter: IAutoMovieMotionHumanPreparedPart = preparedMotion.part({
    claims: [claim("chair", "seat", 0, 2)],
    defaults: [
      {
        key: "contact.point",
        value: 0.01,
        unit: "m",
        source: { type: "cited", citation: "a study, table 1" },
        overridden: true,
      },
    ],
    wears: [{ prop: "hat", bone: "head", start: 0 }],
    launches: [
      {
        prop: "ball",
        time: 1.5,
        point: { x: 0, y: 1, z: 0 },
        velocity: { x: 0, y: 2, z: 1 },
      },
    ],
    cues: [
      { entity: "horse", name: "legAid", time: 1.2 },
      { entity: "dog", name: "halt", time: 1.2 },
      { entity: "horse", name: "halt", time: 0.4 },
    ],
    flights: 1,
    limits: [elbow(0, 140, 0.5, 1.5)],
    ends: { kind: "lying" },
    contacts: [PLANT],
  });
  const act: IAutoMovieMotionHumanAuthoring.IPrepare = {
    phases,
    base,
    parts: [giver, sitter],
    decisive: "taken",
    physicalWindow: { start: 1.2, end: 1.6 },
  };
  const plan =
    AutoMovieMotionHumanAuthoring.prepare(context, act);
  TestValidator.equals(
    "the parts' records reach the plan in list order, untagged",
    {
      events: plan.events,
      contact: plan.decisive,
      physicalWindow: plan.physicalWindow,
      claims: plan.claims,
      defaults: plan.defaults,
      holds: plan.holds,
      wears: plan.wears,
      wields: plan.wields,
      cues: plan.cues,
      launches: plan.launches,
      flights: plan.flights,
      limits: plan.limits,
      forces: plan.forces,
      base: plan.ends,
      contacts: plan.contacts,
    },
    {
      events: [
        { name: "taken", time: 1.2 },
        { name: "closed", time: 1.4 },
      ],
      contact: "taken",
      physicalWindow: { start: 1.2, end: 1.6 },
      claims: [claim("cup", "handle", 0.5, 2), claim("chair", "seat", 0, 2)],
      defaults: [
        {
          key: "grip.closure",
          value: 0.2,
          unit: "s",
          source: {
            type: "provisional",
            missing: "closure time across grasp widths",
          },
          overridden: false,
        },
        {
          key: "contact.point",
          value: 0.01,
          unit: "m",
          source: { type: "cited", citation: "a study, table 1" },
          overridden: true,
        },
      ],
      holds: [{ side: "right", prop: "cup", start: 0.6 }],
      wears: [{ prop: "hat", bone: "head", start: 0 }],
      wields: { prop: "cup", side: "right", tip: "rim" },
      cues: [
        { entity: "horse", name: "halt", time: 0.4 },
        { entity: "dog", name: "halt", time: 1.2 },
        { entity: "horse", name: "legAid", time: 1.2 },
      ],
      launches: [
        {
          prop: "ball",
          time: 1.5,
          point: { x: 0, y: 1, z: 0 },
          velocity: { x: 0, y: 2, z: 1 },
        },
      ],
      flights: 1,
      limits: [elbow(0, 140, 0.5, 1.5)],
      forces: [PULL],
      base: { kind: "lying" },
      contacts: [PLANT],
    },
  );

  const refused = (
    title: string,
    parts: IAutoMovieMotionHumanPreparedPart[],
    kind: IAutoMovieMotionHumanRefusal.Kind,
    axis: string,
    decisive?: string,
  ): void => {
    const found = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base,
        parts,
        ...(decisive === undefined ? {} : { decisive }),
      }),
    );
    TestValidator.predicate(
      title,
      found !== null &&
        found.kind === kind &&
        found.axis === axis &&
        !found.fix.includes(". "),
    );
  };
  refused(
    "a repeated modifier name",
    [
      preparedMotion.part({ modifiers: ["nod"] }),
      preparedMotion.part({ modifiers: ["nod"] }),
    ],
    "parameter",
    "parts[1].modifiers[0].name",
  );
  refused(
    "two parts on one slot at once",
    [
      preparedMotion.part({ claims: [claim("cup", "handle", 0, 1)] }),
      preparedMotion.part({ claims: [claim("cup", "handle", 0.5, 1.5)] }),
    ],
    "affordance",
    "parts[1].claims[0]",
  );
  refused(
    "two tools",
    [
      preparedMotion.part({
        wields: { prop: "spoon", side: "right", tip: "tip" },
      }),
      preparedMotion.part({
        wields: { prop: "fork", side: "left", tip: "tip" },
      }),
    ],
    "parameter",
    "parts[1].wields",
  );
  refused(
    "two windows narrowing one joint to no shared angle",
    [
      preparedMotion.part({ limits: [elbow(0, 40, 0, 1)] }),
      preparedMotion.part({ limits: [elbow(90, 140, 0.5, 2)] }),
    ],
    "parameter",
    "limits[1].joints.rightLowerArm.flexion",
  );
  refused(
    "a force past the action's end",
    [preparedMotion.part({ forces: [{ ...PULL, end: 2.5 }] })],
    "parameter",
    "parts[0].forces[0]",
  );
  refused(
    "a force on the performer exerting it",
    [preparedMotion.part({ forces: [{ ...PULL, subject: "a" }] })],
    "parameter",
    "parts[0].forces[0].subject",
  );
  refused(
    "two parts ending the act on different bases",
    [
      preparedMotion.part({ ends: { kind: "lying" } }),
      preparedMotion.part({ ends: { kind: "standing" } }),
    ],
    "parameter",
    "parts[1].ends",
  );
  refused(
    "two flights",
    [preparedMotion.part({ flights: 1 }), preparedMotion.part({ flights: 1 })],
    "affordance",
    "flight",
  );
  refused(
    "a decisive instant the act lacks",
    [preparedMotion.part({})],
    "parameter",
    "decisive",
    "release",
  );
  const input = {
    name: "cup",
    target: { type: "site" as const, entity: "cup", site: "handle" },
  };
  refused(
    "one input name reading different instants",
    [
      preparedMotion.part({ inputs: [input] }),
      preparedMotion.part({ inputs: [{ ...input, delay: 0.1 }] }),
    ],
    "parameter",
    "parts[1].inputs[0].name",
  );
}

/*
 * The right elbow's flexion narrowed to a range over a window.
 */
function elbow(
  minimum: number,
  maximum: number,
  start: number,
  end: number,
): IAutoMovieMotionHumanAuthoring.ILimit {
  const free: IAutoMovieMotionHumanLimits.IRange = {
    minimum: -180,
    maximum: 180,
  };
  return {
    joints: {
      rightLowerArm: {
        flexion: { minimum, maximum },
        abduction: free,
        twist: free,
      },
    },
    start,
    end,
  };
}

/*
 * The left foot planted on the ground over the middle of the act, shares of
 * its duration.
 */
const PLANT: IAutoMovieMotionHumanPreparedContact = {
  part: "leftFoot",
  kind: "plant",
  start: 0.25,
  end: 0.75,
  support: { kind: "ground" },
};

/*
 * A 120 N forward pull on the partner's right wrist from 0.4 to 1.4 s of the
 * act.
 */
const PULL: IAutoMovieMotionHumanForceSustainedInput = {
  kind: "sustained",
  subject: "uke",
  at: "wristRight",
  start: 0.4,
  end: 1.4,
  force: { x: 0, y: 0, z: 120 },
};

/*
 * The performer's right hand on an entity's site over a window.
 */
function claim(
  entity: string,
  site: string,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart["claims"][number] {
  return {
    entity,
    site,
    role: "grip",
    holder: { entity: "a", effector: "rightHand" },
    start,
    end,
  };
}
