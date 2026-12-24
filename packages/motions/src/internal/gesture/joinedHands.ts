import type { IHandPhrase } from "./IHandPhrase";
import type { IHandPlace } from "./IHandPlace";

/** One hand in its place and the other laid palm to palm on it. */
export function joinedHands(
  { fingers, at }: joinedHands.IShown,
  to?: IHandPlace,
): readonly IHandPhrase.IHand[] {
  return [
    { side: "left", at, fingers, ...(to === undefined ? {} : { to }) },
    {
      side: "right",
      touch: true,
      at: { type: "site", site: "palmLeft" },
      fingers,
    },
  ];
}

/** Companions of {@link joinedHands}: the joined hands and their places. */
export namespace joinedHands {
  /** Where the left palm is held and what the digits of both hands show. */
  export interface IShown {
    readonly fingers: Extract<IHandPhrase.IHand["fingers"], string>;
    readonly at: IHandPlace;
  }

  /** Fingers up and the palms to each other. */
  export const UPRIGHT = {
    fingers: { x: 0, y: 1, z: 0.25 },
    palm: { x: -1, y: 0, z: 0 },
  } as const satisfies Pick<IHandPlace, "fingers" | "palm">;

  /**
   * Joined hands before the body, flat or with the fingers laced. The numbers are authored choices.
   *
   * @todo Waits for a joining of the fingers that can name a hand of the acting performer
   *   without the performer's own name: `interlaced.first` of `Hand.close` asks for it, and
   *   a template does not know it. Then the laced forms close both hands on each other and
   *   the bent digits of `clasped` go.
   */
  export const PLACES = {
    sternum: {
      fingers: "saluteFlat",
      at: {
        ...UPRIGHT,
        from: { region: "sternum" },
        out: 0,
        up: 0.1,
        ahead: 0.35,
      },
    },
    chin: {
      fingers: "saluteFlat",
      at: { ...UPRIGHT, from: { region: "chin" }, out: 0, up: -0.2, ahead: 0.3 },
    },
    nose: {
      fingers: "saluteFlat",
      at: {
        ...UPRIGHT,
        from: { region: "nose" },
        out: 0,
        up: -0.15,
        ahead: 0.25,
      },
    },
    forehead: {
      fingers: "saluteFlat",
      at: {
        ...UPRIGHT,
        from: { region: "noseBridge" },
        out: 0,
        up: -0.05,
        ahead: 0.25,
      },
    },
    overhead: {
      fingers: "saluteFlat",
      at: {
        ...UPRIGHT,
        fingers: { x: 0, y: 1, z: 0 },
        from: { region: "crown" },
        out: 0,
        up: 0.8,
      },
    },
    clasped: {
      fingers: "clasped",
      at: {
        ...UPRIGHT,
        from: { region: "sternum" },
        out: 0,
        up: 0.2,
        ahead: 0.5,
      },
    },
    claspedChin: {
      fingers: "clasped",
      at: {
        ...UPRIGHT,
        from: { region: "chin" },
        out: 0,
        up: -0.25,
        ahead: 0.35,
      },
    },
  } as const satisfies Record<string, IShown>;
}
