import type { IObjectPart } from "../object-parts/IObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import type { IStagePeriodGunPartParams } from "../stage-prop-geometry/IStagePeriodGunPartParams";
import type { IStagePeriodGunSizes } from "../stage-prop-geometry/IStagePeriodGunSizes";

/** The sizes of a period gun with its mass: the author's where stated, the recorded gun's elsewhere. */
export function periodGunSizes<Lock extends object>(
  recorded: Readonly<IStagePeriodGunSizes>,
  params: IStagePeriodGunPartParams<Lock>,
): {
  readonly size: Readonly<
    Record<"length" | "barrel" | "depth" | "width" | "mass", IObjectPart.Measure>
  >;
  readonly kg: number | undefined;
} {
  const { overall: length, barrel, depth, width, mass } = recorded;
  return ownSizes({ length, barrel, depth, width, mass }, params, [params.build, params.lock]);
}
