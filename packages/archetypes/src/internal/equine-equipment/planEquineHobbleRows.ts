import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeEquineHobble } from "../../animals/AutoMovieArchetypeEquineHobble";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePlaced } from "../equine-body-placement/IEquineBodyPosePlaced";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import type { IEquineHobbleCueHops } from "./IEquineHobbleCueHops";
import type { IEquineStanceRowsEvent } from "../equine-footing/IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { alongEquineStanceSupport } from "../equine-footing/alongEquineStanceSupport";
import { headingEquineStanceSupport } from "../equine-footing/headingEquineStanceSupport";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "../equine-footing/prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "../equine-footing/prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "../equine-footing/transferEquineStanceSupport";

/**
 * Plan the hops from a state.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The hops.
 * Returns: Its plan.
 * For a count that is not whole and
 * positive, a nonpositive length or strap, or fores already standing wider
 * than the strap.
 */
export function planEquineHobbleRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: IEquineHobbleCueHops,
): IEquineStanceRowsPlan {
  // Where the cuffs close: `AutoMovieArchetypeEquineHobble.ABOVE` up each fore cannon from its fetlock, as the pose places it.
  function apart(goal: IEquineBodyPoseGoal): number {
    function cuff(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): IAutoMovieVector3 {
      const chain: readonly IAutoMovieVector3[] = body.chain(
        limb,
        goal.trunk,
        goal.limbs[limb],
      );
      return AutoMovieEngineVector3.addScaled(
        chain[3]!,
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(chain[2]!, chain[3]!),
        ),
        AutoMovieArchetypeEquineHobble.ABOVE,
      );
    }
    return AutoMovieEngineVector3.distance(
      cuff("leftFore"),
      cuff("rightFore"),
    );
  }
  if (cue.count < 1 || cue.length <= 0 || cue.strap <= 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "horse",
      axis: "hops",
      value: cue.count,
      feasible: null,
      reason:
        "hops are a whole number from one of a positive length in a strap of positive length",
      fix: "Give whole positive hops of a positive length and a positive strap.",
    });
  const forward: IAutoMovieVector3 = alongEquineStanceSupport(start.trunk, {
    x: 0,
    y: 0,
    z: cue.length,
  });
  function shifted(
    anchor: IAutoMovieVector3,
    hops: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(anchor, forward, hops);
  }
  function carried(
    trunk: AutoMovieArchetypeFrame.IMotion,
    share: number,
  ): AutoMovieArchetypeFrame.IMotion {
    return movedEquineStanceSupport(
      trunk,
      AutoMovieEngineVector3.scale(forward, share),
    );
  }

  // Each hop's states: after the fores, after the left hind, after the right hind; and each hind's loaded trunk.
  const states: IEquineStanceRowsState[] = [start];
  const loads: AutoMovieArchetypeFrame.IMotion[] = [];
  for (let k: number = 0; k < cue.count; ++k) {
    const before: IEquineStanceRowsState = states.at(-1)!;
    const fores: IEquineStanceRowsState = {
      trunk: carried(before.trunk, 0.5),
      anchors: {
        ...before.anchors,
        leftFore: shifted(start.anchors.leftFore, k + 1),
        rightFore: shifted(start.anchors.rightFore, k + 1),
      },
    };
    states.push(fores);
    for (const [j, limb] of HINDS.entries()) {
      const from: IEquineStanceRowsState = states.at(-1)!;
      loads.push(
        movedEquineStanceSupport(
          from.trunk,
          transferEquineStanceSupport(body, from, limb),
        ),
      );
      states.push({
        trunk: carried(fores.trunk, (j + 1) / 4),
        anchors: {
          ...from.anchors,
          [limb]: shifted(start.anchors[limb], k + 1),
        },
      });
    }
  }
  const end: IEquineStanceRowsState = states.at(-1)!;
  const steps: number = cue.count * PIECES;
  const piece: number = 1 / steps;
  const heading: ReturnType<typeof headingEquineStanceSupport> =
    headingEquineStanceSupport(start.trunk);
  const fores: readonly (IForeHop | undefined)[] = states.slice(0, -1).map(
    (before: IEquineStanceRowsState, index: number): IForeHop | undefined => {
      if (index % PIECES !== 0) return undefined;
      const after: IEquineStanceRowsState = states[index + 1]!;
      const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        before.anchors.leftHind,
        before.anchors.rightHind,
      )(0.5);
      const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        before.anchors.leftFore,
        before.anchors.rightFore,
      )(0.5);
      return {
        pivot,
        reach: AutoMovieEngineVector3.distance({ ...pivot, y: 0 }, { ...middle, y: 0 }),
        left: AutoMovieEngineVector3.prepareLerp(before.anchors.leftFore, after.anchors.leftFore),
        right: AutoMovieEngineVector3.prepareLerp(before.anchors.rightFore, after.anchors.rightFore),
      };
    },
  );
  const trunks: readonly ITrunk[] = states.slice(0, -1).map(
    (before: IEquineStanceRowsState, index: number): ITrunk => {
      const load: AutoMovieArchetypeFrame.IMotion | undefined =
        index % PIECES === 0 ? undefined
          : loads[2 * Math.floor(index / PIECES) + (index % PIECES) - 1]!;
      return {
        moving: prepareBlendEquineStanceSupport(load ?? before.trunk, states[index + 1]!.trunk),
        loading: load === undefined ? undefined
          : prepareBlendEquineStanceSupport(before.trunk, load),
      };
    },
  );
  const arcs: readonly (((share: number) => IAutoMovieVector3) | undefined)[] =
    states.slice(0, -1).map(
      (before: IEquineStanceRowsState, index: number) => {
        if (index % PIECES === 0) return undefined;
        const limb: AutoMovieArchetypeQuadrupedBody.Limb =
          HINDS[(index % PIECES) - 1]!;
        return prepareArcEquineStanceSupport(
          before.anchors[limb],
          states[index + 1]!.anchors[limb],
          LIFT,
        );
      },
    );
  const events: IEquineStanceRowsEvent[] = [];
  const timeOf: (travel: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  for (let s: number = 0; s < steps; ++s) {
    const limbs: readonly AutoMovieArchetypeQuadrupedBody.Limb[] =
      s % PIECES === 0
        ? ["leftFore", "rightFore"]
        : [s % PIECES === 1 ? "leftHind" : "rightHind"];
    const off: number = s % PIECES === 0 ? s * piece : (s + LOAD) * piece;
    for (const limb of limbs)
      events.push(
        {
          label: `${limb}Off`,
          entry: true,
          time: timeOf(off),
        },
        {
          label: `${limb}On`,
          entry: true,
          time: timeOf((s + 1) * piece),
        },
      );
  }
  const planEquineHobbleRows: IEquineStanceRowsPlan = {
    cue,
    start,
    end,
    keys: Array.from(
      { length: steps },
      (_: unknown, s: number): number => (s + 0.5) * piece,
    ).concat([1]),
    events,
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share >= 1)
        return {
          trunk: end.trunk,
          limbs: placedEquineStanceSupport(end.anchors),
        };
      const s: number = Math.min(steps - 1, Math.floor(share / piece));
      const local: number = share / piece - s;
      const before: IEquineStanceRowsState = states[s]!;
      const fore: IForeHop | undefined = fores[s];
      if (fore !== undefined) {
        // The fores together, the trunk pitched about the hind hooves' middle at the hop's top.
        const trunk: AutoMovieArchetypeFrame.IMotion =
          trunks[s]!.moving(local);
        const wave: number = Math.sin(Math.PI * local);
        const pitch: number = PITCH * wave;
        // The fores rise with the pitched shoulders, and their own lift over that.
        const rise: number =
          fore.reach * Math.sin((pitch * Math.PI) / 180) + LIFT * wave;
        function hop(anchor: IAutoMovieVector3): IEquineBodyPosePlaced {
          return {
            kind: "placed",
            anchor: { ...anchor, y: anchor.y + rise },
            fold: 0,
          };
        }
        return {
          trunk: AutoMovieArchetypeFrame.chain(
            turnEquineBodyPose(
              pitch,
              0,
              fore.pivot,
              { x: 0, y: 0, z: 0 },
              heading,
            ),
            trunk,
          ),
          limbs: {
            ...placedEquineStanceSupport(before.anchors),
            leftFore: hop(fore.left(local)),
            rightFore: hop(fore.right(local)),
          },
        };
      }
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        s % PIECES === 1 ? "leftHind" : "rightHind";
      if (local <= LOAD)
        return {
          trunk: trunks[s]!.loading!(local / LOAD),
          limbs: placedEquineStanceSupport(before.anchors),
        };
      const swing: number = (local - LOAD) / (1 - LOAD);
      return {
        trunk: trunks[s]!.moving(swing),
        limbs: {
          ...placedEquineStanceSupport(before.anchors),
          [limb]: { kind: "placed", anchor: arcs[s]!(swing), fold: 0 },
        },
      };
    },
  };
  return admit(planEquineHobbleRows, cue.strap, apart);
}

