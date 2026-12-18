import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanPropActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanPropActs";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A standing performer opens the hand on a held ball: the hand holds it until
 * it opens, has let it go afterwards, and the ball falls.
 */
export function releaseFeatures(): readonly IMotionFeatureCase[] {
  const open: IMotionFeatureCase.IEvent = {
    type: "event",
    subject: "a",
    event: "open",
    action: "release",
  };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  const held = (
    during: IMotionFeatureCase.IFilm,
    contact: boolean,
  ): IMotionFeatureCase["promises"][number] => ({
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: THROW_CASE_BALL.subject,
    open: contact,
    during: { type: "at", instants: [during] },
  });
  return [
    {
      name: "release-held-ball",
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 1.5 },
        })
        .over((overlay) =>
          overlay.play({
            name: "release",
            template: AutoMovieMotionHumanPropActs.release,
            params: { hand: "right", prop: THROW_CASE_BALL.subject },
          }),
        ).node,
      promises: [
        held({ type: "film", bound: "start" }, true),
        held(end, false),
        {
          type: "travel",
          point: { type: "site", prop: THROW_CASE_BALL.subject, site: "grip" },
          from: open,
          to: end,
          measure: "height",
          maximum: -AutoMovieCoreFilmTolerance.SITE,
        },
      ],
    },
  ];
}
