import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

/** Temporary delegator while movement/prepareBound migrates to @automovie/physics. */
export const planeImpact: typeof Air.resolvePlaneImpact = Air.resolvePlaneImpact;
