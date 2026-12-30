import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/** Cohorts with the same joint topology and a separate set of body measurements. */
export interface IDeclareQuadrupedAnimalProps<
  Id extends string,
>
  extends AutoMovieArchetypeDetail.IOptions {
  location?: IAutoMovieCompilerLocation;
  id?: string;
  family: string;
  name: string;
  cohort?: string;
  mass?: number;
  seed?: number;
  lead?: AutoMovieArchetypeQuadrupedLead.IParams;
  equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;
  tack?: AutoMovieArchetypeEquid.IWornTack;

  /** What the joints of this kind of animal allow. */
  joints: IDeclareQuadrupedBodyProps["joints"];

  /** Units of the dimensions that the rows' own `laws` add. */
  units?: Readonly<Record<string, AutoMovieModelUnit>>;

  /** What the author changes on every row's body. */
  build?: AutoMovieArchetypeQuadrupedBody.IBuild;

  /** What differs from the body's own colors, as `#rrggbb`. */
  colors?: Readonly<Partial<AutoMovieArchetypeQuadrupedBody.IBody["colors"]>>;
  rows: readonly IDeclareQuadrupedAnimalProps.IRow<Id>[];
}

export namespace IDeclareQuadrupedAnimalProps {
  /** What was measured of one group of animals. */
  export interface ICohort extends Pick<IDeclareQuadrupedBodyProps, "withers"> {
    /** The cohort's own body, before the author's changes. */
    body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;

    /** The heart girth, metres. */
    girth: number;

    /** The weight of the animal alone, kilograms; absent where nobody weighed it. */
    bareMass?: number;

    /**
     * Measured girths in metres of the neck, the head and the forefoot. The body
     * then states that radius as the draw's `neckRadius`, `headRadius` or
     * `foreRadius`.
     */
    girths?: Readonly<Partial<Record<"neck" | "head" | "fore", number>>>;

    /** Dimensions of this body alone, which its own shapes read. */
    laws?: IAutoMovieModelOption["laws"];
  }

  export interface IRow<Id extends string>
    extends ICohort, Pick<IDeclareQuadrupedBodyProps, "ears"> {
    key: string;

    /** Authored measurements and bounds present only on this row. */
    measurements?: Pick<IAutoMovieModelOption, "fixed" | "limits">;

    /** The ids of the humps the row's fragments lay, which a pack clears. */
    humps?: readonly string[];

    /** What the row carries beside its body, laid on the body as built. */
    fragments: (animal: Readonly<IAnimal>) => readonly IQuadrupedFragment<Id>[];
  }

  /** One row's body after the author's changes. */
  export interface IAnimal {
    body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;

    /** Height at the withers, metres. */
    withers: number;

    /** That height over the cohort's own. */
    scale: IAutoMovieModelDeclaration.IExpression<string>;
  }
}
