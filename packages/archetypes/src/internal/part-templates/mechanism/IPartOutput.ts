/**
 * Visual surface or light output driven by a local channel of a mechanism.
 */
export type IPartOutput =
  | {
      readonly type: "look";
      readonly channel: string;
      /** Member that owns the solid. Absent, `body`. */
      readonly on?: string;
      /** Solid key on that member. */
      readonly solid: string;
      readonly property: "opacity" | "roughness" | "emission";
      readonly factor?: number;
      readonly rest?: number;
    }
  | {
      readonly type: "light";
      readonly channel: string;
      /** Local light key in `lights`. */
      readonly light: string;
      readonly property: "emission";
      readonly factor?: number;
      readonly rest?: number;
    };
