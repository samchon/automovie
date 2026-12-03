/** Any other planning failure, such as an invalid constraint. */
export interface IAutoMovieSolidMeshPlanConstructionRefusal {
  /** No plan was made. */
  success: false;

  /** Discriminant: the constraints or chart admit no plan. */
  type: "construction";

  /** The refused premise, with its relevant input values. */
  reason: string;
}
