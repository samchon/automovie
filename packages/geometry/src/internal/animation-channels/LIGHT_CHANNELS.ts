import type {
  IAutoMovieLight,
  IAutoMovieLightBase,
  IAutoMovieLightPattern,
} from "@automovie/interface";

import { CHANNEL_BOUNDS } from "./CHANNEL_BOUNDS";
import { CHANNEL_VALUES } from "./CHANNEL_VALUES";
import type { ChannelFields } from "./ChannelFields";
import { heldChannel } from "./heldChannel";
import { numberChannel } from "./numberChannel";

/** How the light differs by direction, which no light changes while it plays. */
const PATTERN: ChannelFields<IAutoMovieLightPattern> = {
  distribution: heldChannel("a measured distribution"),
  picture: heldChannel("a picture"),
};

/** What of a light changes while it plays, by the kind of the light. */
export const LIGHT_CHANNELS: {
  readonly [Kind in IAutoMovieLight["type"]]: ChannelFields<Extract<IAutoMovieLight, { readonly type: Kind }>>;
} = {
  directional: { ...common("lx"), type: heldChannel("a kind"), rotation: CHANNEL_VALUES.rotation },
  // A point light with a pattern turns.
  point: {
    ...common("cd"),
    ...PATTERN,
    type: heldChannel("a kind"),
    range: numberChannel("m", CHANNEL_BOUNDS.fromZero),
    position: CHANNEL_VALUES.position,
    rotation: CHANNEL_VALUES.rotation,
  },
  spot: {
    ...common("cd"),
    ...PATTERN,
    type: heldChannel("a kind"),
    range: numberChannel("m", CHANNEL_BOUNDS.fromZero),
    coneAngle: numberChannel("degrees", { min: 0, max: 90, inclusiveMin: false }),
    innerConeAngle: numberChannel("degrees", { min: 0, max: 90, inclusiveMin: true }),
    position: CHANNEL_VALUES.position,
    rotation: CHANNEL_VALUES.rotation,
  },
  // The falloff of a panel follows from its size, so it has no range.
  area: {
    ...common("cd/m2"),
    type: heldChannel("a kind"),
    width: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
    height: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
    position: CHANNEL_VALUES.position,
    rotation: CHANNEL_VALUES.rotation,
  },
};

function common(unit: string): ChannelFields<IAutoMovieLightBase> {
  return {
    id: CHANNEL_VALUES.id,
    transform: CHANNEL_VALUES.frame,
    color: CHANNEL_VALUES.color,
    intensity: numberChannel(unit, CHANNEL_BOUNDS.fromZero),
    castShadow: heldChannel("a choice that is made before it plays"),
    shadow: heldChannel("a shadow map, which is built before it plays"),
  };
}
