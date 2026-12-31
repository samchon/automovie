import { pointAgainst } from "../animal-parts/pointAgainst";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import type { ITackBearer } from "./ITackBearer";
import { placeOnBone } from "./placeOnBone";

/**
 * A place beside the corners of the mouth of a standing animal.
 *
 * @param aside Metres to the animal's left.
 * @returns It in the coordinates of the model and in those of the head.
 */
export function placeAtMouth(
  { figure, body }: Pick<ITackBearer, "figure" | "body">,
  aside: IStandingBodies.Measure,
): Readonly<Record<"model" | "head", IStandingBodies.Point>> {
  const mouth: IStandingBodies.Measure = MEASURE.times(body.head.mouth, figure.withers);
  const offset: IStandingBodies.Point = [aside, mouth, MEASURE.times(-1, mouth)];
  const [x, y, z] = pointAgainst(figure.head.lean, offset);
  return {
    model: placeOnBone(figure, "head", offset),
    head: [x, MEASURE.plus(figure.head.length, y), z],
  };
}
