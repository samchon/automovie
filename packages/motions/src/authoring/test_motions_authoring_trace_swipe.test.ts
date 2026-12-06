import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrace,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A touchscreen swipe makes a continuous index-pad contact across a rigid
 * surface in the screen's own frame.
 *
 * Scenarios:
 * 1. The displayed index pad crosses an 8 cm segment from right to left on
 *    a turned screen, facing its glass with the authored endpoints and timing.
 * 2. A single unloaded right-hand contact names the screen's prop and covers
 *    precisely the stroke window, leaving the subsequent release outside it.
 * 3. A 10 ms window refuses the stroke at the closing phase and reports a
 *    positive lower duration bound.
 * 4. A share beyond the outer edge, coincident shares and an absent screen
 *    are refused on their own axes. An out-of-reach screen cannot publish
 *    a contact window.
 *
 */
export async function test_motions_authoring_trace_swipe(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const screen: IAutoMovieRigidTransform = {
    position: { x: -0.15, y: 0.75 * body.measure.stature, z: 0.35 },
    rotation: {
      x: 0,
      y: Math.sin(Math.PI / 12),
      z: 0,
      w: Math.cos(Math.PI / 12),
    },
  };
  const tablet: IAutoMovieMotionHumanProp = {
    subject: "tablet",
    fixed: true,
    frame: {
      position: screen.position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: [
      {
        id: "glass",
        kind: "surface",
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: screen.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
        width: 0.18,
        depth: 0.12,
      },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [tablet] },
  );
  const frame: AutoMovieMotionHumanTrace.ISwipe<string>["screen"] = {
    type: "site",
    entity: tablet.subject,
    site: "glass",
  };
  const first: IAutoMovieVector3 = { x: 0.04, y: 0, z: 0 };
  const last: IAutoMovieVector3 = { x: -0.04, y: 0, z: 0 };
  function phasesAt(length: number): IAutoMovieMotionHumanPhases<string> {
    return AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: 0.2, fixed: true },
        { name: "swipe", length, fixed: true },
        { name: "release", length: 0.3, fixed: true },
        { name: "withdrawn", length: 0, event: false },
      ],
    });
  }
  const phases: IAutoMovieMotionHumanPhases<string> = phasesAt(0.4);
  const request: AutoMovieMotionHumanTrace.ISwipe<string> = {
    phases,
    at: ["swipe", "release"],
    side: "right",
    screen: frame,
    from: first.x / 0.18,
    to: last.x / 0.18,
  };
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanTrace.swipe(context, request)],
    });
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hand: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad");
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(screen);
  function shown(time: number): IAutoMovieMotionHumanHand.IFrame {
    return hand(display(read(time, [], undefined, context.entry.posture)));
  }
  const opening: number = phases.time("swipe");
  const closing: number = phases.time("release");
  // The release owns its first instant. Read the end of the stroke just inside it.
  const lastOwned: number = opening + (closing - opening) * (1 - 1e-6);
  const spacing: number = (lastOwned - opening) / 32;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const frames: IAutoMovieMotionHumanHand.IFrame[] = Array.from(
    { length: 33 },
    (_, index: number): IAutoMovieMotionHumanHand.IFrame =>
      shown(opening + index * spacing),
  );
  const states: IAutoMovieVector3[] = frames.map(({ point }) => local(point));
  const fromGap: number = AutoMovieEngineVector3.distance(states[0]!, first);
  const toGap: number = AutoMovieEngineVector3.distance(states[32]!, last);
  const screenInward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    screen.rotation,
    { x: 0, y: -1, z: 0 },
  );
  const minFacing: number = Math.cos(
    (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
  );
  TestValidator.predicate(
    `the index pad meets both endpoints (gaps ${(fromGap * 1000).toFixed(2)} and ${(toGap * 1000).toFixed(2)} mm)`,
    fromGap <= tolerance && toGap <= tolerance,
  );
  TestValidator.predicate(
    "the displayed index pad faces the glass through the swipe",
    frames.every(({ normal }) =>
      AutoMovieEngineVector3.dot(normal, screenInward) >= minFacing,
    ),
  );
  TestValidator.predicate(
    "the pad sweeps through the middle and stays on the finite glass",
    states.some(({ x }: IAutoMovieVector3): boolean => Math.abs(x) <= tolerance) &&
      states.every(
        ({ x, y, z }: IAutoMovieVector3): boolean =>
          y >= -AutoMovieEngineFilmTolerance.RIGID &&
          y <= tolerance &&
          Math.abs(z) <= tolerance &&
          x >= last.x - tolerance &&
          x <= first.x + tolerance,
      ),
  );
  TestValidator.predicate(
    "the displayed pad follows the rest-to-rest stroke at every sampled second",
    states.every((point: IAutoMovieVector3, index: number): boolean => {
      const u: number = (index * spacing) / (closing - opening);
      const share: number = u ** 3 * (10 - 15 * u + 6 * u ** 2);
      const expected: IAutoMovieVector3 = {
        x: first.x + share * (last.x - first.x),
        y: 0,
        z: 0,
      };
      return AutoMovieEngineVector3.distance(point, expected) <= tolerance;
    }),
  );
  const released: IAutoMovieVector3 = shown(closing).point;
  TestValidator.predicate(
    "the contact track is inactive at the closing instant",
    AutoMovieEngineVector3.distance(released, hand(context.entry.pose).point) <=
      AutoMovieEngineFilmTolerance.REFINEMENT,
  );
  const contacts: readonly IAutoMovieMotionHumanPreparedContact[] =
    motion.contacts.filter(
      (window: IAutoMovieMotionHumanPreparedContact): boolean =>
        window.part === "rightHand",
    );
  const contact: IAutoMovieMotionHumanPreparedContact | undefined = contacts[0];
  TestValidator.predicate(
    "one unloaded right-hand contact covers just the sweep",
    contacts.length === 1 &&
      contact?.kind === "bear" &&
      contact.region === "indexPadRight" &&
      contact.support.kind === "prop" &&
      contact.support.subject === tablet.subject &&
      contact.load === 0 &&
      contact.start === opening / motion.end &&
      contact.end === closing / motion.end,
  );
  const panel: IAutoMovieRigidTransform = {
    ...screen,
    rotation: AutoMovieEngineQuaternion.multiply(
      screen.rotation,
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-75),
    ),
  };
  const panelContext = motionActionContext(
    body,
    {},
    {
      props: [
        {
          ...tablet,
          affordances: tablet.affordances!.map((site) => ({
            ...site,
            frame: { ...site.frame, rotation: panel.rotation },
          })),
        },
      ],
    },
  );
  const transport: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(panelContext, {
      phases,
      base: AutoMovieMotionHumanBase.entered(panelContext, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.swipe(panelContext, {
          ...request,
          travel: ["approach", "withdrawn"],
        }),
      ],
    });
  const readTransport = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    transport,
  );
  const panelLocal = AutoMovieEngineRigidTransform.prepareLocalPoint(panel);
  function carried(time: number): IAutoMovieVector3 {
    const posture = readTransport(
      time,
      [],
      undefined,
      panelContext.entry.posture,
    );
    return panelLocal(hand(display(posture)).point);
  }
  const rest: IAutoMovieVector3 = panelLocal(
    hand(panelContext.entry.pose).point,
  );
  const edge: number = 1e-4;
  TestValidator.predicate(
    "the travel fixture starts in front of the panel",
    rest.y > 0,
  );
  TestValidator.equals(
    "transport leaves the contact unchanged",
    transport.contacts,
    motion.contacts,
  );
  TestValidator.predicate(
    "the approach and withdrawal join the displayed contact without a jump",
    AutoMovieEngineVector3.distance(carried(opening - edge), first) <= tolerance &&
      AutoMovieEngineVector3.distance(carried(closing + edge), last) <= tolerance,
  );
  TestValidator.predicate(
    "the hand starts and returns to its displayed rest",
    AutoMovieEngineVector3.distance(carried(0), rest) <= tolerance &&
      AutoMovieEngineVector3.distance(carried(phases.end - edge), rest) <= tolerance,
  );
  TestValidator.predicate(
    "both free spans stay on the visible side of the glass",
    Array.from({ length: 33 }, (_, i) => i / 32).every((u) =>
      carried(u * opening).y >= -AutoMovieEngineFilmTolerance.RIGID &&
      carried(closing + u * (phases.end - closing - edge)).y >= -AutoMovieEngineFilmTolerance.RIGID,
    ),
  );
  function refuse(
    change: Partial<AutoMovieMotionHumanTrace.ISwipe<string>>,
  ): AutoMovieMotionHumanRefusal | null {
    return captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanTrace.swipe(context, { ...request, ...change }),
    );
  }
  const refusal: AutoMovieMotionHumanRefusal | null = refuse({
    phases: phasesAt(0.01),
  });
  TestValidator.predicate(
    "a window shorter than the admissible stroke refuses at its closing phase",
    refusal?.kind === "parameter" &&
      refusal.axis === "end" &&
      refusal.feasible?.kind === "range" &&
      (refusal.feasible.minimum ?? 0) > 0.01 &&
      refusal.feasible.unit === "s",
  );
  TestValidator.predicate(
    "a share beyond the glass is refused",
    refuse({ from: 0.51 })?.axis === "from",
  );
  TestValidator.predicate(
    "a zero-length swipe is refused",
    refuse({ to: request.from })?.axis === "swipe distance",
  );
  TestValidator.predicate(
    "the approach must start before contact",
    refuse({ travel: ["swipe", "withdrawn"] })?.axis === "travel",
  );
  const behind = refuse({ travel: ["approach", "withdrawn"] });
  TestValidator.predicate(
    "a hand behind the horizontal glass cannot approach through it",
    local(hand(context.entry.pose).point).y < 0 &&
      behind?.kind === "reach" && behind.axis === "travel",
  );
  TestValidator.predicate(
    "a missing screen affordance is refused",
    refuse({ screen: { ...frame, site: "missing" } })?.axis === "screen",
  );
  const distant: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [
        {
          ...tablet,
          frame: { ...tablet.frame, position: { ...screen.position, z: 10 } },
        },
      ],
    },
  );
  const unreachable: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanTrace.swipe(distant, request),
  );
  TestValidator.predicate(
    "an unreachable glass refuses to publish contact",
    unreachable?.kind === "reach" && unreachable.axis === "screen",
  );
}
