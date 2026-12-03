import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWardrobe,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { wardrobeHands } from "./wardrobeHands";

/*
 * Fit a real path down the named sleeve axis, leaving positive radial
 * clearance.
 */
export function wardrobeSleeve(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
  reader: IAutoMovieMotionHumanPropReader,
  model: IAutoMovieRigidTransform,
  side: AutoMovieHumanSide,
  selectRoll?: wardrobeSleeve.SelectRoll,
): wardrobeSleeve.ISleeve {
  const name: string = side + "Sleeve";
  const opening: IAutoMovieAffordance = wardrobeHands.site(
    reader.prop,
    name + "Opening",
    "aperture",
  );
  const placed: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
    AutoMovieEngineRigidTransform.prepareCompose(model);
  const middle: IAutoMovieRigidTransform = placed(
    wardrobeHands.middle(opening),
  );
  const exit: IAutoMovieRigidTransform = placed(
    wardrobeHands.frame(
      wardrobeHands.site(reader.prop, name + "Exit", "socket"),
    ),
  );
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    exit.position,
    middle.position,
  );
  const depth: number = AutoMovieEngineVector3.length(delta);
  const openingOut: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    middle.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const clearance: number = Math.max(
    2 * context.body.measure.upperArmRadius,
    0.55 * context.body.measure.hand,
  );
  if (
    depth <= 0 ||
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.scale(delta, -1 / depth),
      openingOut,
    ) <= 0.999 ||
    opening.width! < clearance ||
    opening.height! < clearance
  )
    throw wardrobeHands.refusal(
      "opening",
      opening.id,
      "the named sleeve has no clear aligned hand passage",
    );
  const before: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    middle.position,
    AutoMovieEngineVector3.scale(openingOut, CLEAR),
  );
  const after: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    exit.position,
    AutoMovieEngineVector3.scale(openingOut, CLEAR),
  );
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    model.rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  // A square sleeve leaves the hand's roll around the passage axis free.
  const fingers: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    openingOut,
    -1,
  );
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(openingOut);
  const oriented: ReturnType<typeof HumanHand.prepareRotation> =
    HumanHand.prepareRotation(side);
  const rotations: IAutoMovieQuaternion[] = [
    0, 45, -45, 90, -90, 135, -135, 180,
  ].map(
    (angle: number): IAutoMovieQuaternion =>
      oriented({
        fingers,
        palm: AutoMovieEngineQuaternion.rotateVector(turn(angle), facing),
      }),
  );
  // One roll serves both ends: the hand keeps its turn about the sleeve's
  // axis while it passes down the sleeve, as the zipper's hand keeps its own
  // along the slider. Rolling between two separately chosen ends would turn
  // the wrist inside the sleeve and pull the hand off the axis between them.
  // Godot's Plane::intersects_segment uses the projected endpoint distances.
  // The outlet may sit slightly off the opening's normal within its fit limit.
  const crossing: number =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(before, middle.position),
      openingOut,
    ) /
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(before, after),
      openingOut,
    );
  const rotation: IAutoMovieQuaternion = selectRoll === undefined
    ? wardrobeHands.fittedGrip(
        context,
        side,
        before,
        after,
        rotations,
        "the hand cannot pass this sleeve within its posed reach",
      )
    : selectRoll(
        [
          before,
          AutoMovieEngineVector3.prepareLerp(before, after)(crossing),
          after,
        ],
        rotations,
      );
  return {
    before: { position: before, rotation },
    after: { position: after, rotation },
    passage: AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(crossing),
  };
}

/*
 * The records of `wardrobeSleeve`.
 */
export namespace wardrobeSleeve {
  /** Select one fixed roll that reaches the entry, plane and exit keys. */
  export type SelectRoll = (
    points: readonly IAutoMovieVector3[],
    rotations: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieQuaternion;

  /*
   * Two display grip targets lie on opposite sides of a real sleeve.
   */
  export interface ISleeve {
    /*
     * Clear of the opening on the approach side.
     */
    before: IAutoMovieRigidTransform;
    /*
     * Clear of the outlet after passage.
     */
    after: IAutoMovieRigidTransform;
    /*
     * Ratio of the passage at which the hand's grip point crosses the opening
     * plane.
     */
    passage: number;
  }
}

/*
 * How far a hand clears the physical sleeve plane on each side, metres.
 */
const CLEAR: number = 0.034;
