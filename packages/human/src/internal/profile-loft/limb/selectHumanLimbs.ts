import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";
import { matchHumanSides } from "../matchHumanSides";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";

type Joints = Readonly<Record<string, AutoMovieVector3Tuple>>;

interface ISelection {
  readonly arm: boolean;
  readonly hand: boolean;
  readonly leg: boolean;
  readonly foot: boolean;
}

/** Which drawings need the reflected inputs. The hand and foot depend on their limb, never the reverse. */
export function selectHumanLimbs(
  joints: Joints, mirror: Joints | null, fingers: boolean, left?: IHumanSkinForms, right: IHumanSkinForms | undefined = left,
): ISelection {
  const moved = (name: string): boolean => !!mirror?.[name] && !matchHumanSides(joints[name], mirror[name], "joint");
  const changed = (key: keyof IHumanSkinForms): boolean => !matchHumanSides(left?.[key], right?.[key], "authored");
  const arm: boolean = changed("arm") || ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].some(moved);
  const leg: boolean = changed("leg") || ["leftUpperLeg", "leftLowerLeg", "leftFoot"].some(moved);
  return {
    arm, leg,
    hand: arm || fingers || changed("palm") || changed("fingers") ||
      Object.values(left?.fingers ?? HUMAN_FINGER_FORMS).some(({ joints }) => joints.some(moved)),
    foot: leg || changed("foot") || changed("toes") ||
      Object.values(left?.toes ?? HUMAN_TOE_FORMS).some(({ joints }) => joints.some((name) => name !== "leftCalcaneus" && moved(name))),
  };
}
