import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";
import { ZERO } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

/**
 * Keep a stationary, two-handed shared grip seated through composition.
 *
 * Scenarios:
 * 1. The displayed wrists keep the requested attitudes and both named material
 *    points while the first course owns the prop.
 * 2. The next action receives those same grips and can continue sharing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stationary grip and the action boundary that must preserve it.
 * @evidence contracts/development/testing.md#behavioral-verification Uses public Performance playback and passes the next action's actual entry to Custody.share.
 * @evidence contracts/development/testing.md#independent-expectations Places each handle directly from the staged prop frame and reads the wrist's grip geometry and the film tolerances.
 */
export async function test_motions_authoring_custody_share_composed_grip(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const wearer = await humanFixtureBody("f-small");
  const crown = AutoMovieMotionHumanFrame.prepareAt(
    motionActionContext(wearer, {}, { at: { x: 0, y: -0.1, z: 0.4 } }),
    { target: { type: "site", site: "crown" } },
  )(0);
  const prop = wardrobeTemplatePlanFixtures.stagedWardrobeNeckLoop(crown);
  const subject: string = "dresser";
  const opening = motionActionContext(body, {}, { subject, props: [prop] });
  const grips = (["left", "right"] as const).map((side) => {
    const site: string = side === "left" ? "holdLeft" : "holdRight";
    const { goal } = AutoMovieMotionHumanGrip.prepareAt(opening, {
      side, target: { type: "site", entity: prop.subject, site },
    })(0);
    return {
      side, site, goal,
      material: AutoMovieEngineRigidTransform.preparePoint(prop.frame)(
        prop.affordances!.find(({ id }) => id === site)!.frame.translation,
      ),
    };
  });
  const errors: string[] = [];
  function check(
    wrist: IAutoMovieRigidTransform,
    { side, goal, material }: (typeof grips)[number],
    sample: string,
  ): void {
    const centre: number = AutoMovieEngineVector3.distance(
      wrist.position,
      goal.point,
    );
    const angular: number =
      (AutoMovieEngineQuaternion.angle(wrist.rotation, goal.rotation!) * 180) / Math.PI;
    const contact: number = AutoMovieEngineVector3.distance(
      AutoMovieEngineRigidTransform.preparePoint(wrist)(goal.contact!),
      material,
    );
    if (
      centre > AutoMovieEngineFilmTolerance.SITE ||
      angular > AutoMovieEngineFilmTolerance.SITE_ATTITUDE ||
      contact > AutoMovieEngineFilmTolerance.SITE
    )
      errors.push(
        `${sample} ${side}: centre ${centre} m, angle ${angular} degrees, contact ${contact} m`,
      );
  }
  function course(
    context: IAutoMovieMotionHumanActionContext,
    entry: boolean,
  ): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "hold", length: 1, fixed: true, event: false }],
    });
    const base = AutoMovieMotionHumanBase.entered(context, { phases });
    if (entry)
      for (const grip of grips)
        check(
          AutoMovieMotionHumanFrame.prepareAt(context, {
            target: { type: "link", link: `${grip.side}Hand` },
          })(0),
          grip,
          "entry",
        );
    const part = AutoMovieMotionHumanCustody.share(
      AutoMovieMotionHumanAuthoring.over(context, [base]),
      {
        phases,
        prop: prop.subject,
        frame: {
          type: "world",
          transform: { position: ZERO, rotation: IDENTITY },
        },
        holders: grips.map(({ side, site }) => ({
          side,
          site,
          ...(entry ? {} : { start: "start" as const }),
        })),
        path: [{ time: "start", pose: prop.frame }],
      },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
    });
  }
  const film = new AutoMovieMotionHumanPerformance({
    seed: "stationary two-handed ribbon",
    performers: [{
      subject, body, at: ZERO, yaw: 0, proficiency: { type: "level", level: "trained" },
    }],
    props: [prop],
    composition: AutoMovieMotionHumanChain.subject(subject)
      .play({ name: "hold-ribbon", params: {}, template: (context) => course(context, false) })
      .play({ name: "continue-ribbon", params: {}, template: (context) => course(context, true) })
      .node,
  });
  const read = film.bones(subject);
  const frame = film.prop(prop.subject);
  for (const time of [0, 0.5, 0.99, 1.25]) {
    const { position, rotation } = frame(time);
    TestValidator.predicate(
      "the independently driven prop stays at its authored frame",
      AutoMovieEngineVector3.distance(position, prop.frame.position) <= AutoMovieEngineFilmTolerance.SITE &&
        (AutoMovieEngineQuaternion.angle(rotation, prop.frame.rotation) * 180) / Math.PI <=
          AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
    );
    const displayed = read(time);
    for (const grip of grips) {
      const bone = displayed[AutoMovieEngineBoneIndex[`${grip.side}Hand`]]!;
      check(
        AutoMovieEngineRigidTransform.bone(bone),
        grip,
        `playback at ${time} s`,
      );
    }
  }
  TestValidator.predicate(
    errors.join("\n") || "both displayed grips remain seated through the action boundary",
    errors.length === 0,
  );
}

