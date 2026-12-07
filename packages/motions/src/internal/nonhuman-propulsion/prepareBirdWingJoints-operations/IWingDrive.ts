/** A joint named by the binding and the wing channel it reads. */
export interface IWingDrive<Link extends string> {
  axis: string;
  link: Link;
  channel: "elevation" | "fold";
  scale: number;
  minimum: number;
  maximum: number;
  shoulder?: Link;
}
