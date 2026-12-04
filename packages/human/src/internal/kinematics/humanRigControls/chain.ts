import type { AutoMovieHumanPoseDegreeChannel, IAutoMovieHumanAnatomicalChain } from "@automovie/interface";

import { isChannel } from "./isChannel";
import { ANGLES } from "./ANGLES";

export function chain(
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
  const paths: AutoMovieHumanPoseDegreeChannel[] = [...ANGLES.keys()].filter(
    isChannel,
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
