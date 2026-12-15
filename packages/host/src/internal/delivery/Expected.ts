import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** The expected delivered image count and frame rate. */
export type Expected = Pick<
  IAutoMovieDeliveryContentAudit.IProps["expected"],
  "frameCount" | "frameRate"
>;
