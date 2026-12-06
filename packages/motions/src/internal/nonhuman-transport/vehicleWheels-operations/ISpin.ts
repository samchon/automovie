/** One measured wheel spin in the articulated rig. */
export interface ISpin<Link extends string> {
  link: Link;
  degrees: number;
  /** Signed distance of the requested wheel before joint wrapping. */
  distance?: number;
}
