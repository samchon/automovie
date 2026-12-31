import type {
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import type { IQuadrupedProportionsColors } from "../quadruped-anatomy/IQuadrupedProportionsColors";
import type { QuadrupedJoints } from "../quadruped-anatomy/QuadrupedJoints";
import type { IQuadrupedEar } from "./IQuadrupedEar";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";

/** Everything that decides one four-legged animal. */
export interface IQuadrupedPartInput {
  /** The proportions of its kind. */
  readonly body: Readonly<Omit<AutoMovieArchetypeQuadrupedBody.IBody, "mass" | "colors">>;

  /** What the joints of its kind allow. */
  readonly joints: QuadrupedJoints;

  /** The author's own ranges, over those of `joints`. */
  readonly ranges?: AutoMovieArchetypeQuadrupedBody.IRanges;

  /** Height at the withers, metres. */
  readonly withersHeight: IStandingBodies.Measure;

  /** The heart girth, metres. */
  readonly girth: IStandingBodies.Measure;

  /** Kilograms of the whole animal with everything it wears and without its attachments. */
  readonly massKg: IStandingBodies.Measure;

  /** Radii that `body` states by name, metres. */
  readonly radii?: Readonly<Record<string, IStandingBodies.Measure>>;

  /** Middle of the saddle's place behind the shoulder joints, metres. */
  readonly saddleBehind?: IStandingBodies.Measure;

  /** Where the aimed sites lie along their bones. */
  readonly aims?: Partial<AutoMovieArchetypeEquid.IAims>;

  /** A nursing mare's udder: its share along the trunk and its drop under it in metres. */
  readonly udder?: Readonly<Record<"station" | "drop", number>>;

  /** Ears of the kind's own, where `body` states none. */
  readonly ears?: (figure: IQuadrupedFigure) => IQuadrupedEar;

  /** Length of the ears that `body` states, metres; their own share of the height when absent. */
  readonly earLength?: IStandingBodies.Measure;

  /** Whole parts that the ports of these names take by their `base`. */
  readonly attachments?: Readonly<
    Partial<
      Record<
        "saddleMount" | "hitchMount" | "headgearMount",
        IAutoMoviePart | IAutoMoviePartUse
      >
    >
  >;

  readonly material?: string;
  readonly footMaterial?: string;

  /** Of its own bars, where a fitting states none. */
  readonly colors: Readonly<IQuadrupedProportionsColors>;

  /** Surface that takes the place of the barrel's middle bar in high detail. */
  readonly drawing?: IAutoMoviePartLeaf["drawing"];

  /** What it bears, made to its own figure; a later site takes the place of an earlier one. */
  readonly fittings?: (figure: IQuadrupedFigure) => readonly IQuadrupedFitting[];
}
