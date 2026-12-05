import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/AutoMovieArchetypeEquineEncounterCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import type { IEquineStanceRowsEvent } from "../equine-footing/IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { foldedEquineStanceSupport } from "../equine-footing/foldedEquineStanceSupport";
import { headingEquineStanceSupport } from "../equine-footing/headingEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "../equine-footing/prepareArcEquineStanceSupport";

/**
 * Plan one encounter row from a state.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The row.
 * Returns: Its plan, returning to the start.
 */
export function planEquineEncounterRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineEncounterCue.Row,
): IEquineStanceRowsPlan {
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  function middle(end: End): IAutoMovieVector3 {
    return pointEquineBodyPose(
      start.trunk,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          body.chains[`left${end}`][0]!,
          body.chains[`right${end}`][0]!,
        ),
        0.5,
      ),
    );
  }
  const strike: boolean = cue.kind === "strike";
  const pivot: IAutoMovieVector3 = middle(strike ? "Hind" : "Fore");
  const pitch: number = strike ? STRIKE_PITCH : -KICK_PITCH;
  const moving: AutoMovieArchetypeQuadrupedBody.Limb[] = [];
  const targets: Partial<
    Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      AutoMovieArchetypeEquineEncounterCue.IContact
    >
  > = {};
  let folded: AutoMovieArchetypeQuadrupedBody.Limb | undefined;
  if (cue.kind === "strike") {
    const limb: AutoMovieArchetypeQuadrupedBody.Limb = `${cue.side}Fore`;
    moving.push(limb);
    targets[limb] = cue;
    folded = cue.side === "left" ? "rightFore" : "leftFore";
  } else {
    moving.push("leftHind", "rightHind");
    targets.leftHind = cue.hooves.left;
    targets.rightHind = cue.hooves.right;
  }
  const chain: readonly IAutoMovieVector3[] | undefined =
    folded === undefined
      ? undefined
      : body.chain(folded, start.trunk, {
          kind: "placed",
          anchor: start.anchors[folded],
          fold: 0,
        });
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const contacts = moving.map(
    (limb: AutoMovieArchetypeQuadrupedBody.Limb) => {
      const contact: AutoMovieArchetypeEquineEncounterCue.IContact = targets[limb]!;
      const neutral: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        body.chains[limb][4]!,
        body.chains[limb][3]!,
      );
      return {
        limb,
        arc: prepareArcEquineStanceSupport(
          start.anchors[limb],
          contact.point,
          LIFT,
        ),
        direction: AutoMovieEngineVector3.prepareLerp(
          neutral,
          AutoMovieEngineVector3.scale(
            contact.normal,
            -AutoMovieEngineVector3.length(neutral),
          ),
        ),
      };
    },
  );
  return {
    cue,
    start,
    end: start,
    keys: [0.5, 1],
    events: [
      ...moving.map(
        (
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ): IEquineStanceRowsEvent => ({
          label: `${limb}Off`,
          entry: true,
          time: 0,
        }),
      ),
      { label: `${cue.kind}On`, entry: true, time: 1 },
    ],
    goal: (share: number): IEquineBodyPoseGoal => {
      const s: number = eased(Math.max(0, Math.min(1, share)));
      const limbs: Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        EquineBodyPoseLimb
      > = placedEquineStanceSupport(start.anchors);
      for (const { limb, arc, direction } of contacts)
        limbs[limb] = {
          kind: "placed",
          anchor: arc(s),
          fold: 0,
          direction: direction(s),
        };
      if (folded !== undefined && chain !== undefined)
        limbs[folded] = foldedEquineStanceSupport(chain, TUCK, s);
      return {
        trunk: AutoMovieArchetypeFrame.chain(
          turnEquineBodyPose(pitch * s, 0, pivot, ZERO, heading),
          start.trunk,
        ),
        limbs,
      };
    },
  };
}

/**
 * A rearing strike's trunk pitch about the hips, degrees: authored.
 */
const STRIKE_PITCH: number = 30;

/**
 * A double-barrel kick's trunk pitch down about the shoulders, degrees:
 * authored.
 */
const KICK_PITCH: number = 15;

/**
 * The folded foreleg's joint turns in a strike, degrees, shoulder first: the
 * stance rows' rear fold.
 */
const TUCK: readonly [number, number, number, number] = [-40, -10, 100, 20];

/**
 * A moving hoof's path height, metres: authored.
 */
const LIFT: number = 0.08;

/**
 * The zero vector.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * A limb end of the body.
 */
type End = "Fore" | "Hind";
