import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

export interface ICutInput {
  readonly garment: Omit<IAutoMovieGarmentDeclaration, "location" | "id" | "type">;
  readonly sections: Readonly<Record<string, IAutoMovieGarmentSection>>;
}
