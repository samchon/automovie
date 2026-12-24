/** A joint, a part or a site of a body, as a shot names it. */
export interface IFeatureName {
  readonly type: "joint" | "part" | "site" | "display-site";
  readonly performer: string;
  readonly path: readonly string[];
  readonly feature?: string | number;
}
