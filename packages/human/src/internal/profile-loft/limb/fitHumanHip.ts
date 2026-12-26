import type { HumanHipSizes } from "./HumanHipSizes";
import type { IHumanHipFit } from "./IHumanHipFit";
import { fitHumanHipLayout } from "./fitHumanHipLayout";

/**
 * Find the trunk and the thighs that have a person's hip together: the tape round
 * all three, the breadth and the depth over the buttocks.
 *
 * The hip joints keep their distance whatever the girth is, so the three measures
 * follow no share of it. Broyden's method finds the girth, the ratio and the
 * squareness of the sections. Where no such hip has all three, the tape stands and
 * the sections keep the shape of the form. Where no body between the joints has the
 * tape either, the nearest one stands.
 *
 * @param asked The person's hip, in millimetres.
 * @param draw Reads the hip of the body that is drawn.
 * @param miss Told of the tape that the nearest body has.
 */
export function fitHumanHip(asked: HumanHipSizes, draw: (fit: IHumanHipFit) => HumanHipSizes, miss?: (drawn: number) => void): IHumanHipFit {
  return fitHumanHipLayout(asked, (fit) => ({ sizes: draw(fit), value: undefined }), miss).fit;
}
