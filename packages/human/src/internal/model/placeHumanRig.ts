import type {
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanBodySources } from "../body-anatomy/IHumanBodySources";
import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../body-anatomy/body-sources/humanBodySourcesCreate";
import { humanCanonicalBindFromSources } from "../canonical-body/canonical-bind/humanCanonicalBindFromSources";
import { readHumanFingerGirths } from "../digit/readHumanFingerGirths";
import type { IHumanRigPlacement } from "./IHumanRigPlacement";
import { humanFinding } from "./humanFinding";

export namespace placeHumanRig {
  /** The measures of a person, whose ears may be absent. */
  export interface IInput {
    readonly body: IAutoMovieHumanParameters["body"];
    readonly head: Omit<IAutoMovieHumanParameters["head"], "earPair"> & {
      readonly earPair?: IAutoMovieHumanParameters["head"]["earPair"];
    };
    readonly extremities?: IAutoMovieHumanParameters["extremities"];
  }
}

/**
 * Place the joints of a person from the measures, before anything is calibrated.
 *
 * Optional sites are resolved here once. The stock bind takes the same laws. A measure
 * that was not taken, the stature too, is the likeliest one beside those that were, and
 * without a sex it is that of a woman.
 */
export function placeHumanRig(
  parameters: placeHumanRig.IInput,
): IAutoMovieResult<IHumanRigPlacement, ReturnType<typeof humanFinding>, null> {
  try {
    const { body, head, extremities }: placeHumanRig.IInput = parameters;
    const definition: IHumanBodyDefinition = humanBodyAnatomyPrepare({
      body,
      head: {
        ...head,
        earPair: head.earPair ??
          ({ left: {}, right: {} } as IAutoMovieHumanParameters["head"]["earPair"]),
      },
      ...(extremities === undefined ? {} : { extremities }),
    });
    const sources: IHumanBodySources.IOriginal = humanBodySourcesCreate(
      definition,
    );
    const { length, cephalicIndex, circumference }: IHumanRigPlacement["head"] = sources.head;
    return {
      success: true,
      value: {
        measures: definition.measures,
        head: { length, cephalicIndex, circumference },
        fingers: readHumanFingerGirths(extremities),
        anatomy: humanCanonicalBindFromSources(sources),
      },
    };
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.skeleton",
          "unsupported",
          ["parameters"],
          "compatible body measurements",
          error instanceof Error ? error.message : "Cannot calibrate the body.",
        ),
      ],
    };
  }
}
