import type { IAutoMovieMotionHumanGrapple, AutoMovieHumanSide, IAutoMovieMotionHumanSupport, IAutoMovieMotionHumanLieDown } from "@automovie/interface";
import { GET_UP_POSES } from "../GET_UP_POSES";
import { LIE_DOWN_POSES } from "../LIE_DOWN_POSES";

import type { IEntry as IGrappleStancesEntry } from "./IEntry";
import { rows as grappleStancesRows } from "./rows";
import { prepareStance as grappleStancesPrepareStance } from "./prepareStance";
import { feet as grappleStancesFeet } from "./feet";
import { timed as grappleStancesTimed } from "./timed";
import { SHOULDER_ENTRY as GRAPPLE_STANCES_SHOULDER_ENTRY } from "./SHOULDER_ENTRY";

/**
 * Prepare the shared planted turn and the receiver's cleared mat poses.
 */
export function shoulderKeys(
  role: IAutoMovieMotionHumanGrapple.Role,
  lead: AutoMovieHumanSide,
  end: number,
): readonly IAutoMovieMotionHumanSupport.IStance[] {
  const receiver: boolean = role === "receiver";
  const direction: number = lead === "right" ? 1 : -1;
  const turn: number = direction * (receiver ? 1 : 24);
  const entry: IGrappleStancesEntry = {
    ...(receiver ? grappleStancesRows.seoiNage.receiver : grappleStancesRows.seoiNage.initiator),
    depth: receiver ? 20 : 28,
    pitch: receiver ? 8 : 22,
  };
  const stanceOf: (ratio: number) => IAutoMovieMotionHumanLieDown.IPose =
    grappleStancesPrepareStance(entry, direction);
  const ready: IAutoMovieMotionHumanSupport.IStance = {
    event: "ready",
    contacts: grappleStancesFeet(),
    prefer: stanceOf(receiver ? 0.18 : 0.2),
  };
  const loaded: IAutoMovieMotionHumanSupport.IStance = {
    event: "entry",
    contacts: grappleStancesFeet(),
    prefer: stanceOf(receiver ? 0.78 : 1),
    turn,
  };
  if (!receiver)
    return grappleStancesTimed(
      [
        { ratio: 0.12, key: ready },
        { ratio: GRAPPLE_STANCES_SHOULDER_ENTRY, key: loaded },
        {
          ratio: 0.61,
          key: {
            ...loaded,
            event: "transfer",
            prefer: stanceOf(0.7),
          },
        },
        {
          ratio: 0.79,
          key: {
            ...loaded,
            event: "supportRegained",
            prefer: stanceOf(0.15),
            turn: turn * 0.3,
          },
        },
        {
          ratio: 1,
          key: {
            ...ready,
            event: "recovered",
            prefer: GET_UP_POSES.stood,
          },
        },
      ],
      end,
    );

  // The arms clear the floor during the roll, so they cannot lift the pelvis.
  const seated: IAutoMovieMotionHumanLieDown.IPose = {
    ...LIE_DOWN_POSES.sit,
    joints: {
      ...LIE_DOWN_POSES.sit.joints,
      leftUpperArm: [25, 20, 0],
      rightUpperArm: [25, 20, 0],
      leftLowerArm: [55, 0, 0],
      rightLowerArm: [55, 0, 0],
    },
  };
  const settled: IAutoMovieMotionHumanSupport.IStance = {
    event: "settled",
    contacts: [{ part: "back", kind: "bear" }],
    prefer: {
      ...LIE_DOWN_POSES.supine,
      joints: {
        ...LIE_DOWN_POSES.supine.joints,
        leftUpperLeg: [10, 8, 0],
        rightUpperLeg: [10, 8, 0],
        leftLowerLeg: [10, 0, 0],
        rightLowerLeg: [10, 0, 0],
      },
    },
    turn,
  };
  return grappleStancesTimed(
    [
      { ratio: 0.12, key: ready },
      { ratio: GRAPPLE_STANCES_SHOULDER_ENTRY, key: loaded },
      {
        ratio: 0.56,
        key: {
          event: "matTransfer",
          contacts: [{ part: "seat", kind: "bear" }, ...grappleStancesFeet()],
          prefer: seated,
          turn,
        },
      },
      { ratio: 0.79, key: settled },
      { ratio: 1, key: { ...settled, event: "recoveredOnMat" } },
    ],
    end,
  );
}
