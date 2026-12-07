import type {
  AutoMovieHumanPoseDegreeChannel,
  IAutoMovieHumanAnatomicalChain,
} from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_ANGLES } from "./HUMAN_RIG_CONTROLS_ANGLES";
import { humanRigControlsIsChannel } from "./humanRigControlsIsChannel";

/**
 * Select the ordered angular paths of a named anatomical chain. Use the
 * person's own side for a sided chain. An arm stops at the forearm. A leg
 * includes hip, knee, ankle, hindfoot and midfoot. Fingers and toes have
 * individual chains. Returns a fresh list and throws for unknown, empty or
 * oversized selections.
 */
export function humanRigControlsChain(
  selection: IAutoMovieHumanAnatomicalChain,
): AutoMovieHumanPoseDegreeChannel[] {
  if (
    "side" in selection &&
    selection.side !== "left" &&
    selection.side !== "right"
  )
    throw new Error("Human chain requires its own left/right side");
  let prefix: string;
  switch (selection.region) {
    case "arm":
      prefix = `arms.${selection.side}.`;
      break;
    case "leg":
      prefix = `legs.${selection.side}.`;
      break;
    case "eyes":
      prefix = `head.eyes.${selection.side}.`;
      break;
    case "spine":
      prefix = "spine.";
      break;
    case "neck":
      prefix = "neck.";
      break;
    case "pelvis":
      prefix = "pelvis.";
      break;
    case "finger":
      prefix = `arms.${selection.side}.hand.${selection.digit}.`;
      break;
    case "toe":
      prefix = `legs.${selection.side}.foot.${selection.digit}.`;
      break;
    default:
      throw new Error("Unknown Human anatomical chain");
  }
  const paths: AutoMovieHumanPoseDegreeChannel[] = [...HUMAN_RIG_CONTROLS_ANGLES.keys()].filter(
    humanRigControlsIsChannel,
  );
  const result: AutoMovieHumanPoseDegreeChannel[] = paths.filter(
    (path: AutoMovieHumanPoseDegreeChannel): boolean =>
      path.startsWith(prefix) &&
      !(
        selection.region === "arm" &&
        (path.includes(".hand.") || path.includes(".wrist."))
      ) &&
      !(
        selection.region === "leg" &&
        path.includes(".foot.") &&
        !path.endsWith("subtalarInversion") &&
        !path.endsWith("midfootSupination")
      ),
  );
  if (result.length === 0 || result.length > 12)
    throw new Error("Unknown or oversized Human anatomical chain");
  return result;
}
