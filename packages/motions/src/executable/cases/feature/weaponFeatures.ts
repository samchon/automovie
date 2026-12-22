import {
  AutoMovieArchetypeClub,
  AutoMovieArchetypeSword,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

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

type Guard = Pick<AutoMovieMotionHumanFencing.IGuard, "goal" | "raise">;
type Attack<T> = Omit<T, "side" | "blade" | "target">;
type Parry = Pick<AutoMovieMotionHumanStrike.IParry, "approach" | "hold" | "along">;
type AxisContact = Pick<AutoMovieMotionHumanStrike.ITaken, "along" | "share">;

interface IWeaponStage {
  sword?: IAutoMovieModelDeclaration;
  rival?: IAutoMovieModelDeclaration;
  knife?: IAutoMovieModelDeclaration;
  baton?: { mass: number; seed: number };
  low?: Guard;
  high?: Guard;
  middle?: Guard;
  thrust?: Attack<AutoMovieMotionHumanFencing.IThrust>;
  riposte?: Attack<AutoMovieMotionHumanFencing.IThrust>;
  lunge?: Attack<AutoMovieMotionHumanStrike.ILunge>;
  cut?: Attack<Omit<AutoMovieMotionHumanFencing.ICut, "from">>;
  strikeCut?: Attack<Parameters<typeof AutoMovieMotionHumanStrike.cut>[0]>;
  knifeStab?: Attack<Parameters<typeof AutoMovieMotionHumanMelee.knifeStab>[0]>;
  clubSwing?: Attack<AutoMovieMotionHumanMelee.ISwing>;
  clubStrike?: Attack<AutoMovieMotionHumanMelee.ISwing>;
  stabOverhand?: Attack<AutoMovieMotionHumanMelee.ISwing>;
  knifeSlash?: Attack<AutoMovieMotionHumanMelee.ISwing>;
  knifeBackslash?: Attack<AutoMovieMotionHumanMelee.ISwing>;
  parry?: Parry & { highOutside: IAutoMovieMotionFrameTarget };
  bind?: Parry & { highOutside: IAutoMovieMotionFrameTarget };
  duel?: {
    /** Stopped meeting on the opponent's blade short of the sternum. */
    thrust: Omit<AutoMovieMotionHumanFencing.ITaken, "blade" | "side" | "taken" | "outcome" | "follow" | "followSeconds">;
    parry: Parry & { share: number };
    taken: AxisContact;
  };
  unplaced?: AxisContact;
  figureEight?: Omit<AutoMovieMotionHumanStageFight.IShow, "prop" | "hand" | "performer">;
}

function guardPose(pose: Guard | undefined, fallback: Guard) {
  const { raise, goal } = pose ?? fallback;
  return { blade: "sword", side: "right", goal, raise, hold: 1 - raise } as const;
}

const axis = { from: "grip", to: "point", edge: "edge" };
const parry = { performer: "b", action: "parry" };

/**
 * A held weapon stays gripped through its stroke, a thrust or a blow brings the
 * named part of the weapon to its target at `stroke`, a higher guard holds the
 * point higher than a lower one, and a dropped weapon leaves the hand.
 */
export function weaponFeatures(stage: IWeaponStage = {}): readonly IMotionFeatureCase[] {
  const sword = () => lying("sword", stage.sword ?? DEFAULT_SWORD_MODEL);
  const knife = () => lying("knife", stage.knife ?? DEFAULT_KNIFE_MODEL);
  return [
    {
      name: "weapon-guard-low-then-high",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 84, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip")
          .play({
            id: "low",
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 91, column: 13 },
            ...AutoMovieMotionHumanFencing.guard({ ...guardPose(stage.low, DEFAULT_LOW_GUARD), guard: "low" }),
          })
          .play({
            id: "high",
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 96, column: 13 },
            ...AutoMovieMotionHumanFencing.guard({ ...guardPose(stage.high, DEFAULT_HIGH_GUARD), guard: "high" }),
          });
      },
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
    meeting("weapon-thrust", "sword", sword, "grip", "point", "thrust", (chain) =>
      chain.play({
        id: "thrust",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 116, column: 9 },
        ...AutoMovieMotionHumanFencing.thrust({
          ...(stage.thrust ?? DEFAULT_THRUST),
          side: "right", blade: "sword", target: THRUST_TARGET,
        }),
      }),
      THRUST_POINT,
    ),
    meeting("weapon-club-swing", "club", () => baton(stage.baton), "grip", "strike", "swing", (chain) =>
      chain.play({
        id: "swing",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 126, column: 9 },
        ...AutoMovieMotionHumanMelee.clubSwing({
          ...(stage.clubSwing ?? DEFAULT_SWING),
          side: "right", blade: "club", target: TARGET,
        }),
      }),
    ),
    meeting("weapon-club-strike", "club", () => baton(stage.baton), "grip", "strike", "chop", (chain) =>
      chain.play({
        id: "chop",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 136, column: 9 },
        ...AutoMovieMotionHumanMelee.clubStrike({
          ...(stage.clubStrike ?? DEFAULT_SWING),
          side: "right", blade: "club", target: TARGET,
        }),
      }),
    ),
    meeting("weapon-knife-stab", "knife", knife, "grip", "point", "stab", (chain) =>
      chain.play({
        id: "stab",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 146, column: 9 },
        ...AutoMovieMotionHumanMelee.knifeStab({
          ...(stage.knifeStab ?? DEFAULT_KNIFE_STAB),
          side: "right", blade: "knife", target: TARGET,
        }),
      }),
    ),
    meeting(
      "weapon-knife-stab-overhand",
      "knife", knife,
      "reverseGrip",
      "point",
      "stab",
      (chain) =>
        chain.play({
          id: "stab",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 162, column: 11 },
          ...AutoMovieMotionHumanMelee.stabOverhand({
            ...(stage.stabOverhand ?? DEFAULT_SWING),
            side: "right", blade: "knife", target: TARGET,
          }),
        }),
    ),
    ...(["knifeSlash", "knifeBackslash"] as const).map(
      (stroke): IMotionFeatureCase => ({
        name: `weapon-${stroke}`,
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 172, column: 9 },
        performers: [PERFORMER],
        get props() { return [knife()]; },
        get composition() {
          return armed("knife", "grip").play({
            id: stroke,
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 178, column: 13 },
            ...AutoMovieMotionHumanMelee[stroke]({
              ...(stage[stroke] ?? DEFAULT_SWING),
              side: "right", blade: "knife", target: TARGET,
            }),
          });
        },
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
    falling(sword, "weapon-fencing-cut", (chain) =>
      chain.play({
        id: "cut",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 202, column: 9 },
        ...AutoMovieMotionHumanFencing.cut({
          ...(stage.cut ?? DEFAULT_CUT),
          side: "right", blade: "sword", target: TARGET, from: "above",
        }),
      }),
    ),
    falling(sword, "weapon-strike-cut", (chain) =>
      chain.play({
        id: "cut",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 212, column: 9 },
        ...AutoMovieMotionHumanStrike.cut({
          ...(stage.strikeCut ?? DEFAULT_SWING),
          side: "right", blade: "sword", target: TARGET,
        }),
      }),
    ),
    meeting("weapon-strike-riposte", "sword", sword, "grip", "point", "riposte", (chain) =>
      chain.play({
        id: "riposte",
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 222, column: 9 },
        ...AutoMovieMotionHumanStrike.riposte({
          ...(stage.riposte ?? DEFAULT_THRUST),
          side: "right", blade: "sword", target: THRUST_TARGET,
        }),
      }),
      THRUST_POINT,
    ),
    // A lunge carries the point to a target beyond the standing arm on the
    // leading foot's long step.
    meeting(
      "weapon-strike-lunge",
      "sword", sword,
      "grip",
      "point",
      "lunge",
      (chain) =>
        chain.play({
          id: "lunge",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 240, column: 11 },
          ...AutoMovieMotionHumanStrike.lunge({
            ...(stage.lunge ?? DEFAULT_LUNGE),
            side: "right", blade: "sword", target: LUNGE_TARGET,
          }),
        }),
      LUNGE,
    ),
    {
      name: "weapon-strike-en-garde",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 250, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip").play({
          id: "guard",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 256, column: 11 },
          ...AutoMovieMotionHumanStrike.enGarde(guardPose(stage.middle, DEFAULT_MIDDLE_GUARD)),
        });
      },
      promises: [
        held("sword", { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
    ...(["parry", "bind"] as const).map(
      (stroke): IMotionFeatureCase => ({
        name: `weapon-strike-${stroke}`,
        location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 268, column: 9 },
        performers: [PERFORMER],
        get props() { return [sword()]; },
        get composition() {
          const drill = stage[stroke] ?? DEFAULT_PARRY;
          return armed("sword", "grip").play({
            id: stroke,
            location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 275, column: 13 },
            ...AutoMovieMotionHumanStrike[stroke]({
              ...drill, blade: "sword", side: "right", axis, line: drill.highOutside,
            }),
          });
        },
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 291, column: 7 },
      performers: [
        PERFORMER,
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: DUEL }, yaw: 180 },
      ],
      get props() { return [sword(), facing("rival", stage.rival ?? DEFAULT_RIVAL_MODEL)]; },
      get composition() {
        const duel = stage.duel ?? DEFAULT_DUEL;
        return [
          armed("sword", "grip")
            .play({
              id: "thrust",
              location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 303, column: 15 },
              ...AutoMovieMotionHumanFencing.thrust({
                ...duel.thrust, blade: "sword", side: "right",
                outcome: { type: "land" }, taken: true, follow: 0, followSeconds: 0,
              }),
            })
            .play({
              id: "taken",
              location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 311, column: 15 },
              ...AutoMovieMotionHumanStrike.taken({ ...duel.taken, blade: "sword", side: "right", axis, against: parry, until: parry }),
            }),
          AutoMovieMotionHumanChain.subject("b")
            .play({
              id: "take",
              location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 317, column: 15 },
              ...AutoMovieMotionHumanHandling.pickUp({ prop: "rival", handle: "grip", hand: "right", lift: 0, reach: 0.35, gripClosed: 0 }),
            })
            .play({
              id: "parry",
              location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 322, column: 15 },
              ...AutoMovieMotionHumanStrike.parry({
                ...duel.parry, blade: "rival", side: "right", axis,
                line: { against: { performer: "a", action: "thrust" }, share: duel.parry.share },
              }),
            }),
        ];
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 344, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip").play({
          id: "taken",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 350, column: 11 },
          ...AutoMovieMotionHumanStrike.taken({ ...(stage.unplaced ?? DEFAULT_UNPLACED), blade: "sword", side: "right", axis, against: parry, until: parry }),
        });
      },
      promises: [{ type: "refuse", axis: "against", value: "parry" }],
    },
    {
      name: "weapon-stage-prop-figure-eight",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 358, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip").play({
          id: "beat",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 364, column: 11 },
          ...AutoMovieMotionHumanStageFight.stageProp({ ...(stage.figureEight ?? DEFAULT_FIGURE_EIGHT), performer: "a", hand: "right", prop: "sword" }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 396, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip").play({
          id: "cue",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 402, column: 11 },
          ...AutoMovieMotionHumanStageFight.propCue({
            performer: "a",
            prop: "sword",
            hand: "right",
            pose: { position: DISPLAY, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            approach: 0.6,
            hold: 0.8,
            recover: 0.6,
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("cue", "accent"), at("cue", "restore")] },
        held("sword", at("cue", "accent")),
        held("sword", at("cue", "restore")),
      ],
    },
    {
      name: "weapon-drop",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 422, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip").play({
          id: "drop",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 428, column: 11 },
          ...AutoMovieMotionHumanFencing.dropWeapon({
            prop: "sword",
            side: "right",
            holdSeconds: 0.4,
            openSeconds: 0.45,
          }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 450, column: 7 },
      performers: [PERFORMER],
      get props() { return [sword()]; },
      get composition() {
        return armed("sword", "grip").play({
          id: "travel",
          location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 456, column: 11 },
          ...AutoMovieMotionHumanFencing.armedTravel({ side: "right", prop: "sword", mode: "walk", path: [AHEAD], seconds: 4 }),
        });
      },
      promises: [
        {
          type: "meet",
          a: { type: "root" },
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
  id: string,
  create: () => IAutoMovieMotionPerformance.IProp,
  handle: string,
  site: string,
  action: string,
  stroke: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore,
  point: IAutoMovieVector3 = POINT,
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 488, column: 5 },
    performers: [PERFORMER],
    get props() { return [create()]; },
    get composition() {
      return stroke(armed(id, handle));
    },
    promises: [
      {
        type: "meet",
        a: { type: "site", prop: id, site },
        b: { type: "world", point },
        during: { type: "at", instants: [at(action)] },
      },
      held(id, at(action)),
    ],
  };
}

