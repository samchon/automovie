export interface ITravel<Link extends string> {
  link: Link;
  angle: (t: number) => number;
}
