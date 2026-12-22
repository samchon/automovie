import type { IAutoMovieCompilerLocation, IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/** Cohorts with the same joint topology and a separate set of body measurements. */
export interface IDeclareQuadrupedAnimalProps<Id extends string> {
  location: IAutoMovieCompilerLocation;
  id?: string;
  family: string;
  name: string;
  cohort?: string;
  mass?: number;
  tempo?: number;
  seed?: number;
  lead?: AutoMovieArchetypeQuadrupedLead.IParams;
  equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;
  angles: IDeclareQuadrupedBodyProps["angles"];
  rows: readonly IDeclareQuadrupedAnimalProps.IRow<Id>[];
}

export namespace IDeclareQuadrupedAnimalProps {
  export interface IRow<Id extends string> extends Pick<
    IDeclareQuadrupedBodyProps, "body" | "foot" | "ears" | "withers"
  > {
    key: string;
    girth: number;
    bareMass?: number;

    /**
     * Measured girths in metres of the neck and the head. The body then states
     * that radius as the draw's `neckRadius` or `headRadius`.
     */
    girths?: { neck?: number; head?: number };
    neckLength: number;
    neckPitch: number;
    hump?: string;
    choices?: IAutoMovieModelOption["choices"];
    fragments: readonly IQuadrupedFragment<Id>[];
  }
}
