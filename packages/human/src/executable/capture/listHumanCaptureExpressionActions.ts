import { HUMAN_EXPRESSIONS } from "../../internal/face-channels/HUMAN_EXPRESSIONS";
import { HUMAN_FACE_BASE_NAMES } from "../../internal/face-channels/HUMAN_FACE_BASE_NAMES";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import { faceHumanCaptureAction } from "./faceHumanCaptureAction";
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
  const neutral: IHumanCaptureAction = faceHumanCaptureAction("neutral", {});
  const blinks = (weights: readonly number[]): IHumanCaptureAction[] =>
    weights.map((weight) => faceHumanCaptureAction(`blink ${weight}`, weighHumanFace("blink", weight)));
  if (selection === "blink") return [neutral, ...blinks([0.25, 0.5, 0.75, 1])];
  const sweep = (weight: number): IHumanCaptureAction[] =>
    [...HUMAN_FACE_BASE_NAMES].map((channel) => faceHumanCaptureAction(`${channel} ${weight}`, { [channel]: weight }));
  const blink: Readonly<Record<string, number>> = weighHumanFace("blink");
  return [
    neutral,
    ...sweep(1),
    ...extra.map((shape) => faceHumanCaptureAction(shape, { [shape]: 1 })),
    ...Object.keys(HUMAN_EXPRESSIONS).map((name) => faceHumanCaptureAction(`preset ${name}`, weighHumanFace(name))),
    ...sweep(0.5),
    ...blinks([0.25, 0.5, 0.75]),
    ...["Wide", "Squint"].map((field) =>
      faceHumanCaptureAction(`bilateral ${field}`, { [`eye${field}Left`]: 1, [`eye${field}Right`]: 1 })),
    ...EMOTIONS.map((emotion) => faceHumanCaptureAction(`${emotion} blink`, { ...weighHumanFace(emotion), ...blink })),
    ...["lookUp", "lookDown", "lookLeft", "lookRight"].flatMap((gaze): IHumanCaptureAction[] => {
      const direction: Readonly<Record<string, number>> = weighHumanFace(gaze);
      return [
        ...(gaze === "lookDown" ? [faceHumanCaptureAction("downward blink", { ...direction, ...blink })] : []),
        ...EMOTIONS.flatMap((emotion) => [
          faceHumanCaptureAction(`${emotion} ${gaze}`, { ...weighHumanFace(emotion), ...direction }),
          faceHumanCaptureAction(`${emotion} ${gaze} blink`, { ...weighHumanFace(emotion), ...direction, ...blink }),
        ]),
      ];
    }),
  ];
}

const EMOTIONS: readonly string[] = ["happy", "angry", "sad", "relaxed", "surprised"];
