import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartBand,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { asPartUse } from "./asPartUse";
import { declareTyrePart } from "./declareTyrePart";
import { declareWheelHubPart } from "./declareWheelHubPart";

/**
 * Compose a rotating wheel module by permanently mounting a wheel onto a rotating hub flange.
 */
export function declareWheelModulePart(
  params: AutoMovieArchetypeWheelModule.IModuleParams = {},
): IAutoMoviePartAssembly {
  const hubUse =
    params.hub !== undefined
      ? asPartUse(params.hub)
      : A.use(declareWheelHubPart());
  const baseWheelUse =
    params.wheel !== undefined
      ? asPartUse(params.wheel)
      : A.use(declareTyrePart());
  const wheelUse =
    params.wheelDetail !== undefined
      ? { ...baseWheelUse, detail: params.wheelDetail }
      : baseWheelUse;

  const bandSpec: AutoMovieArchetypeWheelModule.IBandSpec | null =
    params.band === undefined
      ? { radius: 0.3, interval: [0.02, 0.18], material: "rubber" }
      : params.band;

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
            at: A.ref("wheel", "tread"),
            axis: A.ref("hub", "spin"),
            coaxialGap: bandSpec.coaxialGap ?? 0,
            coaxialAngle: bandSpec.coaxialAngle ?? 0,
            radius: bandSpec.radius,
            interval: bandSpec.interval,
            material: bandSpec.material ?? "rubber",
          },
        };

  return A.assemble({
    base: "hub",
    uses: {
      hub: hubUse,
      wheel: wheelUse,
    },
    joins: {
      mount: A.fixed(A.ref("hub", "mount"), A.ref("wheel", "seat")),
    },
    ports: {
      base: A.ref("hub", "base"),
      mark: A.ref("wheel", "mark"),
    },
    controls: {
      spin: A.ref("hub", "spin"),
    },
    ...(bands !== undefined ? { bands } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
