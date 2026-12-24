import { AutoMovieArchetypeArrow, AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanPropActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanPropActs";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingEvent } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { AHEAD, facing, siteAt, touches, UP, workCase } from "./workCase";

/**
 * A standing performer opens the hand on a held ball: the hand holds it until
 * it opens, has let it go afterwards, and the ball falls. An arrow leaves at a launcher's speed.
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
    dropped(), launched(),
    {
      name: "release-held-ball",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: here(),
          ...AutoMovieMotionHumanEveryday.stand({ hold: 1.5 }),
        })
        .over({
          id: "release",
          location: here(),
          ...AutoMovieMotionHumanPropActs.release({ ...SECONDS, hand: "right", prop: THROW_CASE_BALL.id }),
        }),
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

/** An arrow held level by its nock is sent off along its own line when the hand opens. */
function launched(): IMotionFeatureCase {
  const [speed, flown] = [8, 0.1] as const;
  const open = actingEvent("open");
  const later: IMotionFeatureCase.Instant = { type: "after", of: open, seconds: flown };
  const arrow = AutoMovieArchetypeArrow.create({ location: here(), id: "arrow", model: "westminster", length: 0.78, pinch: 0.04 }, 1);
  const flight = { type: "travel", point: siteAt("arrow", "nock"), from: open, to: later } as const;
  return workCase({
    name: "release-launched-arrow",
    props: [socialActCase.inHand("arrow", arrow, "right", "nockGrip")],
    before: [AutoMovieMotionHumanHandling.bring({
      width: 0, hold: 0.2, approach: 0.6,
      hands: { right: { prop: "arrow", site: "tip", target: facing(-0.2, 1.3, 1, AHEAD, UP) } },
    })],
    play: AutoMovieMotionHumanPropActs.release({
      ...SECONDS, hand: "right", launch: { prop: "arrow", from: "nock", to: "tip", speed },
    }),
    promises: [
      touches("right", "arrow", true, actingAt("start")), touches("right", "arrow", false, actingAt("end")),
      // It does not leave before the hand opens, and then goes ahead by its speed and hardly down.
      { type: "travel", point: siteAt("arrow", "nock"), from: actingEvent("start"), to: open, maximum: 0.05 },
      { ...flight, along: AHEAD, minimum: 0.95 * speed * flown, maximum: 1.05 * speed * flown },
      { ...flight, measure: "height", minimum: -0.1, maximum: 0 },
      { type: "faces", point: siteAt("arrow", "tip"), toward: AHEAD, maximum: 10, during: actingAt("open") },
    ],
  });
}

/** A held cup slips from the hand: gripped until the drop, then falling. */
function dropped(): IMotionFeatureCase {
  const cup: IAutoMovieMotionPerformance.IProp = {
    ...AutoMovieMotionHumanObject.prop({
      id: "cup",
      location: here(),
      subject: AutoMovieArchetypeDrinkware.create({
        location: here(), kind: "cup",
        wall: 0.004, handleDiameter: 0.008, handleLoop: 0.025, handleOpening: 0.018, mass: 0.18,
      }, 1),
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
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [cup],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "dropObject",
      location: here(),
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

/** Seconds before the hand opens and after it. */
const SECONDS = { before: 0.4, after: 0.8 } as const;
