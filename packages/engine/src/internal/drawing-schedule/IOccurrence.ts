import type {
  IAutoMovieDrawingSchedulePlace,
  IAutoMovieDrawingScheduleRow,
} from "@automovie/interface";

/*
 * One scheduled thing, reduced to what decides its row.
 */
export interface IOccurrence {
  id: string;
  kind: string;
  model: string | null;
  width: number | null;
  height: number | null;
  basis: IAutoMovieDrawingScheduleRow["basis"];
  place: IAutoMovieDrawingSchedulePlace;
}
