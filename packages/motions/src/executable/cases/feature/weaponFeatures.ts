import {
  AutoMovieArchetypeClub,
  AutoMovieArchetypeSword,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 34, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip")
        .play({
          id: "low",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 40, column: 11 },
          ...AutoMovieMotionHumanFencing.guard({ blade: "sword", guard: "low", duration: 1 }),
        })
        .play({
          id: "high",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 45, column: 11 },
          ...AutoMovieMotionHumanFencing.guard({ blade: "sword", guard: "high", duration: 1 }),
        }),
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
        id: "thrust",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 64, column: 9 },
        ...AutoMovieMotionHumanFencing.thrust({ blade: "sword", target: TARGET }),
      }),
    ),
    meeting("weapon-club-swing", baton(), "grip", "strike", "swing", (chain) =>
      chain.play({
        id: "swing",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 71, column: 9 },
        ...AutoMovieMotionHumanMelee.clubSwing({ blade: "club", target: TARGET }),
      }),
    ),
    meeting("weapon-club-strike", baton(), "grip", "strike", "chop", (chain) =>
      chain.play({
        id: "chop",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 78, column: 9 },
        ...AutoMovieMotionHumanMelee.clubStrike({ blade: "club", target: TARGET }),
      }),
    ),
    meeting("weapon-knife-stab", knife(), "grip", "point", "stab", (chain) =>
      chain.play({
        id: "stab",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 85, column: 9 },
        ...AutoMovieMotionHumanMelee.knifeStab({ blade: "knife", target: TARGET }),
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
          id: "stab",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 98, column: 11 },
          ...AutoMovieMotionHumanMelee.stabOverhand({ blade: "knife", target: TARGET }),
        }),
    ),
    ...(["knifeSlash", "knifeBackslash"] as const).map(
      (stroke): IMotionFeatureCase => ({
        name: `weapon-${stroke}`,
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 105, column: 9 },
        performers: [PERFORMER],
        props: [knife()],
        composition: armed("knife", "grip").play({
          id: stroke,
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 110, column: 11 },
          ...AutoMovieMotionHumanMelee[stroke]({ blade: "knife", target: TARGET }),
        }),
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
        id: "cut",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 130, column: 9 },
        ...AutoMovieMotionHumanFencing.cut({ blade: "sword", target: TARGET, from: "above" }),
      }),
    ),
    falling("weapon-strike-cut", (chain) =>
      chain.play({
        id: "cut",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 137, column: 9 },
        ...AutoMovieMotionHumanStrike.cut({ blade: "sword", target: TARGET }),
      }),
    ),
    meeting("weapon-strike-riposte", sword(), "grip", "point", "riposte", (chain) =>
      chain.play({
        id: "riposte",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 144, column: 9 },
        ...AutoMovieMotionHumanStrike.riposte({ blade: "sword", target: TARGET }),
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
          id: "lunge",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 159, column: 11 },
          ...AutoMovieMotionHumanStrike.lunge({ blade: "sword", target: LUNGE_TARGET }),
        }),
      LUNGE,
    ),
    {
      name: "weapon-strike-en-garde",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 166, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        id: "guard",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 171, column: 9 },
        ...AutoMovieMotionHumanStrike.enGarde({ blade: "sword", duration: 1 }),
      }),
      promises: [
        held("sword", { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
    ...(["parry", "bind"] as const).map(
      (stroke): IMotionFeatureCase => ({
        name: `weapon-strike-${stroke}`,
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 182, column: 9 },
        performers: [PERFORMER],
        props: [sword()],
        composition: armed("sword", "grip").play({
          id: stroke,
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 187, column: 11 },
          ...AutoMovieMotionHumanStrike[stroke]({ blade: "sword", line: "highOutside" }),
        }),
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 200, column: 7 },
      performers: [
        PERFORMER,
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: DUEL }, yaw: 180 },
      ],
      props: [sword(), facing("rival")],
      composition: [
        armed("sword", "grip")
          .play({
            id: "thrust",
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 210, column: 13 },
            ...AutoMovieMotionHumanFencing.thrust({
              blade: "sword",
              target: { kind: "person", subject: "b", region: "sternum" },
              outcome: "parried",
              taken: true,
            }),
          })
          .play({
            id: "taken",
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 220, column: 13 },
            ...AutoMovieMotionHumanStrike.taken({ blade: "sword", against: "parry" }),
          }),
        AutoMovieMotionHumanChain.subject("b")
          .play({
            id: "take",
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 226, column: 13 },
            ...AutoMovieMotionHumanHandling.pickUp({ prop: "rival", handle: "grip", hand: "right", lift: 0 }),
          })
          .play({
            id: "parry",
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 231, column: 13 },
            ...AutoMovieMotionHumanStrike.parry({ blade: "rival", against: "thrust" }),
          }),
      ],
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 249, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        id: "taken",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 254, column: 9 },
        ...AutoMovieMotionHumanStrike.taken({ blade: "sword", against: "parry" }),
      }),
      promises: [{ type: "refuse", axis: "against", value: "parry" }],
    },
    {
      name: "weapon-stage-prop-figure-eight",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 261, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        id: "beat",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 266, column: 9 },
        ...AutoMovieMotionHumanStageFight.stageProp({ beat: "figureEight", prop: "sword", mark: "point", at: POINT }),
      }),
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 297, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        id: "cue",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 302, column: 9 },
        ...AutoMovieMotionHumanStageFight.propCue({
          prop: "sword",
          hand: "right",
          pose: { position: DISPLAY, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          approach: 0.6,
          hold: 0.8,
          recover: 0.6,
        }),
      }),
      promises: [
        { type: "order", instants: [at("cue", "accent"), at("cue", "restore")] },
        held("sword", at("cue", "accent")),
        held("sword", at("cue", "restore")),
      ],
    },
    {
      name: "weapon-drop",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 320, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        id: "drop",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 325, column: 9 },
        ...AutoMovieMotionHumanFencing.dropWeapon({
          prop: "sword",
          side: "right",
          holdSeconds: 0.4,
          openSeconds: 0.45,
        }),
      }),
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 346, column: 7 },
      performers: [PERFORMER],
      props: [sword()],
      composition: armed("sword", "grip").play({
        id: "travel",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 351, column: 9 },
        ...AutoMovieMotionHumanFencing.armedTravel({ prop: "sword", mode: "walk", path: [AHEAD], seconds: 4 }),
      }),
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
  prop: IAutoMovieMotionPerformance.IProp,
  handle: string,
  site: string,
  action: string,
  stroke: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore,
  point: IAutoMovieVector3 = POINT,
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 381, column: 5 },
    performers: [PERFORMER],
    props: [prop],
    composition: stroke(armed(prop.id, handle)),
    promises: [
      {
        type: "meet",
        a: { type: "site", prop: prop.id, site },
        b: { type: "world", point },
        during: { type: "at", instants: [at(action)] },
      },
      held(prop.id, at(action)),
    ],
  };
}

