import type { IAutoMovieLoftRelief } from "@automovie/interface";

/** Planned axial mound advance and bilateral chest-wall reliefs for mammary attachment. */
export interface IHumanBreastAttachmentPlan {
  /** Axial advance at the receiving rail along the mound course, mm. */
  readonly advance: number;
  /** Bilateral chest-wall relief nets on the trunk chart. */
  readonly wall: IAutoMovieLoftRelief[];
}