/**
 * A sword cut named `cut`: its events in order, the edge on the target at
 * `stroke` and lower there than at `strokeStart`, and the sword still held.
 */
function falling(
  sword: () => IAutoMovieMotionPerformance.IProp,
  name: string,
  stroke: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore,
): IMotionFeatureCase {
  const edge = { type: "site", prop: "sword", site: "edge" } as const;
  const cut = meeting(name, "sword", sword, "grip", "edge", "cut", stroke);
  return {
    name: cut.name, location: cut.location, performers: cut.performers,
    get props() { return cut.props!; },
    get composition() { return cut.composition; },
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
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 544, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "take",
      location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 549, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop, handle, hand: "right", lift: 0, reach: 0.35, gripClosed: 0 }),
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

function baton(input: IWeaponStage["baton"]): IAutoMovieMotionPerformance.IProp {
  const { mass, seed } = input ?? DEFAULT_BATON;
  return lying(
    "club",
    AutoMovieArchetypeClub.create({ location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 578, column: 5 }, kind: "baton", id: "club", mass }, seed),
  );
}

/** The partner's sword, at the right hand of a partner facing back. */
function facing(subject: string, model: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 586, column: 5 },
    subject: model,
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
    location: { file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts", line: 600, column: 5 },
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
const TARGET: IAutoMovieMotionFrameTarget = { type: "world", transform: { position: POINT, rotation: AutoMovieGeometryQuaternion.identity() } };
const THRUST_POINT: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.25 };
const THRUST_TARGET: IAutoMovieMotionFrameTarget = { type: "world", transform: { position: THRUST_POINT, rotation: AutoMovieGeometryQuaternion.identity() } };

