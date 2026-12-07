import type { IAutoMovieAffordance } from "@automovie/interface";

/*
 * The units of saved architectural recipes and the dimension-only draw used by
 * wall-backed fixtures.
 */
/**
 * The part of a fixture builder that writes a particular set of contacts.
 */
export interface IFixtureDrawContactWriter<Id extends string> {
  /**
   * Record an affordance with one of this helper's contact identifiers.
   *
   * @param contact The frame and fields produced for the stated identifier.
   */
  affordance(
    contact: IAutoMovieAffordance & {
      id: Id;
    },
  ): void;
}
