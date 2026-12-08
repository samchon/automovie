import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { WIDTH as HUMAN_TYPING_PASSAGE_WIDTH } from "./WIDTH";

/** Read a keyboard prop's declared key sites at the action's offset. */
export function placeBoard(
  read: IAutoMovieMotionHumanPropReader,
  subject: string,
  offset: number,
): IAutoMovieMotionHumanTypeText.IBoard {
  const affordances: readonly IAutoMovieAffordance[] =
    read.prop.affordances ?? [];
  function declared(id: string): IAutoMovieAffordance {
    const found: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "keyboard",
        value: subject,
        feasible: {
          kind: "alternatives",
          values: affordances.map((a: IAutoMovieAffordance): string => a.id),
        },
        reason: `${subject} declares no ${id}`,
        fix: `give the keyboard a ${id} contact, as AutoMovieArchetypeKeyboard.create does`,
      });
    return found;
  }
  const found: IAutoMovieAffordance = declared("homeRow");
  const keys: IAutoMovieAffordance = declared("keys");
  if ((keys.width ?? 0) < HUMAN_TYPING_PASSAGE_WIDTH)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "keyboard",
      value: keys.width ?? null,
      feasible: { kind: "range", minimum: HUMAN_TYPING_PASSAGE_WIDTH, maximum: null, unit: "m" },
      reason: `${subject}'s key field is ${(keys.width ?? 0).toFixed(3)} m wide, narrower than the ${HUMAN_TYPING_PASSAGE_WIDTH.toFixed(3)} m its letter rows span`,
      fix: "type on a keyboard whose key field spans the letter rows",
    });
  const frame: IAutoMovieRigidTransform = read.frame(offset);
  const away: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    {
      x: 0,
      y: 0,
      z: -1,
    },
  );
  return {
    at: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        found.frame.translation,
      ),
    ),
    yaw: (Math.atan2(away.x, away.z) * 180) / Math.PI,
  };
}
