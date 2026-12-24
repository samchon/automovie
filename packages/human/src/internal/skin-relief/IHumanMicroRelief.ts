/** Fine furrows and pits of skin at one point of a rest surface. */
export interface IHumanMicroRelief {
  /** Height at a rest point, metres, given the unit normal there. */
  height(point: readonly number[], normal: readonly number[]): number;

  /** Share of the light that its hollows take there, less the mean of the skin. */
  cavity(point: readonly number[], normal: readonly number[]): number;
}
