import { HUMAN_EXPRESSIONS } from "../../internal/face-channels/HUMAN_EXPRESSIONS";
import { HUMAN_FACE_BASE_NAMES } from "../../internal/face-channels/HUMAN_FACE_BASE_NAMES";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import { faceHumanCaptureAction as face } from "./faceHumanCaptureAction";
import { weighHumanFace } from "./weighHumanFace";

/**
 * Preserve the full-strength sweep, then exercise partial and combined inputs.
 *
 * Blink and gaze are listed as the channels of their expressions.
 *
 * @param extra Shapes that no channel of the face drives. Each has a channel of its own name.
 */
export function listHumanCaptureExpressionActions(
  extra: readonly string[],
  selection: "all" | "blink" = "all",
): IHumanCaptureAction[] {
  const neutral: IHumanCaptureAction = face("neutral", {});
  const blinks = (weights: readonly number[]): IHumanCaptureAction[] =>
    weights.map((weight) => face(`blink ${weight}`, weighHumanFace("blink", weight)));
  if (selection === "blink") return [neutral, ...blinks([0.25, 0.5, 0.75, 1])];
  const sweep = (weight: number): IHumanCaptureAction[] =>
    [...HUMAN_FACE_BASE_NAMES].map((channel) => face(`${channel} ${weight}`, { [channel]: weight }));
  const blink: Readonly<Record<string, number>> = weighHumanFace("blink");
  return [
    neutral,
    ...sweep(1),
    ...extra.map((shape) => face(shape, { [shape]: 1 })),
    ...Object.keys(HUMAN_EXPRESSIONS).map((name) => face(`preset ${name}`, weighHumanFace(name))),
    ...sweep(0.5),
    ...blinks([0.25, 0.5, 0.75]),
    ...["Wide", "Squint"].map((field) =>
      face(`bilateral ${field}`, { [`eye${field}Left`]: 1, [`eye${field}Right`]: 1 })),
    ...EMOTIONS.map((emotion) => face(`${emotion} blink`, { ...weighHumanFace(emotion), ...blink })),
    ...["lookUp", "lookDown", "lookLeft", "lookRight"].flatMap((gaze): IHumanCaptureAction[] => {
      const direction: Readonly<Record<string, number>> = weighHumanFace(gaze);
      return [
        ...(gaze === "lookDown" ? [face("downward blink", { ...direction, ...blink })] : []),
        ...EMOTIONS.flatMap((emotion) => [
          face(`${emotion} ${gaze}`, { ...weighHumanFace(emotion), ...direction }),
          face(`${emotion} ${gaze} blink`, { ...weighHumanFace(emotion), ...direction, ...blink }),
        ]),
      ];
    }),
  ];
}

const EMOTIONS: readonly string[] = ["happy", "angry", "sad", "relaxed", "surprised"];
