/** Discriminated rule governing how armscye contact stations are sought. */
export type IHumanArmscyeRule =
  | {
      readonly type: "ring";
      readonly ring: number;
      readonly near: number;
    }
  | {
      readonly type: "outermost";
      readonly within: number;
    }
  | {
      readonly type: "surface";
      readonly side: (p: readonly number[]) => number;
    };