/**
 * A sword cut named `cut`: its events in order, the edge on the target at
 * `stroke` and lower there than at `strokeStart`, and the sword still held.
 */
function falling(
  name: string,
  stroke: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore,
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
function armed(prop: string, handle: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 432, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "take",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 437, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop, handle, hand: "right", lift: 0 }),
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

function sword(): IAutoMovieMotionPerformance.IProp {
  return lying(
    "sword",
    requireArchetypeFixture(
      AutoMovieArchetypeSword.create({ kind: "armingSword", id: "sword" }),
    ),
  );
}

function knife(): IAutoMovieMotionPerformance.IProp {
  return lying(
    "knife",
    requireArchetypeFixture(
      AutoMovieArchetypeSword.create({ kind: "knife", id: "knife" }),
    ),
  );
}

function baton(): IAutoMovieMotionPerformance.IProp {
  return lying(
    "club",
    AutoMovieArchetypeClub.create({ location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 483, column: 37 }, kind: "baton", id: "club" }),
  );
}

/** The partner's sword, at the right hand of a partner facing back. */
function facing(subject: string): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 491, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeSword.create({ kind: "armingSword", id: subject }),
    ),
    frame: { position: { x: 0.25, y: 0.95, z: DUEL - 0.2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    fixed: false,
  });
}

/** A weapon standing at the right hand's reach. */
function lying(
  subject: string,
  model: AutoMovieMotionHumanObject.IPlacement["subject"],
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 507, column: 5 },
    subject: model,
    frame: { position: { x: -0.25, y: 0.95, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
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
