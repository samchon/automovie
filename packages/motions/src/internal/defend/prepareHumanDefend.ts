import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { STRIKING_RANGES } from "../striking-actions/STRIKING_RANGES";
import { DEFEND_MOVEMENT } from "./DEFEND_MOVEMENT";
import { defendTelegraph } from "./defendTelegraph";

type Instant = "start" | "wait" | "read" | "set" | "release" | "recovered" | "end";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Seconds the defence holds past the strike's contact (provisional). */
const HOLD: number = 0.05;

/**
 * A defence against one placed strike at this performer: a glove, elbow,
 * forearm or shin set where the incoming weapon will be, or the head moved off
 * its line.
 *
 * When: the defence outcome law (`AutoMovieMotionHumanWeapon.defend`) starts
 * the movement after the defender's reaction to the strike's launch, earlier by
 * what its telegraph shows; the placed strike is not stretched. The defence is
 * set one movement later, held to 0.05 s past the strike's contact
 * (provisional), and returned over a punch's recovery (`STRIKING_RANGES`).
 *
 * Where: at the read the defender sees the attacker's limb moving most toward
 * the struck region over the last 1/24 s, and the line from it to the region.
 * The shares and offsets are the legacy defence's (provisional).
 */
export function prepareHumanDefend(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
): IAutoMovieMotionHumanPrepared {
  const { kind, against, outcome } = context.params;
  const attack: IAutoMovieMotionHumanPlacedAction = context.action(against);
  const at: IAutoMovieMotionTarget | undefined = (
    attack.params as { at?: IAutoMovieMotionTarget }
  ).at;
  if (at?.kind !== "person" || at.subject !== context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "against",
      value: against,
      reason: `${against} does not strike ${context.subject}`,
      fix: "name the anchor of a strike aimed at this performer",
    });
  const event = (name: string): number | undefined =>
    attack.motion.events.find((e) => e.name === name)?.time;
  // A feint has no contact: the defender bites at the moment its shown strike
  // would have landed.
  const contact: number | undefined =
    event("impact") ?? event("shown") ?? event("chamber");
  if (contact === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "against",
      value: against,
      reason: `${against} has no contact or shown peak to defend against`,
      fix: "defend against the anchor of a strike that lands or is shown",
    });
  const local = (time: number): number => attack.offset + time - context.offset;
  const hit: number = local(contact);
  const movement: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: DEFEND_MOVEMENT });
  const recovery: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.punchRecovery,
    });
  const decided: IAutoMovieMotionHumanDefenceOutcome.IDecision =
    AutoMovieMotionHumanWeapon.defend(context, {
      attack: {
        launch: local(event("launch") ?? 0),
        hit,
        telegraph: defendTelegraph(attack),
        stretch: [1, 1],
      },
      movement: movement.value,
      ...(outcome === undefined ? {} : { forced: outcome }),
    });
  const begin: number = Math.max(0, decided.start);
  const set: number = begin + movement.value;
  const release: number = Math.max(set, hit + HOLD);
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence<"wait" | "read" | "set" | "release", "recovered">(context, {
      phases: [
        { name: "wait", length: begin, fixed: true, event: false },
        { name: "read", length: movement.value, fixed: true },
        { name: "set", length: release - set, fixed: true },
        { name: "release", length: recovery.value, fixed: true },
      ],
      names: { end: "recovered" },
    });

  // What the defender sees at the read.
  const m = context.body.measure;
  const region: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: at.region },
  })(0).position;
  const limbs: readonly AutoMovieHumanoidBone[] =
    attack.family === "punch"
      ? ["leftHand", "rightHand"]
      : attack.family === "knee"
        ? ["leftLowerLeg", "rightLowerLeg"]
        : attack.family === "kick" || attack.family === "footStrike"
          ? ["leftFoot", "rightFoot"]
          : ["leftHand", "rightHand", "leftFoot", "rightFoot"];
  const bones: (t: number) => IAutoMovieResolvedBones = context
    .performer(attack.subject)
    .prepareBones(limbs);
  const film: number = context.offset + begin;
  const now: IAutoMovieResolvedBones = bones(film);
  const before: IAutoMovieResolvedBones = bones(film - 1 / 24);
  let weapon: IAutoMovieVector3 = now[AutoMovieEngineBoneIndex[limbs[0]!]]!.worldPosition;
  let best: number = -Infinity;
  for (const bone of limbs) {
    const index: number = AutoMovieEngineBoneIndex[bone];
    const point: IAutoMovieVector3 = now[index]!.worldPosition;
    const toward: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, before[index]!.worldPosition),
      AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.subtract(region, point)),
    );
    if (toward > best) {
      best = toward;
      weapon = point;
    }
  }
  const incoming: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(region, weapon),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(UP, incoming),
  );
  // The side of the line the weapon is not on.
  const outside: number =
    AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(weapon, region), across) > 0
      ? -1
      : 1;
  const lead: AutoMovieHumanSide = AutoMovieMotionHumanGuard.stance(context).lead;
  const attacked: AutoMovieHumanSide = /Left$/.test(at.region)
    ? "left"
    : /Right$/.test(at.region)
      ? "right"
      : lead;
  // The head clears a fist's line by its radius, the fist's half-width (0.23
  // of the hand's length, Pheasant and Haslegrave's hand breadth) and 4 cm.
  const fist: number = 0.23 * m.hand;
  const clear: number = m.headRadius + fist + 0.04;
  const trunk: number = m.eyeHeight - m.hipHeight;
  const tilt = (lateral: number): number =>
    (Math.asin(Math.min(1, lateral / trunk)) * 180) / Math.PI;
  const yaw: number = (context.entry.posture.yaw * Math.PI) / 180;
  // Degrees from the facing toward the performer's left.
  const azimuth = (d: IAutoMovieVector3): number =>
    (Math.atan2(
      d.x * Math.cos(yaw) - d.z * Math.sin(yaw),
      d.x * Math.sin(yaw) + d.z * Math.cos(yaw),
    ) *
      180) /
    Math.PI;
  const window = { phases, start: "read", end: "recovered", rise: movement.value, fall: recovery.value } as const;
  const world = (point: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const arm = (
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanEffector,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanReach.arm<Instant>(context, {
      phases,
      side,
      start: "read",
      back: "recovered",
      stages: [
        {
          type: "goal",
          start: "set",
          end: "release",
          goal: { effector, target: world(point), align: "frame" },
        },
      ],
    });
  const guard = (sides: readonly AutoMovieHumanSide[]): IAutoMovieMotionHumanPreparedPart[] =>
    sides.length === 0
      ? []
      : [AutoMovieMotionHumanGuard.hold<Instant>(context, { phases, start: "start", end: "end", lead, sides })];
  const other: AutoMovieHumanSide = attacked === "left" ? "right" : "left";
  const ahead = (distance: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(region, AutoMovieEngineVector3.scale(incoming, distance));

  const parts: IAutoMovieMotionHumanPreparedPart[] = [];
  switch (kind) {
    case "cover": {
      // The glove over the region, palm toward the line, a forearm's radius and
      // a fist's width before it; both gloves for a central region.
      const point: IAutoMovieVector3 = ahead(m.forearmRadius + 2 * fist);
      const sides: AutoMovieHumanSide[] =
        /Left$|Right$/.test(at.region) ? [attacked] : ["left", "right"];
      for (const side of sides) parts.push(arm(side, { type: "hand", side, surface: "palm" }, point));
      parts.push(...guard((["left", "right"] as const).filter((s) => !sides.includes(s))));
      break;
    }
    case "parry": {
      // The glove on the weapon's outer side meets it a forearm ahead of the
      // region and turns it aside.
      const side: AutoMovieHumanSide = outside > 0 ? "left" : "right";
      parts.push(arm(side, { type: "hand", side, surface: "palm" }, ahead(m.forearm)));
      parts.push(...guard([side === "left" ? "right" : "left"]));
      break;
    }
    case "elbowBlock":
      // The elbow dropped over the region, a forearm's radius before it.
      parts.push(arm(attacked, { type: "elbow", side: attacked }, ahead(m.forearmRadius)));
      parts.push(...guard([other]));
      break;
    case "highBlock": {
      // The forearm braced beside the head before the temple.
      const temple: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "site", site: attacked === "left" ? "templeLeft" : "templeRight" },
      })(0).position;
      parts.push(
        arm(
          attacked,
          { type: "forearm", side: attacked },
          AutoMovieEngineVector3.subtract(temple, AutoMovieEngineVector3.scale(incoming, m.forearmRadius)),
        ),
      );
      parts.push(...guard([other]));
      break;
    }
    case "slip":
      // The head leaned 0.7 of the clearance outside the weapon, the hips 0.3.
      parts.push(
        AutoMovieMotionHumanTrunk.lean<Instant>(context, {
          ...window,
          toward: { type: "heading", azimuth: azimuth(AutoMovieEngineVector3.scale(across, outside)) },
          angle: tilt(0.7 * clear),
          shift: 0.3 * clear,
        }),
        ...guard(["left", "right"]),
      );
      break;
    case "roll":
      // The head dropped under the line by two head radii, the trunk 15° forward.
      parts.push(
        AutoMovieMotionHumanTrunk.crouch<Instant>(context, {
          ...window,
          depth: 2 * m.headRadius,
          pitch: 15,
        }),
        ...guard(["left", "right"]),
      );
      break;
    case "sway":
      // The upper body leaned back from the line until the head clears it.
      parts.push(
        AutoMovieMotionHumanTrunk.lean<Instant>(context, {
          ...window,
          toward: { type: "heading", azimuth: azimuth(incoming) },
          angle: tilt(1.05 * clear),
          shift: 0.3 * clear,
        }),
        ...guard(["left", "right"]),
      );
      break;
    case "check": {
      // The attacked side's knee up and out, the shin turned into the kick, over
      // the hips carried 0.6 of the way to the standing ankle.
      const hip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "site", site: attacked === "left" ? "hipLeft" : "hipRight" },
      })(0).position;
      const ankle: IAutoMovieVector3 = context.entry.feet[other].ankle;
      const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({ x: -incoming.x, y: 0, z: -incoming.z });
      const sideways: IAutoMovieVector3 = AutoMovieEngineVector3.scale(across, outside);
      const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        hip,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(forward, -0.55), AutoMovieEngineVector3.scale(UP, 0.7)),
              AutoMovieEngineVector3.scale(sideways, -0.35),
            ),
          ),
          m.thigh,
        ),
      );
      const foot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        knee,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(UP, -0.9), AutoMovieEngineVector3.scale(forward, -0.2)),
          ),
          m.shank,
        ),
      );
      const hips: IAutoMovieVector3 = context.entry.posture.root;
      const over: IAutoMovieVector3 = { x: ankle.x - hips.x, y: 0, z: ankle.z - hips.z };
      parts.push(
        AutoMovieMotionHumanTrunk.lean<Instant>(context, {
          ...window,
          toward: { type: "heading", azimuth: azimuth(over) },
          shift: 0.6 * AutoMovieEngineVector3.length(over),
        }),
        AutoMovieMotionHumanReach.leg<Instant>(context, {
          phases,
          side: attacked,
          start: "read",
          back: "recovered",
          stages: [
            {
              type: "goal",
              start: "set",
              end: "release",
              goal: { effector: { type: "foot", side: attacked }, target: world(foot), align: "frame" },
            },
          ],
        }),
        ...guard(["left", "right"]),
      );
      break;
    }
  }
  parts.push(
    prepareHumanPart({
      events: [{ name: "contact", time: Math.min(phases.time("end"), Math.max(0, hit)) }],
      variations: [movement.use, recovery.use],
    }),
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "defend",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "set",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "punch", window: { start: "contact", end: 1 }, blend: "quick" },
        { target: "defend", window: { start: "contact", end: 1 }, blend: "quick" },
      ],
    }),
  });
}

