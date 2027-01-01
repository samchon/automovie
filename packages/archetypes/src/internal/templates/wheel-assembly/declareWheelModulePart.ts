import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartBand,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeRunningWheel } from "../../../templates/vehicles/AutoMovieArchetypeRunningWheel";

/**
 * Compose a rotating wheel module by permanently mounting a wheel onto a rotating hub flange.
 */
export function declareWheelModulePart(
  params: AutoMovieArchetypeWheelModule.IModuleParams = {},
): IAutoMoviePartAssembly {
  const hubUse =
    params.hub !== undefined
      ? ("part" in params.hub ? params.hub : AutoMovieArchetypePart.use(params.hub))
      : AutoMovieArchetypePart.use(AutoMovieArchetypeRunningWheel.hub());
  const baseWheelUse =
    params.wheel !== undefined
      ? ("part" in params.wheel ? params.wheel : AutoMovieArchetypePart.use(params.wheel))
      : AutoMovieArchetypePart.use(AutoMovieArchetypeRunningWheel.tyre());
  const wheelUse =
    params.wheelDetail !== undefined
      ? { ...baseWheelUse, detail: params.wheelDetail }
      : baseWheelUse;

  const bandSpec = params.band;
  const bands:
    | Readonly<
        Record<
          string,
          IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>
        >
      >
    | undefined =
    bandSpec === null
      ? undefined
      : {
          road: {
            at: AutoMovieArchetypePart.ref("wheel", "tread"),
            axis: AutoMovieArchetypePart.ref("hub", "spin"),
            coaxialGap: bandSpec?.coaxialGap ?? 0,
            coaxialAngle: bandSpec?.coaxialAngle ?? 0,
            radius: bandSpec === undefined ? AutoMovieArchetypePart.ref("wheel", "mark") : bandSpec.radius,
            interval: bandSpec === undefined
              ? { middle: AutoMovieArchetypePart.ref("wheel", "mark"), fractions: [0.2, 1.8] }
              : bandSpec.interval,
            material: bandSpec?.material ?? "rubber",
          },
        };

  return AutoMovieArchetypePart.assemble({
    base: "hub",
    uses: {
      hub: hubUse,
      wheel: wheelUse,
    },
    joins: {
      mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hub", "mount"), AutoMovieArchetypePart.ref("wheel", "seat")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("hub", "base"),
      mark: AutoMovieArchetypePart.ref("wheel", "mark"),
    },
    controls: {
      spin: AutoMovieArchetypePart.ref("hub", "spin"),
    },
    ...(bands !== undefined ? { bands } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