/**
 * Refuse a plan whose fores stand wider at the cuffs than the strap at the
 * start or any key.
 */
function admit(
  planEquineHobbleRows: IEquineStanceRowsPlan,
  strap: number,
  apart: (goal: IEquineBodyPoseGoal) => number,
): IEquineStanceRowsPlan {
  for (const share of [0, ...planEquineHobbleRows.keys]) {
    const wide: number = apart(planEquineHobbleRows.goal(share));
    if (wide > strap)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "horse",
        axis: "strap",
        value: strap,
        feasible: {
          kind: "range",
          minimum: wide,
          maximum: Infinity,
          unit: "m",
        },
        reason: `the fores stand ${wide} m apart at the cuffs at share ${share} of the hops, wider than the ${strap} m strap`,
        fix: "Hobble with a strap at least as long as the forelegs stand apart at the cuffs.",
      });
  }
  return planEquineHobbleRows;
}

interface ITrunk {
  moving: ReturnType<typeof prepareBlendEquineStanceSupport>;
  loading: ReturnType<typeof prepareBlendEquineStanceSupport> | undefined;
}

interface IForeHop {
  pivot: IAutoMovieVector3;
  reach: number;
  left: (share: number) => IAutoMovieVector3;
  right: (share: number) => IAutoMovieVector3;
}

/**
 * The trunk's nose-up pitch about the hind hooves at the top of a hop, degrees:
 * authored, enough to unload the forehand.
 */
const PITCH: number = 6;

/**
 * A hopping or stepping hoof's peak lift, metres: authored, the stance's step.
 */
const LIFT: number = 0.08;

/**
 * The share of a hind's step spent moving the weight before it lifts: authored,
 * the stance's step.
 */
const LOAD: number = 0.35;

/**
 * The pieces of one hop: the fores together, then each hind.
 */
const PIECES: number = 3;

/**
 * The hinds in the order they step up.
 */
const HINDS: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
  "leftHind",
  "rightHind",
];
