import {
  AutoMovieArchetypeClub,
  AutoMovieArchetypeSword,
} from "@automovie/archetypes";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFencing } from "../../../templates/activity/striking/AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanMelee } from "../../../templates/activity/striking/AutoMovieMotionHumanMelee";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A held weapon stays gripped through its stroke, a thrust or a blow brings the
 * named part of the weapon to its target at `stroke`, a higher guard holds the
 * point higher than a lower one, and a dropped weapon leaves the hand.
 */
export function weaponFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "weapon-guard-low-then-high",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip")
        .play({
          name: "low",
          template: AutoMovieMotionHumanFencing.guard,
          params: { blade: "sword", guard: "low", duration: 1 },
        })
        .play({
          name: "high",
          template: AutoMovieMotionHumanFencing.guard,
          params: { blade: "sword", guard: "high", duration: 1 },
        }).node,
      promises: [
        { type: "order", instants: [at("low"), at("high")] },
        {
          type: "travel",
          point: { type: "site", prop: "sword", site: "point" },
          from: at("low"),
          to: at("high"),
          measure: "height",
          minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        held("sword", at("high")),
      ],
    },
    meeting("weapon-thrust", sword(), "grip", "point", "thrust", (chain) =>
      chain.play({
        name: "thrust",
        template: AutoMovieMotionHumanFencing.thrust,
        params: { blade: "sword", target: TARGET },
      }),
    ),
    meeting("weapon-club-swing", baton(), "grip", "strike", "swing", (chain) =>
      chain.play({
        name: "swing",
        template: AutoMovieMotionHumanMelee.clubSwing,
        params: { blade: "club", target: TARGET },
      }),
    ),
    meeting("weapon-club-strike", baton(), "grip", "strike", "chop", (chain) =>
      chain.play({
        name: "chop",
        template: AutoMovieMotionHumanMelee.clubStrike,
        params: { blade: "club", target: TARGET },
      }),
    ),
    meeting("weapon-knife-stab", knife(), "grip", "point", "stab", (chain) =>
      chain.play({
        name: "stab",
        template: AutoMovieMotionHumanMelee.knifeStab,
        params: { blade: "knife", target: TARGET },
      }),
    ),
    meeting(
      "weapon-knife-stab-overhand",
      knife(),
      "reverseGrip",
      "point",
      "stab",
      (chain) =>
        chain.play({
          name: "stab",
          template: AutoMovieMotionHumanMelee.stabOverhand,
          params: { blade: "knife", target: TARGET },
        }),
    ),
    ...(["knifeSlash", "knifeBackslash"] as const).map(
      (stroke): IMotionFeatureCase => ({
        name: `weapon-${stroke}`,
        performers: [PERFORMER],
        props: [knife()],
        composition: armed("knife", "grip").play({
          name: stroke,
          template: AutoMovieMotionHumanMelee[stroke],
          params: { blade: "knife", target: TARGET },
        }).node,
        promises: [
          {
            type: "order",
            instants: [
              at(stroke, "strokeStart"),
              at(stroke),
              at(stroke, "strokeEnd"),
            ],
          },
          held("knife", at(stroke)),
        ],
      }),
    ),
    {
      name: "weapon-drop",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        name: "drop",
        template: AutoMovieMotionHumanFencing.dropWeapon,
        params: {
          prop: "sword",
          side: "right",
          holdSeconds: 0.4,
          openSeconds: 0.45,
        },
      }).node,
      promises: [
        held("sword", { type: "event", subject: "a", event: "grip" }),
        {
          type: "contact",
          part: "rightHand",
          with: "sword",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "weapon-armed-travel",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        name: "travel",
        template: AutoMovieMotionHumanFencing.armedTravel,
        params: { prop: "sword", mode: "walk", path: [AHEAD], seconds: 4 },
      }).node,
      promises: [
        {
          type: "meet",
          a: { type: "root" },
          b: { type: "world", point: AHEAD },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          on: "floor",
        },
        held("sword", { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** A stroke whose named weapon site meets the target at `stroke`. */
function meeting(
  name: string,
  prop: IAutoMovieMotionHumanProp,
  handle: string,
  site: string,
  action: string,
  stroke: (chain: AutoMovieMotionHumanChain) => AutoMovieMotionHumanChain,
): IMotionFeatureCase {
  return {
    name,
    performers: [PERFORMER],
    props: [prop],
    composition: stroke(armed(prop.subject, handle)).node,
    promises: [
      {
        type: "meet",
        a: { type: "site", prop: prop.subject, site },
        b: { type: "world", point: POINT },
        during: { type: "at", instants: [at(action)] },
      },
      held(prop.subject, at(action)),
    ],
  };
}

/** Stand, then take the weapon by a handle in the right hand. */
function armed(prop: string, handle: string): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "take",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop, handle, hand: "right", lift: 0 },
    });
}

/** The right hand grips the weapon at an instant. */
function held(
  prop: string,
  instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: prop,
    open: true,
    during: { type: "at", instants: [instant] },
  };
}

/** An event of one of the performer's actions, its `stroke` unless named. */
function at(action: string, event: string = "stroke"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

function sword(): IAutoMovieMotionHumanProp {
  return lying(
    "sword",
    requireArchetypeFixture(
      AutoMovieArchetypeSword.create({ kind: "armingSword", id: "sword" }),
    ),
  );
}

function knife(): IAutoMovieMotionHumanProp {
  return lying(
    "knife",
    requireArchetypeFixture(
      AutoMovieArchetypeSword.create({ kind: "knife", id: "knife" }),
    ),
  );
}

function baton(): IAutoMovieMotionHumanProp {
  return lying(
    "club",
    requireArchetypeFixture(
      AutoMovieArchetypeClub.create({ kind: "baton", id: "club" }),
    ),
  );
}

/** A weapon standing at the right hand's reach. */
function lying(
  subject: string,
  model: Parameters<typeof AutoMovieMotionHumanObject.prop>[1],
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(subject, model, {
    at: { x: -0.25, y: 0.95, z: 0.2 },
    yaw: 0,
    fixed: false,
  });
}

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** A point at chest height, a step and a half ahead on the weapon side. */
const POINT: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.0 };
const TARGET: IAutoMovieMotionTarget = { kind: "point", at: POINT, frame: "world" };

/** Where the armed walk ends. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
