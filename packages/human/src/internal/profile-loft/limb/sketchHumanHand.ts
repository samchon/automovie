import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { layHumanDigit } from "./layHumanDigit";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";

/**
 * Lay the left hand of one person: the palm round the third metacarpal and the
 * digits round their bones. The palm ends round between the roots of the
 * fingers, which leaves the webs.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the hand does not reach.
 * @returns The skin of the palm, which the arm goes on into, and the digits with their nails by name.
 */
export function sketchHumanHand(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
  notes: IAutoMovieConstructionDiagnostic[],
): { readonly palm: IHumanLimbTube; readonly digits: Readonly<Record<string, IHumanSkinSketch>> } {
  const [wrist, middle, index, little]: AutoMovieVector3Tuple[] =
    ["leftHand", "leftMiddleProximal", "leftIndexProximal", "leftLittleProximal"].map(
      (name) => {
        const joint: AutoMovieVector3Tuple | undefined = joints[name];
        if (!joint) throw new RangeError(`Missing joint: ${name}`);
        return joint;
      },
    );
  // The knuckles lie on a line, and the back of the hand holds it and the metacarpal.
  const line: AutoMovieVector3Tuple = V.sub(index!, little!);
  const back: AutoMovieVector3Tuple = V.cross(line, V.sub(middle!, wrist!));
  const palm: IHumanLimbTube = prepareHumanLimbTube(
    HUMAN_PALM_FORM,
    [wrist!, middle!],
    back,
    body,
    noteHumanGirths(notes, "palm"),
    line,
  );
  const digits: Record<string, IHumanSkinSketch> = {};
  for (const [name, form] of Object.entries(HUMAN_FINGER_FORMS)) {
    const bare: IHumanLimbTube = prepareHumanLimbTube(
      form.skin,
      ...layHumanDigit(form, joints, back),
      body,
      noteHumanGirths(notes, name),
    );
    const tube: IHumanLimbTube = raiseHumanDigit(bare, palm);
    const { skin, nail } = drawHumanDigit(form, tube);
    digits[name] = skin;
    digits[`${name}Nail`] = nail;
  }
  return { palm, digits };
}
