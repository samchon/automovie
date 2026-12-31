import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { takeHumanProduct } from "../takeHumanProduct";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";
import { prepareHumanTouchLinks } from "./prepareHumanTouchLinks";
import { readHumanTouchValues } from "./readHumanTouchValues";
import { sampleHumanTouch } from "./sampleHumanTouch";

/**
 * Prepare the poses in which one place of a person's body lies on another one.
 *
 * The touch is stated between two sites of the person's own rig, and the compiler finds the
 * pose as for any staging. A place out of reach gives the nearest pose, whose gap the survey
 * of the skin then shows.
 *
 * Only the joints between both places and those that the touch states are given, by the
 * coordinates that the figure and its skin share. The skin keeps its own rest for every other joint,
 * and its contact with the soft surface comes after the pose.
 *
 * @param parameters The measures of the person. The rig is made at the first touch.
 */
export function prepareHumanCaptureTouch(
  parameters: IAutoMovieHumanParameters,
): (touch: IHumanCaptureTouch) => readonly IAutoMovieRigPose.IValue[] {
  let figure: IAutoMovieModelProducts["rig"] | undefined;
  let links: ReturnType<typeof prepareHumanTouchLinks> | undefined;
  return (touch): readonly IAutoMovieRigPose.IValue[] => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const rig: IAutoMovieModelProducts["rig"] = (figure ??= figureOf(parameters, compiler));
      const [motion, sample] = sampleHumanTouch(rig, touch, compiler);
      return readHumanTouchValues(motion.bodies[0]!.rig, sample.values, (links ??= prepareHumanTouchLinks(rig))(touch));
    } finally {
      compiler.close();
    }
  };
}

function figureOf(parameters: IAutoMovieHumanParameters, compiler: AutoMovieCompiler): IAutoMovieModelProducts["rig"] {
  const person: IAutoMovieHumanInput = { type: "human", id: PERSON, parameters };
  return takeHumanProduct("the person's rig", compiler.model.product(person, { type: "rig" }));
}

const PERSON: string = "person";
