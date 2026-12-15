import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStagger,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../../../primitives/human/body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanEvaluator } from "../../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanFootSockets } from "../../../foot-support/prepareHumanFootSockets";
import { humanFixture } from "../../../test/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { PERTURB_ACTION_ACCEPTS } from "../../contact-response/perturb/PERTURB_ACTION_ACCEPTS";
import { PERTURB_ACTION_INTERRUPTS } from "../../contact-response/perturb/PERTURB_ACTION_INTERRUPTS";
import { prepareStagger } from "./prepareStagger";
import { readMotionFinding } from "../../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";

describe("prepareStagger", () => {
  for (const [direction, x, z] of [["back", 0, 1], ["side", 1, 0]] as const)
    test(`keeps each planted foot on the floor while stepping ${direction} after a 1 m/s push`, (): void => {
      const rig: ReturnType<typeof humanFixture.rig> = humanFixture.rig("m-average");
      const body: IAutoMovieMotionHumanBody =
        AutoMovieMotionHumanBody.create(rig.skeleton, rig.profile);
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams> =
        motionActionContext<IAutoMovieMotionHumanStagger.IParams>(body, {
          speed: 1,
          target: { kind: "point", frame: "world", at: { x, y: 1.6, z } },
        }, { seed: "reaction" });
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStagger(context));
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
        AutoMovieMotionHumanPosture.prepareDisplay(body);
      let worst: number = 0;
      let detail: string = "";
      for (const side of ["left", "right"] as const) {
        const sockets: ReturnType<typeof prepareHumanFootSockets> = prepareHumanFootSockets(body, side);
        const windows: typeof plan.contacts = plan.contacts.filter(
          (contact: (typeof plan.contacts)[number]): boolean =>
            contact.part === `${side}Foot` && contact.kind === "plant",
        );
        assert.ok(windows.length > 0);
        for (const window of windows) {
          const start: number = window.start * plan.end;
          const end: number = window.end * plan.end;
          for (let i: number = 0; i <= Math.ceil((end - start) * 48); ++i) {
            const t: number = Math.min(end, start + i / 48);
            const posture: IAutoMovieMotionHumanPosture = read(t, [], undefined, context.entry.posture);
            const pose: IAutoMoviePose = display(posture);
            const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
            const height: number = Math.min(...sockets(bones).map((socket: IAutoMovieMotionHumanFoot.ISocket): number => socket.point.y));
            if (Math.abs(height) > worst) {
              worst = Math.abs(height);
              detail = `${side} foot at ${t} s in [${start}, ${end}] is ${height} m from the floor, goal ${JSON.stringify(posture.limbs[`${side}Leg`])}`;
            }
          }
        }
      }
      assert.ok(worst <= AutoMovieCoreFilmTolerance.SITE, detail);
    });

  test("catches a stated push with a perturbation's cuts", async () => {
    const body = await humanFixtureBody("m-average");
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStagger(
      motionActionContext<IAutoMovieMotionHumanStagger.IParams>(body, { speed: 0.8 }),
    ));
    const caught = prepared.events.find((event) => event.name === "caught");
    assert.ok(caught !== undefined && caught.time > 0 && caught.time < prepared.end, "a step catches the push inside the action");
    assert.equal(prepared.interrupts, PERTURB_ACTION_INTERRUPTS);
    assert.equal(prepared.accepts, PERTURB_ACTION_ACCEPTS);
  });

  test("refuses a push no steps catch with the fastest push the body catches", async () => {
    const body = await humanFixtureBody("m-average");
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(
      prepareStagger(motionActionContext<IAutoMovieMotionHumanStagger.IParams>(body, { speed: 6 })),
    );
    if (refusal.axis !== "speed" || refusal.feasible?.kind !== "range")
      throw new Error("a push of 6 m/s is refused on its speed with a feasible range");
    const fastest: number = refusal.feasible.maximum!;
    assert.ok(fastest > 0.8 && fastest < 6, `the fastest caught push ${fastest} m/s lies between a caught and the refused one`);
    const bounded: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStagger(
      motionActionContext<IAutoMovieMotionHumanStagger.IParams>(body, { speed: fastest }),
    ));
    assert.ok(bounded.events.some((event) => event.name === "caught"), "the reported bound is caught");
  });
});
