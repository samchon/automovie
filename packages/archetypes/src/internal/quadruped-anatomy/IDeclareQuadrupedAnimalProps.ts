import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/** Cohorts with the same joint topology and a separate set of body measurements. */
export interface IDeclareQuadrupedAnimalProps<Id extends string> {
  location?: IAutoMovieCompilerLocation;
  id?: string;
  family: string;
  name: string;
  cohort?: string;
  mass?: number;
  seed?: number;
  lead?: AutoMovieArchetypeQuadrupedLead.IParams;
  equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;
  angles: IDeclareQuadrupedBodyProps["angles"];

  /** What the author changes on every row's body. */
  build?: AutoMovieArchetypeQuadrupedBody.IBuild;
  rows: readonly IDeclareQuadrupedAnimalProps.IRow<Id>[];
}

export namespace IDeclareQuadrupedAnimalProps {
  export interface IRow<Id extends string> extends Pick<
    IDeclareQuadrupedBodyProps, "foot" | "ears" | "withers"
  > {
    key: string;

    /** The cohort's own body, before the author's changes. */
    body: Readonly<AutoMovieArchetypeQuadrupedBody.IPitchedBody>;
    girth: number;
    bareMass?: number;

    /**
     * Measured girths in metres of the neck and the head. The body then states
     * that radius as the draw's `neckRadius` or `headRadius`.
     */
    girths?: { neck?: number; head?: number };

    /** The ids of the humps the row's fragments lay, which a pack clears. */
    humps?: readonly string[];
    choices?: IAutoMovieModelOption["choices"];

    /** What the row carries beside its body, laid on the body as built. */
    fragments: (animal: Readonly<IAnimal>) => readonly IQuadrupedFragment<Id>[];
  }

  /** One row's body after the author's changes. */
  export interface IAnimal {
    body: Readonly<AutoMovieArchetypeQuadrupedBody.IPitchedBody>;

    /** Height at the withers, metres. */
    withers: number;

    /** That height over the cohort's own. */
    scale: number;
  }
}
