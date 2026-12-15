import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarry,
  IAutoMovieMotionHumanDefault,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { SIDES } from "../../reference-frames/SIDES";
import type { ICarryHold } from "./ICarryHold";
import type { ICarryPlaces } from "./ICarryPlaces";

/**
 * The loaded hands' holds. A box's palms, a cart's grips and a child's seat
 * lie in the body's root frame (+X left, +Y up, +Z ahead, its origin on the
 * floor under the body), so a rigid load keeps its width as the body walks; a
 * hanging bag's hand is the `hang` place.
 */
export function carryPlaces(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarry.IParams>,
  how: IAutoMovieMotionHumanCarry.How,
  loaded: AutoMovieHumanSide,
): ICarryPlaces {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const arm: number = m.upperArm + m.forearm;
  // A turn about +Z by an angle in degrees.
  const turnZ: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  // The rest skeleton stands on the rig origin, the root frame's origin on
  // the floor, so a rest joint is already in the root frame.
  const shoulders: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: body.rest[AutoMovieCoreBoneIndex.leftUpperArm]!,
    right: body.rest[AutoMovieCoreBoneIndex.rightUpperArm]!,
  };
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: body.rest[AutoMovieCoreBoneIndex.leftUpperLeg]!,
    right: body.rest[AutoMovieCoreBoneIndex.rightUpperLeg]!,
  };
  function rooted(
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: { type: "root" },
      transform: { position, rotation },
    };
  }
  switch (how) {
    case "oneHand":
      return {
        holds: [
          {
            side: loaded,
            surface: "grip",
            target: { type: "place", name: "hang", side: loaded },
            shape: "fist",
            // The load pulls the arm straight: its whole length, no reserve. A
            // hanging bag swings a little about where it hangs: anywhere within
            // half a hand of it, wherever the walking thigh leaves room.
            margin: { type: "share", share: 1 },
            tolerance: {
              position: { type: "ball", radius: m.handBreadth / 2 },
            },
          },
        ],
        uses: [],
      };
    case "twoHands": {
      const widened: IAutoMovieMotionHumanDefault.INumbered =
        AutoMovieMotionHumanDefaults.number(context, { key: "carry.boxWidth" });
      const reached: IAutoMovieMotionHumanDefault.INumbered =
        AutoMovieMotionHumanDefaults.number(context, { key: "carry.boxReach" });
      const width: number = widened.value * m.shoulderHalfWidth;
      const ahead: number = reached.value * arm;
      // Each palm on a side face, whose outward normal (+Y) points out to
      // that side.
      return {
        holds: SIDES.map((side: AutoMovieHumanSide): ICarryHold => {
          const out: number = side === "left" ? 1 : -1;
          return {
            side,
            surface: "palm",
            target: rooted(
              { x: out * width, y: m.waistHeight, z: ahead },
              turnZ(-90 * out),
            ),
          };
        }),
        uses: [widened.use, reached.use],
      };
    }
    case "push":
      // The handle's bar runs across (+X), its grip faces up.
      return {
        holds: SIDES.map((side: AutoMovieHumanSide): ICarryHold => {
          const shoulder: IAutoMovieVector3 = shoulders[side];
          const out: number = side === "left" ? 1 : -1;
          return {
            side,
            surface: "grip",
            target: rooted(
              {
                x: shoulder.x + out * m.forearmRadius,
                y: shoulder.y - m.upperArm,
                z: shoulder.z + m.forearm,
              },
              IDENTITY,
            ),
            shape: "fist",
          };
        }),
        uses: [],
      };
    case "hip": {
      // The seat's underside faces down onto the upturned palm, beside the
      // thigh's outer surface.
      const hip: IAutoMovieVector3 = hips[loaded];
      const out: number = loaded === "left" ? 1 : -1;
      const leading: IAutoMovieMotionHumanDefault.INumbered =
        AutoMovieMotionHumanDefaults.number(context, { key: "carry.hipAhead" });
      return {
        holds: [
          {
            side: loaded,
            surface: "palm",
            target: rooted(
              {
                x: hip.x + out * (m.thighRadius + m.hand / 2),
                y: hip.y,
                z: hip.z + leading.value * arm,
              },
              turnZ(180),
            ),
          },
        ],
        uses: [leading.use],
      };
    }
  }
}
