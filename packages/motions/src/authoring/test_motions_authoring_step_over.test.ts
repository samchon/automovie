import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanStep,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Cross a kerb and measure both displayed soles at their authored swing times.
 *
 * Scenarios:
 * 1. Nominal swing durations follow the body-height timing law. The prepared
 *    stride uses the authored seconds, including a leading left foot.
 * 2. Each heel, ball and toe clears the kerb box by its respective margin.
 *    The feet land beyond the box and their balls hold through double support.
 *    The lead sole clears through the interior fit failure around 0.499 s.
 *    The trail sole and pelvis match across the trail-contact join.
 * 3. An overlapping swing and a kerb beyond one leg length refuse at their
 *    authored inputs. A missing prop reports the obstacle's public axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the authored seconds, obstacle contacts and refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a crossing through Step.over and reads its displayed foot sockets at the authored times.
 * @evidence contracts/development/testing.md#independent-expectations The kerb box, published swing margins, phase clock and rigid settling allowance provide separate expected bounds.
 */
export async function test_motions_authoring_step_over(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeKerb.create({ kind: "kerb", height: HEIGHT });
  function prop(near: number): IAutoMovieMotionHumanProp {
    return AutoMovieMotionHumanObject.prop("kerb", model, {
      at: { x: 0, y: 0, z: near + DEPTH },
      yaw: 180,
      fixed: true,
    });
  }
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop(NEAR)],
    },
  );
  const duration: number = 2.4 * Math.sqrt(body.measure.hipHeight / (0.53 * 1.753));
  const nominal: IAutoMovieMotionHumanStep.IOverMeasure =
    AutoMovieMotionHumanStep.measureOver(context, { obstacle: "kerb" });
  TestValidator.predicate("the lead and trail take 34% and 32% of the nominal crossing",
    nclose(nominal.lead, 0.34 * duration, 1e-12) &&
    nclose(nominal.trail, 0.32 * duration, 1e-12));

  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.25, fixed: true, event: false },
      { name: "leadSwing", length: 0.75, fixed: true, event: false },
      { name: "leadSupport", length: 0.25, fixed: true, event: false },
      { name: "trailSwing", length: 0.75, fixed: true, event: false },
      { name: "settled", length: 0.5, fixed: true, event: false },
    ],
  });
  const props = {
    phases,
    obstacle: "kerb",
    lead: "left",
    times: {
      leadToeOff: "leadSwing",
      leadContact: "leadSupport",
      trailToeOff: "trailSwing",
      trailContact: "settled",
    },
  } as const;
  const crossing: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.over(context, props);
  TestValidator.equals(
    "the named crossing instants are the authored seconds",
    crossing.events,
    [
      { name: "leadToeOff", time: 0.25 },
      { name: "leadContact", time: 1 },
      { name: "trailToeOff", time: 1.25 },
      { name: "trailContact", time: 2 },
    ],
  );
  const prepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: crossing,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const pose = (time: number): IAutoMoviePose =>
    display(read(time, [], undefined, context.entry.posture));
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  for (const [side, start, end, margin] of [
    ["left", 0.25, 1, 0.1],
    ["right", 1.25, 2, 0.146],
  ] as const) {
    const points = prepareSole(body, side);
    const clearance: number[] = [Infinity, Infinity, Infinity];
    const crossed: boolean[] = [false, false, false];
    const times: number[] = Array.from(
      { length: 49 },
      (_, k): number => end - (end - start) * k / 48,
    );
    if (side === "left") times.push(0.498, 0.499, 0.5);
    for (const t of times)
      points(pose(t)).forEach(({ x, y, z }, i): void => {
        if (Math.abs(x) <= 0.915 / 2 && NEAR <= z && z <= NEAR + DEPTH) {
          crossed[i] = true;
          clearance[i] = Math.min(clearance[i]!, y - HEIGHT);
        }
      });
    TestValidator.predicate(
      `${side} sole crosses the kerb with clearances ${clearance.join(", ")}`,
      crossed.every(Boolean) && clearance.every((min) => min >= margin - tolerance),
    );
    const landing: IAutoMovieVector3 = points(pose(end))[1]!;
    const follow: IAutoMovieVector3 = points(pose(end + 0.15))[1]!;
    TestValidator.predicate(
      `${side} ball lands on the far floor and does not slide`,
      landing.z > NEAR + DEPTH && Math.abs(landing.y) <= tolerance && vclose(landing, follow, tolerance),
    );
    TestValidator.predicate(`${side} landing is declared as a plant`, crossing.contacts.some((contact) =>
      contact.part === `${side}Foot` && contact.kind === "plant" &&
      nclose(contact.start * phases.end, end, 1e-12) && contact.end === 1));
  }

  // The last swing and first settle samples meet at the prepared touchdown.
  // Read a millisecond on either side to expose a pose step at the contact.
  const contact: IAutoMoviePose = pose(2);
  const before: IAutoMoviePose = pose(1.999);
  const after: IAutoMoviePose = pose(2.001);
  const trailSole = prepareSole(body, "right");
  const atContact: IAutoMovieVector3[] = trailSole(contact);
  for (const [time, nearby] of [
    [1.999, before],
    [2.001, after],
  ] as const) {
    TestValidator.predicate(
      `the trailing sole and pelvis join smoothly at 2 s from ${time} s`,
      vclose(
        nearby.root!.translation,
        contact.root!.translation,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ) &&
        trailSole(nearby).every((point, index) =>
          vclose(point, atContact[index]!, AutoMovieEngineFilmTolerance.REFINEMENT),
        ),
    );
  }

  const overlap = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.over(context, {
      ...props,
      times: { ...props.times, trailToeOff: "leadSwing" },
    }),
  );
  TestValidator.equals(
    "overlapping swings refuse",
    [overlap?.kind, overlap?.axis],
    ["parameter", "times"],
  );
  const far: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop(body.measure.thigh + body.measure.shank + 0.1)],
    },
  );
  const beyond = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.over(far, props),
  );
  TestValidator.equals(
    "the kerb is beyond one leg length",
    [beyond?.kind, beyond?.axis],
    ["reach", "obstacle"],
  );
  const missing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.measureOver(
      {
        ...context,
        prop: (subject: string): never => {
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "prop",
            value: subject,
            reason: "the fixture has no such prop",
            fix: "add the obstacle",
          });
        },
      },
      { obstacle: "missing" },
    ),
  );
  TestValidator.equals(
    "missing obstacle refuses at its own axis",
    [missing?.kind, missing?.axis],
    ["participant", "obstacle"],
  );
}

function prepareSole(body: IAutoMovieMotionHumanBody, side: AutoMovieHumanSide): (pose: IAutoMoviePose) => IAutoMovieVector3[] {
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const frames: readonly IAutoMovieHumanoidSurfaces.IFrame[] = (["heel", "ball", "toe"] as const)
    .map((socket) => body.surfaces.sockets[`${socket}${suffix}`]);
  const resolve = body.poseResolution.prepareBones(
    frames.map(({ bone }) => bone),
  );
  const points = frames.map((frame) => ({
    index: AutoMovieEngineBoneIndex[frame.bone],
    place: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    ),
  }));
  return (pose: IAutoMoviePose): IAutoMovieVector3[] => {
    const bones = resolve.map(pose);
    return points.map(({ index, place }) => place(bones[index]!).point);
  };
}

const HEIGHT: number = 0.1;
const DEPTH: number = 0.125;
const NEAR: number = 0.28;
