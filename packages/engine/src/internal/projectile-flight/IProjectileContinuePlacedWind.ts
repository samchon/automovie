import type { IProjectileContinueWindClock } from "./IProjectileContinueWindClock";
import type { PROJECTILE_CONTINUE_WIND_CLOCK } from "./PROJECTILE_CONTINUE_WIND_CLOCK";
import type { ProjectileContinueWind } from "./ProjectileContinueWind";

export type IProjectileContinuePlacedWind = ProjectileContinueWind & { readonly [PROJECTILE_CONTINUE_WIND_CLOCK]?: IProjectileContinueWindClock };
