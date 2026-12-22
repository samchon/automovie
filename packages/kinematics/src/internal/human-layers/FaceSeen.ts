/**
 * How far the eyes of a performer have to turn from where their actions point
 * them to reach the eyes and the mouth of another one, degrees down and to the
 * left, in the order they are visited. Null while that face cannot be seen.
 */
export type FaceSeen = (
  performer: string,
  watched: string,
  filmSecond: number,
) => readonly (readonly [down: number, left: number])[] | null;
