import type { IAutoMovieLight, IAutoMovieLightBase } from "@automovie/interface";

import type { ChannelFields } from "./ChannelFields";
import { ABOVE_ZERO, COLOR, FRAME, FROM_ZERO, ID, POSITION, ROTATION, held, number } from "./channelRows";

/** What of a light changes while it plays, by the kind of the light. */
export const LIGHT_CHANNELS: {
  readonly [Kind in IAutoMovieLight["type"]]: ChannelFields<Extract<IAutoMovieLight, { readonly type: Kind }>>;
} = {
  directional: { ...common("lx"), type: held("a kind"), rotation: ROTATION },
  point: { ...common("cd"), type: held("a kind"), range: number("m", FROM_ZERO), position: POSITION },
  spot: {
    ...common("cd"),
    type: held("a kind"),
    range: number("m", FROM_ZERO),
    coneAngle: number("degrees", { min: 0, max: 90, inclusiveMin: false }),
    innerConeAngle: number("degrees", { min: 0, max: 90, inclusiveMin: true }),
    position: POSITION,
    rotation: ROTATION,
  },
  // The falloff of a panel follows from its size, so it has no range.
  area: {
    ...common("cd/m2"),
    type: held("a kind"),
    width: number("m", ABOVE_ZERO),
    height: number("m", ABOVE_ZERO),
    position: POSITION,
    rotation: ROTATION,
  },
};

function common(unit: string): ChannelFields<IAutoMovieLightBase> {
  return {
    id: ID,
    transform: FRAME,
    color: COLOR,
    intensity: number(unit, FROM_ZERO),
    castShadow: held("a choice that is made before it plays"),
    shadow: held("a shadow map, which is built before it plays"),
  };
}
