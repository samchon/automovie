import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { caprioleEquineAirs } from "../equine-flight/caprioleEquineAirs";
import { heldEquineAirs } from "../equine-flight/heldEquineAirs";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import { ownsEquineStanceExtras } from "./ownsEquineStanceExtras";
import { planEquineStanceExtras as equineStanceExtrasPlan } from "./planEquineStanceExtras";
import { crowHopsEquineStanceMoves } from "./crowHopsEquineStanceMoves";
import { setBackEquineStanceMoves } from "./setBackEquineStanceMoves";
import { spinEquineStanceMoves } from "./spinEquineStanceMoves";
import { alongEquineStanceSupport } from "./alongEquineStanceSupport";
import { foldedEquineStanceSupport } from "./foldedEquineStanceSupport";
import { headingEquineStanceSupport } from "./headingEquineStanceSupport";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "./prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";

/**
 * Plan one response from a state.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The response.
 * Returns: Its plan.
 */
export function planEquineStanceRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): IEquineStanceRowsPlan {
  const base: Pick<IEquineStanceRowsPlan, "cue" | "start" | "end"> = {
    cue,
    start,
    end: start,
  };
  if (
    cue.kind === "shift" ||
    cue.kind === "startle" ||
    cue.kind === "baulk"
  ) {
    const shift: IAutoMovieVector3 =
      cue.kind === "shift"
        ? { x: cue.x, y: cue.y, z: cue.z }
        : cue.kind === "startle"
          ? STARTLE
          : BAULK;
    return {
      ...base,
      keys: [1],
      events: [],
      goal: (share: number): IEquineBodyPoseGoal => ({
        trunk: movedEquineStanceSupport(
          start.trunk,
          alongEquineStanceSupport(
            start.trunk,
            AutoMovieEngineVector3.scale(shift, share),
          ),
        ),
        limbs: placedEquineStanceSupport(start.anchors),
      }),
    };
  }
  if (cue.kind === "hoof") {
    const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
      start.trunk,
      transferEquineStanceSupport(body, start, cue.limb),
    );
    const chain: readonly IAutoMovieVector3[] = body.chain(cue.limb, loaded, {
      kind: "placed",
      anchor: start.anchors[cue.limb],
      fold: 0,
    });
    const turns: readonly [number, number, number, number] =
      cue.limb.endsWith("Fore") ? FOLDS.foreLift : FOLDS.hindLift;
    const load: ReturnType<typeof prepareBlendEquineStanceSupport> =
      prepareBlendEquineStanceSupport(start.trunk, loaded);
    const time: number =
      AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(LOAD);
    return {
      ...base,
      keys: [LOAD, 1],
      events: [
        { label: `${cue.limb}Off`, entry: true, time },
        { label: `${cue.limb}On`, entry: false, time },
      ],
      goal: (share: number): IEquineBodyPoseGoal =>
        share <= LOAD
          ? {
              trunk: load(share / LOAD),
              limbs: placedEquineStanceSupport(start.anchors),
            }
          : {
              trunk: loaded,
              limbs: {
                ...placedEquineStanceSupport(start.anchors),
                [cue.limb]: foldedEquineStanceSupport(
                  chain,
                  turns,
                  (share - LOAD) / (1 - LOAD),
                ),
              },
            },
    };
  }
  if (cue.kind === "stepAside") return step(body, start, cue);
  if (cue.kind === "spin") return spinEquineStanceMoves(body, start, cue);
  if (cue.kind === "crowHops")
    return crowHopsEquineStanceMoves(body, start, cue, planEquineStanceRows);
  if (cue.kind === "setBack")
    return setBackEquineStanceMoves(body, start, cue);
  if (cue.kind === "capriole") return caprioleEquineAirs(body, start, cue);
  if (cue.kind === "air" || cue.kind === "courbette")
    return heldEquineAirs(
      body,
      cue,
      (rear: AutoMovieArchetypeEquineStanceCue.IRear) =>
        pitch(body, start, rear),
    );
  if (ownsEquineStanceExtras(cue))
    return equineStanceExtrasPlan(body, start, cue);
  return pitch(body, start, cue);
}

/**
 * A step aside: each hoof in turn, the weight moved off it first, then swung
 * on a lifted path; the exit settles over the new anchors.
 */
