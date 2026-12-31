import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";
import { matchHumanSides } from "../matchHumanSides";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";

/** Which drawings need reflected inputs. The leg meets the fitted foot at the ankle. */
export function selectHumanLimbs(
  joints: Joints, mirror: Joints | null, fingers: boolean, left?: IHumanSkinForms, right: IHumanSkinForms | undefined = left,
): ISelection {
  const moved = (name: string): boolean => !!mirror?.[name] &&
    !matchHumanSides(joints[name], mirror[name], "joint");
  const changed = (key: keyof IHumanSkinForms): boolean => !matchHumanSides(
    left?.[key],
    right?.[key],
    "authored",
  );
  const arm: boolean = changed("arm") ||
    ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].some(moved);
  // The ankle moves both parts. A higher knee changes the leg's
  // approach to the sole, but the sole follows its own landmarks.
  const ankle: boolean = moved("leftFoot");
  const leg: boolean = ankle || changed("leg") ||
    moved("leftUpperLeg") || moved("leftLowerLeg");
  // The palm and sole read their own landmarks even when a custom drawing omits those digits.
  return {
    arm, leg,
    hand: arm || fingers || changed("palm") || changed("fingers") ||
      (left?.fingers !== undefined && ["leftMiddleProximal", "leftIndexProximal", "leftLittleProximal"].some(moved)) ||
      Object.values(left?.fingers ?? HUMAN_FINGER_FORMS).some(({ joints }) => joints.some(moved)),
    foot: ankle || changed("foot") || changed("toes") ||
      (left?.toes !== undefined && ["leftToe2Proximal", "leftHalluxProximal", "leftToe5Proximal"].some(moved)) ||
      Object.values(left?.toes ?? HUMAN_TOE_FORMS).some(({ joints }) => joints.some((
        name,
      ) => name !== "leftCalcaneus" && moved(name))),
  };
}

type Joints = Readonly<Record<string, AutoMovieVector3Tuple>>;

interface ISelection {
  readonly arm: boolean;
  readonly hand: boolean;
  readonly leg: boolean;
  readonly foot: boolean;
}
