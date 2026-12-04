import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";
import type * as EquineStanceRows from "../EquineStanceRows";
import * as EquineStanceSupport from "../EquineStanceSupport";

import { STEP } from "./STEP";
import { LIFT } from "./LIFT";
import { LOAD } from "./LOAD";

/**
 * A spin on the haunches or on the centre: the horse turns `degrees` about
 * the middle of its hind hooves, or of all four on the centre, in increments
 * of at most `STEP`, each increment stepping the outside fore, the inside
 * fore, the outside hind and the inside hind in turn around the pivot, the
 * trunk turning with them; the exit settles over the new anchors.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The spin.
 * Returns: Its plan.
 */
export function spin<Id extends string, D extends string>(
  body: EquineBodyPose.IPrepared<Id, D>,
  start: EquineStanceRows.IState,
  cue: AutoMovieArchetypeEquineStanceCue.ISpin,
): EquineStanceRows.IPlan {
  const increments: number = Math.max(
    1,
    Math.ceil(Math.abs(cue.degrees) / STEP),
  );
  const hinds: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    start.anchors.leftHind,
    start.anchors.rightHind,
  )(0.5);
  const pivot: IAutoMovieVector3 =
    cue.about === "centre"
      ? AutoMovieEngineVector3.prepareLerp(
          hinds,
          AutoMovieEngineVector3.prepareLerp(
            start.anchors.leftFore,
            start.anchors.rightFore,
          )(0.5),
        )(0.5)
      : hinds;
  function turned(k: number): AutoMovieArchetypeFrame.IMotion {
    return AutoMovieArchetypeFrame.turn(
      pivot,
      { x: 0, y: 1, z: 0 },
      (cue.degrees * k) / increments,
    );
  }
  function apply(
    motion: AutoMovieArchetypeFrame.IMotion,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      motion.translation,
      AutoMovieEngineQuaternion.rotateVector(motion.rotation, point),
    );
  }

  // A turn to the left (positive about up) steps the right side first, the outside of the turn.
  const outside: "left" | "right" = cue.degrees > 0 ? "right" : "left";
  const inside: "left" | "right" = outside === "left" ? "right" : "left";
  const order: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
    `${outside}Fore`,
    `${inside}Fore`,
    `${outside}Hind`,
    `${inside}Hind`,
  ];
  const states: EquineStanceRows.IState[] = [start];
  const loads: AutoMovieArchetypeFrame.IMotion[] = [];
  for (let k: number = 0; k < increments; ++k) {
    const goal: AutoMovieArchetypeFrame.IMotion = turned(k + 1);
    const trunk: AutoMovieArchetypeFrame.IMotion =
      AutoMovieArchetypeFrame.chain(goal, start.trunk);
    for (const [j, limb] of order.entries()) {
      const before: EquineStanceRows.IState = states.at(-1)!;
      const loaded: AutoMovieArchetypeFrame.IMotion =
        EquineStanceSupport.moved(
          before.trunk,
          EquineStanceSupport.transfer(body, before, limb),
        );
      loads.push(loaded);
      states.push({
        trunk: EquineStanceSupport.prepareBlend(loaded, trunk)(
          (j + 1) / order.length,
        ),
        anchors: {
          ...before.anchors,
          [limb]: apply(goal, start.anchors[limb]),
        },
      });
    }
  }
  const end: EquineStanceRows.IState = {
    trunk: AutoMovieArchetypeFrame.chain(turned(increments), start.trunk),
    anchors: states.at(-1)!.anchors,
  };
  const steps: number = increments * order.length;
  const transfers: readonly ReturnType<typeof EquineStanceSupport.prepareBlend>[] =
    loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
      EquineStanceSupport.prepareBlend(states[index]!.trunk, motion),
    );
  const stepsOf: readonly ReturnType<typeof EquineStanceSupport.prepareBlend>[] =
    loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
      EquineStanceSupport.prepareBlend(motion, states[index + 1]!.trunk),
    );
  const settle: ReturnType<typeof EquineStanceSupport.prepareBlend> =
    EquineStanceSupport.prepareBlend(states.at(-1)!.trunk, end.trunk);
  const arcs: readonly ((share: number) => IAutoMovieVector3)[] = states.slice(0, -1).map(
    (before: EquineStanceRows.IState, index: number): (share: number) => IAutoMovieVector3 => {
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        order[index % order.length]!;
      return EquineStanceSupport.prepareArc(
        before.anchors[limb],
        states[index + 1]!.anchors[limb],
        LIFT,
      );
    },
  );
  const piece: number = 1 / steps;
  const events: EquineStanceRows.IEvent[] = [];
  const timeOf: (travel: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  for (let s: number = 0; s < steps; ++s) {
    const limb: AutoMovieArchetypeQuadrupedBody.Limb =
      order[s % order.length]!;
    events.push(
      {
        label: `${limb}Off`,
        entry: true,
        time: timeOf((s + LOAD) * piece),
      },
      {
        label: `${limb}On`,
        entry: true,
        time: timeOf((s + 1) * piece),
      },
    );
  }
  return {
    cue,
    start,
    end,
    keys: Array.from(
      { length: steps },
      (_: unknown, s: number): number => (s + (1 + LOAD) / 2) * piece,
    ).concat([1, 2]),
    events,
    goal: (share: number): EquineBodyPose.IGoal => {
      if (share >= 1)
        return {
          trunk: settle(share - 1),
          limbs: EquineStanceSupport.placed(end.anchors),
        };
      const s: number = Math.min(steps - 1, Math.floor(share / piece));
      const local: number = share / piece - s;
      const before: EquineStanceRows.IState = states[s]!;
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        order[s % order.length]!;
      if (local <= LOAD)
        return {
          trunk: transfers[s]!(local / LOAD),
          limbs: EquineStanceSupport.placed(before.anchors),
        };
      const swing: number = eased(
        (local - LOAD) / (1 - LOAD),
      );
      const anchor: IAutoMovieVector3 = arcs[s]!(swing);
      return {
        trunk: stepsOf[s]!(swing),
        limbs: {
          ...EquineStanceSupport.placed(before.anchors),
          [limb]: { kind: "placed", anchor, fold: 0 },
        },
      };
    },
  };
}