function step<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.IStepAside,
): IEquineStanceRowsPlan {
  const sign: number = cue.side === "left" ? 1 : -1;
  const offset: IAutoMovieVector3 = alongEquineStanceSupport(start.trunk, {
    x: sign * cue.width,
    y: 0,
    z: 0,
  });
  const near: AutoMovieArchetypeEquineExpressionCue.Side = cue.side;
  const far: AutoMovieArchetypeEquineExpressionCue.Side =
    cue.side === "left" ? "right" : "left";
  const order: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
    `${near}Fore`,
    `${near}Hind`,
    `${far}Fore`,
    `${far}Hind`,
  ];
  const states: IEquineStanceRowsState[] = [start];
  const loads: AutoMovieArchetypeFrame.IMotion[] = [];
  for (const limb of order) {
    const before: IEquineStanceRowsState = states.at(-1)!;
    const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
      before.trunk,
      transferEquineStanceSupport(body, before, limb),
    );
    loads.push(loaded);
    states.push({
      trunk: loaded,
      anchors: {
        ...before.anchors,
        [limb]: AutoMovieEngineVector3.add(before.anchors[limb], offset),
      },
    });
  }
  const end: IEquineStanceRowsState = {
    trunk: movedEquineStanceSupport(start.trunk, offset),
    anchors: states.at(-1)!.anchors,
  };
  const quarter: number = 1 / order.length;
  const transfers: readonly ReturnType<typeof prepareBlendEquineStanceSupport>[] =
    loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
      prepareBlendEquineStanceSupport(states[index]!.trunk, motion),
    );
  const settle: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(states.at(-1)!.trunk, end.trunk);
  const arcs: readonly ((share: number) => IAutoMovieVector3)[] = order.map(
    (limb: AutoMovieArchetypeQuadrupedBody.Limb, index: number): (share: number) => IAutoMovieVector3 =>
      prepareArcEquineStanceSupport(
        states[index]!.anchors[limb],
        states[index + 1]!.anchors[limb],
        LIFT,
      ),
  );
  const timeOf: (travel: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const events: IEquineStanceRowsEvent[] = order.flatMap(
    (limb: AutoMovieArchetypeQuadrupedBody.Limb, k: number): IEquineStanceRowsEvent[] => [
      {
        label: `${limb}Off`,
        entry: true,
        time: timeOf((k + LOAD) * quarter),
      },
      {
        label: `${limb}On`,
        entry: true,
        time: timeOf((k + 1) * quarter),
      },
    ],
  );
  return {
    cue,
    start,
    end,
    keys: order
      .flatMap(
        (_: AutoMovieArchetypeQuadrupedBody.Limb, k: number): number[] => [
          (k + LOAD) * quarter,
          (k + (1 + LOAD) / 2) * quarter,
        ],
      )
      .concat([1, 2]),
    events,
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share >= 1)
        return {
          trunk: settle(share - 1),
          limbs: placedEquineStanceSupport(end.anchors),
        };
      const k: number = Math.min(
        order.length - 1,
        Math.floor(share / quarter),
      );
      const local: number = share / quarter - k;
      const before: IEquineStanceRowsState = states[k]!;
      const limb: AutoMovieArchetypeQuadrupedBody.Limb = order[k]!;
      if (local <= LOAD)
        return {
          trunk: transfers[k]!(local / LOAD),
          limbs: placedEquineStanceSupport(before.anchors),
        };
      const swing: number = eased(
        (local - LOAD) / (1 - LOAD),
      );
      const anchor: IAutoMovieVector3 = arcs[k]!(swing);
      return {
        trunk: loads[k]!,
        limbs: {
          ...placedEquineStanceSupport(before.anchors),
          [limb]: { kind: "placed", anchor, fold: 0 },
        },
      };
    },
  };
}

/**
 * A rear or a buck: gather onto the supports that stay, then pitch about them
 * with the released pair folded.
 */
