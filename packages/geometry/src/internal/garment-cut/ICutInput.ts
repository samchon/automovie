import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
} from "@automovie/interface";

export interface ICutInput {
  readonly garment: Omit<IAutoMovieGarmentDeclaration, "location" | "id" | "type">;
  readonly joints?: IAutoMovieGarmentWearer["joints"];
  readonly sections: Readonly<Record<string, IAutoMovieGarmentSection>>;
  /** The wearing occurrence, independent of the subject used for drafting. */
  readonly wearing?: IWearing;
}

interface IWearing {
  readonly sections: Readonly<Record<string, IAutoMovieGarmentSection>>;
  readonly layers: readonly IInterveningLayer[];
  readonly fastened?: readonly string[];
}

interface IInterveningLayer {
  readonly id: string;
  readonly thickness: number;
  readonly clearance: number;
}
