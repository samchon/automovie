/** A pedal's link and its value for an acceleration. */
export interface IPedal<Link extends string> {
  link: Link;
  press: (acceleration: number, standing: boolean) => number;
}