function pitch<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: Pitched,
): IEquineStanceRowsPlan {
  const rear: boolean = cue.kind === "rear";
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  function joint(end: End): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        body.chains[`left${end}`][0]!,
        body.chains[`right${end}`][0]!,
      ),
      0.5,
    );
  }
  const shoulders: IAutoMovieVector3 = joint("Fore");
  const hips: IAutoMovieVector3 = joint("Hind");
  const span: number = Math.abs(shoulders.z - hips.z);

  // The gather pitches about the pair that stays at rest, lowering the other end by GATHER.
  const gather: number = (Math.asin(GATHER / span) * 180) / Math.PI;
  const signed: number = rear ? gather : -gather;
  const gathered: AutoMovieArchetypeFrame.IMotion =
    AutoMovieArchetypeFrame.chain(
      turnEquineBodyPose(
        signed,
        0,
        pointEquineBodyPose(start.trunk, rear ? shoulders : hips),
        { x: 0, y: 0, z: 0 },
        heading,
      ),
      start.trunk,
    );
  const released: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = rear
    ? ["leftFore", "rightFore"]
    : ["leftHind", "rightHind"];
  // Each released limb's chain, at the limb's place among the released.
  const chains: readonly (readonly IAutoMovieVector3[])[] = released.map(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): readonly IAutoMovieVector3[] =>
      body.chain(limb, gathered, {
        kind: "placed",
        anchor: start.anchors[limb],
        fold: 0,
      }),
  );
  const pivot: IAutoMovieVector3 = pointEquineBodyPose(
    gathered,
    rear ? hips : shoulders,
  );
  const target: number = rear ? cue.pitch : -cue.pitch;
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(LOAD);
  return {
    cue,
    start,
    end: start,
    keys: [LOAD, 1],
    events: released.flatMap(
      (limb: AutoMovieArchetypeQuadrupedBody.Limb): IEquineStanceRowsEvent[] => [
        { label: `${limb}Off`, entry: true, time },
        { label: `${limb}On`, entry: false, time },
      ],
    ),
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share <= LOAD)
        return {
          trunk: AutoMovieArchetypeFrame.chain(
            turnEquineBodyPose(
              (signed * share) / LOAD,
              0,
              pointEquineBodyPose(start.trunk, rear ? shoulders : hips),
              { x: 0, y: 0, z: 0 },
              heading,
            ),
            start.trunk,
          ),
          limbs: placedEquineStanceSupport(start.anchors),
        };
      const lift: number = (share - LOAD) / (1 - LOAD);
      const limbs: Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        EquineBodyPoseLimb
      > = placedEquineStanceSupport(start.anchors);
      for (const [place, limb] of released.entries())
        limbs[limb] = foldedEquineStanceSupport(
          chains[place]!,
          rear ? FOLDS.rear : FOLDS.kick,
          lift,
        );
      return {
        trunk: AutoMovieArchetypeFrame.chain(
          turnEquineBodyPose(
            (target - signed) * lift,
            0,
            pivot,
            { x: 0, y: 0, z: 0 },
            heading,
          ),
          gathered,
        ),
        limbs,
      };
    },
  };
}

/**
 * The startle's drop and draw over the planted hooves, metres in the stance's
 * frame: authored.
 */
const STARTLE: IAutoMovieVector3 = { x: 0, y: -0.05, z: -0.06 };

/**
 * The baulk's brace back, metres: authored.
 */
const BAULK: IAutoMovieVector3 = { x: 0, y: -0.02, z: -0.12 };

/**
 * The haunches' lowering before a rear, and the forehand's before a buck,
 * metres: authored.
 */
const GATHER: number = 0.06;

/**
 * The share of an entry spent moving the weight before a support is released:
 * authored.
 */
const LOAD: number = 0.35;

/**
 * A stepping hoof's peak lift, metres: authored.
 */
const LIFT: number = 0.08;

/**
 * Folded limbs' joint turns, degrees, shoulder or hip first, positive swinging
 * the distal end back: authored poses.
 */
const FOLDS: Readonly<Record<Fold, readonly [number, number, number, number]>> =
  {
    foreLift: [25, 10, 95, 40],
    hindLift: [-20, 15, -50, 30],
    rear: [-40, -10, 100, 20],
    kick: [45, -10, 20, 10],
  };

/**
 * A folded limb pose of the rows.
 */
type Fold = "foreLift" | "hindLift" | "rear" | "kick";

/**
 * A limb end of the body.
 */
type End = "Fore" | "Hind";

/**
 * A response that pitches the trunk.
 */
type Pitched =
  | AutoMovieArchetypeEquineStanceCue.IRear
  | AutoMovieArchetypeEquineStanceCue.IBuck;
