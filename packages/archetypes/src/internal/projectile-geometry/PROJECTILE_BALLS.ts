import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_FLIGHT } from "../stage-prop-geometry/PROJECTILE_FLIGHT";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

const PLAIN = {
  color: "#6f6f72",
  surface: null,
  acoustic: null,
  fuzed: false,
  drag: null,
  restitution: null,
} as const;

/** What each kind of ball is made of where its author says nothing. */
export const PROJECTILE_BALLS: Readonly<
  Record<
    AutoMovieArchetypeProjectile.BallKind,
    Readonly<AutoMovieArchetypeProjectile.IBall>
  >
> = {
  ball: {
    ...PLAIN,
    name: STAGE_TOKEN_NAMES.ball,
    material: "lead",
    grip: "precision",
  },
  roundShot: {
    ...PLAIN,
    name: STAGE_TOKEN_NAMES.roundShot,
    material: "iron",
    surface: "steel",
    grip: "two-hand",
    drag: PROJECTILE_FLIGHT.sphere,
  },
  grenade: {
    ...PLAIN,
    name: STAGE_TOKEN_NAMES.grenade,
    material: "composite",
    surface: "steel",
    acoustic: "metal",
    grip: "power",
    fuzed: true,
  },
  stone: {
    ...PLAIN,
    name: STAGE_TOKEN_NAMES.stone,
    material: "stone",
    surface: "stone",
    color: "#8a8580",
    grip: "power",
    restitution: PROJECTILE_FLIGHT.ground,
  },
};
