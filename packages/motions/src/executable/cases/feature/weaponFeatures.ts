import {
  AutoMovieArchetypeClub,
  AutoMovieArchetypeSword,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFencing } from "../../../templates/activity/striking/AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanMelee } from "../../../templates/activity/striking/AutoMovieMotionHumanMelee";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanStrike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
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
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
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
    // A cut from above brings the edge down onto the target.
    falling("weapon-fencing-cut", (chain) =>
      chain.play({
        name: "cut",
        template: AutoMovieMotionHumanFencing.cut,
        params: { blade: "sword", target: TARGET, from: "above" },
      }),
    ),
    falling("weapon-strike-cut", (chain) =>
      chain.play({
        name: "cut",
        template: AutoMovieMotionHumanStrike.cut,
        params: { blade: "sword", target: TARGET },
      }),
    ),
    meeting("weapon-strike-riposte", sword(), "grip", "point", "riposte", (chain) =>
      chain.play({
        name: "riposte",
        template: AutoMovieMotionHumanStrike.riposte,
        params: { blade: "sword", target: TARGET },
      }),
    ),
    // A lunge carries the point to a target beyond the standing arm on the
    // leading foot's long step.
    meeting(
      "weapon-strike-lunge",
      sword(),
      "grip",
      "point",
      "lunge",
      (chain) =>
        chain.play({
          name: "lunge",
          template: AutoMovieMotionHumanStrike.lunge,
          params: { blade: "sword", target: LUNGE_TARGET },
        }),
      LUNGE,
    ),
    {
      name: "weapon-strike-en-garde",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        name: "guard",
        template: AutoMovieMotionHumanStrike.enGarde,
        params: { blade: "sword", duration: 1 },
      }).node,
      promises: [
        held("sword", { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
    ...(["parry", "bind"] as const).map(
      (stroke): IMotionFeatureCase => ({
        name: `weapon-strike-${stroke}`,
        performers: [PERFORMER],
        props: [sword()],
        composition: armed("sword", "grip").play({
          name: stroke,
          template: AutoMovieMotionHumanStrike[stroke],
          params: { blade: "sword", line: "highOutside" },
        }).node,
        promises: [
          { type: "order", instants: [at(stroke, "strokeStart"), at(stroke)] },
          held("sword", at(stroke)),
        ],
      }),
    ),
    // A thrust stopped and taken by the partner's parry stays on it until the
    // parry ends; with no such parry placed the taken blade is refused.
    {
      name: "weapon-strike-taken",
      performers: [
        PERFORMER,
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: DUEL }, yaw: 180 },
      ],
      props: [sword(), facing("rival")],
      composition: {
        type: "parallel",
        parts: [
          armed("sword", "grip")
            .play({
              name: "thrust",
              template: AutoMovieMotionHumanFencing.thrust,
              params: {
                blade: "sword",
                target: { kind: "person", subject: "b", region: "sternum" },
                outcome: "parried",
                taken: true,
              },
              anchor: "thrust",
            })
            .play({
              name: "taken",
              template: AutoMovieMotionHumanStrike.taken,
              params: { blade: "sword", against: "parry" },
            }).node,
          AutoMovieMotionHumanChain.subject("b")
            .play({
              name: "take",
              template: AutoMovieMotionHumanHandling.pickUp,
              params: { prop: "rival", handle: "grip", hand: "right", lift: 0 },
            })
            .play({
              name: "parry",
              template: AutoMovieMotionHumanStrike.parry,
              params: { blade: "rival", against: "thrust" },
              anchor: "parry",
            }).node,
        ],
      },
      promises: [
        {
          type: "order",
          instants: [
            at("thrust"),
            { type: "event", subject: "b", event: "stroke", action: "parry" },
            at("taken", "end"),
          ],
        },
        held("sword", at("taken")),
      ],
    },
    {
      name: "weapon-strike-taken-unplaced",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        name: "taken",
        template: AutoMovieMotionHumanStrike.taken,
        params: { blade: "sword", against: "parry" },
      }).node,
      promises: [{ type: "refuse", axis: "against", value: "parry" }],
    },
    {
      name: "weapon-stage-prop-figure-eight",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        name: "beat",
        template: AutoMovieMotionHumanStageFight.stageProp,
        params: { beat: "figureEight", prop: "sword", mark: "point", at: POINT },
      }).node,
      promises: [
        {
          type: "order",
          instants: [at("beat", "strokeStart"), at("beat"), at("beat", "strokeEnd")],
        },
        // The accent shows the named mark at the authored point.
        {
          type: "meet",
          a: { type: "site", prop: "sword", site: "point" },
          b: { type: "world", point: POINT },
          during: { type: "at", instants: [at("beat")] },
        },
        held("sword", at("beat")),
        // The stance stays planted through the beat.
        ...(["soleLeft", "soleRight"] as const).map(
          (socket): IMotionFeaturePromise => ({
            type: "travel",
            point: { type: "socket", socket },
            from: at("beat", "strokeStart"),
            to: at("beat", "strokeEnd"),
            measure: "floor",
            maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
          }),
        ),
      ],
    },
    {
      name: "weapon-prop-cue",
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        name: "cue",
        template: AutoMovieMotionHumanStageFight.propCue,
        params: {
          prop: "sword",
          hand: "right",
          pose: { position: DISPLAY, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          approach: 0.6,
          hold: 0.8,
          recover: 0.6,
        },
      }).node,
      promises: [
        { type: "order", instants: [at("cue", "accent"), at("cue", "restore")] },
        held("sword", at("cue", "accent")),
        held("sword", at("cue", "restore")),
      ],
    },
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
          a: { type: "joint", bone: "hips" },
          b: { type: "world", point: AHEAD },
          during: { type: "at", instants: ["arrive"] },
          on: "floor",
        },
        held("sword", at("travel", "arrive")),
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
  point: IAutoMovieVector3 = POINT,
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
        b: { type: "world", point },
        during: { type: "at", instants: [at(action)] },
      },
      held(prop.subject, at(action)),
    ],
  };
}

