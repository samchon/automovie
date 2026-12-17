/** Construction needs every table. A realized mesh identifies its features. */
export type IHumanSkinTableSelection =
  | "construction"
  | {
      readonly tongueContact: boolean;
      readonly contact: boolean;
      readonly eyes: boolean;
      readonly bodyRig: boolean;
    };
