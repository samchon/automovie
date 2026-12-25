import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";

/** The estimated sizes of a high chair's tray until its author states others. */
export const HIGH_CHAIR_TRAY_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeHighChair.Dimension, number>>
> = {
  trayWidth: 0.5,
  trayDepth: 0.3,
  trayThickness: 0.015,
  trayRoom: 0.14,
};
