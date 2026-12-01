import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { floorEntryBetween } from "../../compose/floor/floorEntry";
import { humanFloorRestHeight } from "../../posture/internal/humanFloorRestHeight";

/*
 * Continue a grounded shoulder exchange into a mat roll as soon as the
 * receiver's seat reaches the floor. The fitted seat and back keys supply the
 * endpoints. The feet finish bearing at the seat and the roll lets the body's
 * changing colliders rest on the mat through the handoff.
 */
export function grappleMatRoll(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const onset: number = plan.contacts.find(
    (contact) => contact.part === "seat",
  )!.from;
  const landed: number = plan.events.find(
    (event) => event.name === "settled",
  )!.share;
  const span: { start: number; end: number } = {
    start: onset * plan.duration,
    end: landed * plan.duration,
  };
  const length: number = span.end - span.start;
  const seated: IAutoMovieMotionHumanPosture = GymnasticsFlight.frozen(
    body,
    plan.posture(span.start),
  );
  const settled: IAutoMovieMotionHumanPosture = GymnasticsFlight.frozen(
    body,
    plan.posture(span.end),
  );
  const roll: ReturnType<typeof floorEntryBetween> = floorEntryBetween(
    body,
    seated,
    settled,
  );
  const ground: ReturnType<typeof humanFloorRestHeight> =
    humanFloorRestHeight(body);
  return {
    ...plan,
    events: [
      ...plan.events.filter((event) => event.share < onset),
      { name: "matTransfer", share: onset },
      { name: "settled", share: landed },
      { name: "recoveredOnMat", share: 1 },
    ],
    contacts: plan.contacts.map((contact) => {
      if (contact.part === "seat") return { ...contact, to: landed };
      if (contact.part === "back") return { ...contact, from: landed };
      return { ...contact, to: Math.min(onset, contact.to) };
    }),
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture => {
      const [t, , projection] = args;
      if (t < span.start) return plan.posture(...args);
      if (t >= span.end) return settled;
      const posture: IAutoMovieMotionHumanPosture = roll(
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (t - span.start) / length,
        ),
      );
      return {
        ...posture,
        root: { ...posture.root, y: ground(posture, projection) },
      };
    },
  };
}
