import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Regrip refuses invalid windows, turns, sites and receiving hands.
 *
 * Scenarios:
 *
 * 1. A 170-degree twist exceeds the forearm's arc. A window from release to
 *    contact runs backward.
 * 2. A shift cannot use another entity's site.
 * 3. A pass cannot use the site already in the giving hand, close its grip at
 *    the action's end, or use a receiving hand that holds a cup.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the turn, window, site and receiving hand refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls regrip with each invalid input and checks its typed refusal.
 * @evidence contracts/development/testing.md#independent-expectations The held site is the socket's hand-local point minus the key's fixed origin. The backward and late windows use the authored phase boundaries.
 */
export async function test_motions_authoring_custody_regrip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0.02, z: 0.03 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [key()],
      holds: { right: "key" },
      carried: { right: carried },
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.4, hold: 0.6, release: 0.4 },
  );
  refused("past the arc", "reach", "move.angle", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "twist", axis: "axis", angle: 170 },
      start: "contact",
      end: "release",
    });
  });
  refused("backward window", "parameter", "to", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "twist", axis: "axis", angle: 30 },
      start: "release",
      end: "contact",
    });
  });
  refused("another entity's site", "affordance", "move.site", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: {
        type: "shift",
        site: { type: "site", entity: "lock", site: "bow" },
      },
      start: "contact",
      end: "release",
    });
  });
  const bow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    body.surfaces.sockets.gripRight.point,
    carried.position,
  );
  const gripped: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [key(bow)],
      holds: { right: "key" },
      carried: { right: carried },
    },
  );
  refused("pass by the held site", "affordance", "move.site", (): void => {
    AutoMovieMotionHumanCustody.regrip(gripped, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "pass", site: { type: "site", site: "bow" } },
      start: "contact",
      end: "release",
    });
  });
  refused("pass outlasting the act", "parameter", "to", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "pass", site: { type: "site", site: "axis" } },
      start: "contact",
      end: "end",
    });
  });
  const busy: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [key(), { ...key(), subject: "cup" }],
      holds: { right: "key", left: "cup" },
      carried: { right: carried, left: carried },
    },
  );
  refused("pass to a busy hand", "affordance", "side", (): void => {
    AutoMovieMotionHumanCustody.regrip(busy, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "pass", site: { type: "site", site: "axis" } },
      start: "contact",
      end: "release",
    });
  });
}

/*
 * Assert a call refuses with a kind on an axis.
 */
function refused(
  title: string,
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
  call: () => void,
): void {
  const error = captureRefusal(AutoMovieMotionHumanRefusal, call);
  TestValidator.predicate(title, error?.kind === kind && error.axis === axis);
}

/*
 * A key: its `axis` site 0.1 m along its +Z, with the key's own axes.
 */
function key(
  bow: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieMotionHumanProp {
  return {
    subject: "key",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [
      testAffordance("axis", "handle", { x: 0, y: 0, z: 0.1 }),
      testAffordance("bow", "handle", bow),
    ],
  };
}