/** Two fencers' distance, root to root, metres. */
const DUEL: number = 1.6;

/** A point at chest height 1.8 m ahead, past the standing arm and blade. */
const LUNGE: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.8 };
const LUNGE_TARGET: IAutoMovieMotionFrameTarget = { type: "world", transform: { position: LUNGE, rotation: AutoMovieGeometryQuaternion.identity() } };

/** A display pose of a held prop in the root frame: raised before the right shoulder. */
const DISPLAY: IAutoMovieVector3 = { x: -0.2, y: 1.4, z: 0.35 };

/** Where the armed walk ends. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };

const WEAPON_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/weaponFeatures.ts",
  line: 630,
  column: 7,
};

const IDENTITY = AutoMovieGeometryQuaternion.identity();

const DEFAULT_SWORD_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeSword.create({
  location: WEAPON_LOCATION,
  kind: "armingSword",
  id: "sword",
}, 1);

const DEFAULT_RIVAL_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeSword.create({
  location: WEAPON_LOCATION,
  kind: "armingSword",
  id: "rival",
}, 2);

const DEFAULT_KNIFE_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeSword.create({
  location: WEAPON_LOCATION,
  kind: "knife",
  bladeLength: 0.178,
  bladeWidth: 0.028,
  hiltLength: 0.12,
  balance: 0.02,
  mass: 0.28,
  id: "knife",
}, 1);

const DEFAULT_BATON: NonNullable<IWeaponStage["baton"]> = {
  mass: 0.55,
  seed: 1,
};

const DEFAULT_LOW_GUARD: Guard = {
  goal: { type: "world", transform: { position: { x: -0.25, y: 0.95, z: 0.25 }, rotation: IDENTITY } },
  raise: 0.45,
};

const DEFAULT_MIDDLE_GUARD: Guard = {
  goal: { type: "world", transform: { position: { x: -0.2, y: 1.18, z: 0.32 }, rotation: IDENTITY } },
  raise: 0.45,
};

const DEFAULT_HIGH_GUARD: Guard = {
  goal: { type: "world", transform: { position: { x: -0.2, y: 1.4, z: 0.35 }, rotation: IDENTITY } },
  raise: 0.45,
};

const DEFAULT_THRUST: NonNullable<IWeaponStage["thrust"]> = {
  outcome: { type: "land" },
  speed: 6,
  through: { x: 0, y: 0, z: 1 },
  delivery: 0.35,
  follow: 0,
  followSeconds: 0,
  recovery: 0.45,
};

const DEFAULT_KNIFE_STAB: NonNullable<IWeaponStage["knifeStab"]> = {
  outcome: { type: "land" },
  speed: 6,
  delivery: 0.35,
  follow: 0,
  followSeconds: 0,
  recovery: 0.45,
};

const DEFAULT_WINDUP: AutoMovieMotionHumanFencing.ILine["windup"] = {
  target: {
    type: "world",
    transform: { position: { x: -0.25, y: 1.55, z: 0.35 }, rotation: IDENTITY },
  },
};

const DEFAULT_SWING: NonNullable<IWeaponStage["clubSwing"]> = {
  outcome: { type: "land" },
  speed: 8,
  swing: 60,
  windup: DEFAULT_WINDUP,
  windupSeconds: 0.35,
  delivery: 0.35,
  follow: 0.1,
  followSeconds: 0.15,
  recovery: 0.45,
};

const DEFAULT_CUT: NonNullable<IWeaponStage["cut"]> = {
  outcome: { type: "land" },
  speed: 8,
  through: { x: 0, y: -1, z: 0 },
  swing: 60,
  windup: DEFAULT_WINDUP,
  windupSeconds: 0.35,
  delivery: 0.35,
  follow: 0.1,
  followSeconds: 0.15,
  recovery: 0.45,
};

const DEFAULT_LUNGE: NonNullable<IWeaponStage["lunge"]> = {
  ...DEFAULT_THRUST,
  lead: "right",
  travel: 0.6,
};

const DEFAULT_PARRY: NonNullable<IWeaponStage["parry"]> = {
  approach: 0.4,
  hold: 0.5,
  along: 0,
  highOutside: {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: { shares: { chestBreadth: -0.5 } },
    y: { from: { type: "link", link: "rightUpperArm" }, shares: { upperArm: -1 } },
    z: { from: { type: "link", link: "rightUpperArm" }, shares: { forearm: 1 } },
    facing: {
      z: { x: 0, y: 1, z: 0 },
      y: { x: -1, y: 0, z: 0 },
    },
  },
};

const DEFAULT_DUEL: NonNullable<IWeaponStage["duel"]> = {
  thrust: {
    target: { type: "site", entity: "b", site: "sternum" },
    speed: 6,
    through: { x: 0, y: 0, z: 1 },
    delivery: 0.35,
  },
  parry: {
    approach: 0.35,
    hold: 0.5,
    along: 0.35,
    share: 0.5,
  },
  taken: {
    along: 0.65,
    share: 0.35,
  },
};

const DEFAULT_UNPLACED: AxisContact = {
  along: 1,
  share: 0,
};

const DEFAULT_FIGURE_EIGHT: NonNullable<IWeaponStage["figureEight"]> = {
  frame: { type: "root" },
  path: [
    { time: "start", pose: { type: "root", entity: "sword" } },
    { time: "strokeStart", pose: { position: { x: -0.28, y: 1.28, z: 0.35 }, rotation: IDENTITY } },
    { time: "stroke", pose: { position: { x: -0.15, y: 1.2, z: 0.45 }, rotation: IDENTITY } },
    { time: "strokeEnd", pose: { position: { x: -0.05, y: 1.25, z: 0.38 }, rotation: IDENTITY } },
    { time: "end", pose: { type: "root", entity: "sword" } },
  ],
  windup: 0.3,
  approach: 0.35,
  hold: 0.3,
  recover: 0.35,
};
