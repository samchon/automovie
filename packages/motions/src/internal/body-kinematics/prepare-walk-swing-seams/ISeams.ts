import type { IAdjustment } from "./IAdjustment";

export interface ISeams {
  departure: IAdjustment | undefined;
  landing: IAdjustment;
}
