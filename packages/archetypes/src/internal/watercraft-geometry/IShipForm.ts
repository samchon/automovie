/** What a ship has. Its parts, sizes and their limits follow from it. */
export type IShipForm = IShipForm.IHoused | IShipForm.IOpen;
export namespace IShipForm {
  /** What every ship states. */
  export interface IBase {
    /**
     * The hull's lines: `fine` closes on both ends as a galley does, `round` has
     * full sides and a narrower stern, and `square` keeps its width to a flat stern.
     */
    lines: "fine" | "round" | "square";

    /** What the hull is built of. */
    built: "wood" | "steel";

    /** Whether it has masts with yards and square sails. */
    sails: boolean;
  }

  /** A ship steered by a wheel in a house, which stands where rowers would sit. */
  export interface IHoused extends IBase {
    helm: "house";
    oars: false;
  }

  /** A ship steered on its open deck. */
  export interface IOpen extends IBase {
    /** A `wheel` on a pedestal, or a steering `oar` over the starboard quarter. */
    helm: "wheel" | "oar";

    /** Whether it has benches and oars along both sides. */
    oars: boolean;
  }
}
