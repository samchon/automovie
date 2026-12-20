import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanPropActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanPropActs";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IReleaseStage {
  release?: Pick<AutoMovieMotionHumanPropActs.IRelease, "before" | "after">;
  cup?: Omit<Extract<AutoMovieArchetypeDrinkware.IParams, { kind: "cup" }>, "location" | "kind"> & { seed?: number };
}

/**
 * A standing performer opens the hand on a held ball: the hand holds it until
 * it opens, has let it go afterwards, and the ball falls.
 */
export function releaseFeatures(stage: IReleaseStage = {}): readonly IMotionFeatureCase[] {
  const timing = stage.release ?? DEFAULT_RELEASE;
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
    dropped(stage.cup),
    {
      name: "release-held-ball",
      location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 40, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 47, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 1.5 }),
        })
        .over((overlay) =>
          overlay.play({
            id: "release",
            location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 53, column: 13 },
            ...AutoMovieMotionHumanPropActs.release({ ...timing, hand: "right", prop: THROW_CASE_BALL.id }),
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
function dropped(cupSpec?: IReleaseStage["cup"]): IMotionFeatureCase {
  const { seed, ...cupParams } = cupSpec ?? DEFAULT_CUP;
  const cup: IAutoMovieMotionPerformance.IProp = {
    ...AutoMovieMotionHumanObject.prop({
      id: "cup",
      location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 78, column: 7 },
      subject: AutoMovieArchetypeDrinkware.create({ ...cupParams, location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 79, column: 53 }, kind: "cup" }, seed),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }),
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
    with: cup.id,
    open,
    during: { type: "at", instants: [at(bound)] },
  });
  return {
    name: "release-dropped-cup",
    location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 101, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [cup],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "dropObject",
      location: { file: "packages/motions/src/executable/cases/feature/releaseFeatures.ts", line: 106, column: 7 },
      ...AutoMovieMotionHumanHousehold.dropObject({
        prop: cup.id,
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
        point: { type: "site", prop: cup.id, site: "body" },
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

const DEFAULT_RELEASE: NonNullable<IReleaseStage["release"]> = {
  before: 0.4,
  after: 0.8,
};

const DEFAULT_CUP: NonNullable<IReleaseStage["cup"]> = {
  wall: 0.004,
  handleDiameter: 0.008,
  handleLoop: 0.025,
  handleOpening: 0.018,
  mass: 0.18,
  seed: 1,
};