/**
 * A sword cut named `cut`: its events in order, the edge on the target at
 * `stroke` and lower there than at `strokeStart`, and the sword still held.
 */
function falling(
  name: string,
  stroke: (chain: AutoMovieMotionHumanChain) => AutoMovieMotionHumanChain,
): IMotionFeatureCase {
  const edge = { type: "site", prop: "sword", site: "edge" } as const;
  const cut = meeting(name, sword(), "grip", "edge", "cut", stroke);
  return {
    ...cut,
    promises: [
      ...cut.promises,
      {
        type: "order",
        instants: [at("cut", "strokeStart"), at("cut"), at("cut", "strokeEnd")],
      },
      {
        type: "travel",
        point: edge,
        from: at("cut", "strokeStart"),
        to: at("cut"),
        measure: "height",
        maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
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

/** The partner's sword, at the right hand of a partner facing back. */
function facing(subject: string): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    subject,
    requireArchetypeFixture(
      AutoMovieArchetypeSword.create({ kind: "armingSword", id: subject }),
    ),
    { at: { x: 0.25, y: 0.95, z: DUEL - 0.2 }, yaw: 180, fixed: false },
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

/** Two fencers' distance, root to root, metres. */
const DUEL: number = 1.6;

/** A point at chest height 1.8 m ahead, past the standing arm and blade. */
const LUNGE: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.8 };
const LUNGE_TARGET: IAutoMovieMotionTarget = { kind: "point", at: LUNGE, frame: "world" };

/** A display pose of a held prop in the root frame: raised before the right shoulder. */
const DISPLAY: IAutoMovieVector3 = { x: -0.2, y: 1.4, z: 0.35 };

/** Where the armed walk ends. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
