import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/dynamics/AutoMovieCorePhysicalPushRecovery";
import { advanceGlitchFilter } from "../glitch-filter/advanceGlitchFilter";
import { glitchFilterTicks } from "../glitch-filter/glitchFilterTicks";
import { setGlitchFilter } from "../glitch-filter/setGlitchFilter";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import type { IPhysicalPushRecoveryDoubleSupportClosest } from "./IPhysicalPushRecoveryDoubleSupportClosest";
import { PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD } from "./PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD";
import { PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW } from "./PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW";

export function preparePhysicalPushRecoveryDoubleSupport(
  prepared: AutoMovieCorePhysicalPushRecovery.IPeriods,
): (
  input: AutoMovieCorePhysicalPushRecovery.IDoubleSupportInput,
) => AutoMovieCorePhysicalPushRecovery.IDoubleSupportResult {
  const window: number = glitchFilterTicks(
    PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW,
    prepared.period,
    prepared.dt,
  );
  return (
    input: AutoMovieCorePhysicalPushRecovery.IDoubleSupportInput,
  ): AutoMovieCorePhysicalPushRecovery.IDoubleSupportResult => {
    const large: boolean =
      Math.hypot(
        input.desired.x - input.capture.x,
        input.desired.y - input.capture.y,
      ) > PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD;
    const inside = input.inside ??
      preparePlanarPolygonInside(input.support);
    const outside: boolean = !inside(input.capture);
    if (!outside || !large)
      return {
        state: {
          ...input.state,
          large,
          safe: advanceGlitchFilter({
            state: input.state.safe,
            value: true,
            window,
          }),
        },
      };

    // The closest foot to the capture point, the first of equals, stays
    // (l.169-182).
    let closest: IPhysicalPushRecoveryDoubleSupportClosest | undefined;
    for (let index: number = 0; index < input.feet.length; ++index) {
      const centroid: AutoMovieCorePhysicalPlanarPolygon.IPoint =
        input.feet[index]!;
      const distance: number = Math.hypot(
        input.capture.x - centroid.x,
        input.capture.y - centroid.y,
      );
      if (!closest || distance < closest.distance)
        closest = { index, distance };
    }
    const swing: number | undefined =
      closest === undefined || input.feet.length < 2
        ? undefined
        : closest.index === 0
          ? 1
          : 0;
    return {
      state: {
        ...input.state,
        large,
        safe: setGlitchFilter(false),
      },
      ...(swing !== undefined ? { swing } : {}),
    };
  };
}
