import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanPropActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanPropActs";
import { THROW_CASE_BALL, THROW_CASE_SPHERE } from "../THROW_CASE_BALL";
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
    with: THROW_CASE_BALL.id,
    open: contact,
    during: { type: "at", instants: [during] },
  });
  return [
    dropped(),
    {
      name: "release-held-ball",
      location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 41, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 48, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 1.5 }),
        })
        .over((overlay) =>
          overlay.play({
            id: "release",
            location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 54, column: 13 },
            ...AutoMovieMotionHumanPropActs.release({ hand: "right", prop: THROW_CASE_BALL.id }),
          }),
        ),
      promises: [
        held({ type: "film", bound: "start" }, true),
        held(end, false),
        {
          type: "travel",
          point: { type: "site", prop: THROW_CASE_BALL.id, site: "grip" },
          from: open,
          to: end,
          measure: "height",
          maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
  ];
}

/** A held cup slips from the hand: gripped until the drop, then falling. */
function dropped(): IMotionFeatureCase {
  const cup: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "cup",
      requireArchetypeFixture(
        AutoMovieArchetypeDrinkware.create({ kind: "cup" }),
      ),
      { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
    ),
    held: { subject: "a", side: "right", site: "body" },
  };
  const at = (bound: "start" | "end"): IMotionFeatureCase.IFilm => ({
    type: "film",
    bound,
  });
  const grip = (
    bound: "start" | "end",
    open: boolean,
  ): IMotionFeatureCase["promises"][number] => ({
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: cup.subject,
    open,
    during: { type: "at", instants: [at(bound)] },
  });
  return {
    name: "release-dropped-cup",
    location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 103, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [cup],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "dropObject",
      location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 108, column: 7 },
      ...AutoMovieMotionHumanHousehold.dropObject({
        prop: cup.subject,
        side: "right",
        holdSeconds: 0.4,
        openSeconds: 0.45,
      }),
    }),
    promises: [
      grip("start", true),
      grip("end", false),
      {
        type: "travel",
        point: { type: "site", prop: cup.subject, site: "body" },
        from: {
          type: "event",
          subject: "a",
          event: "dropped",
          action: "dropObject",
        },
        to: at("end"),
        measure: "height",
        maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}
