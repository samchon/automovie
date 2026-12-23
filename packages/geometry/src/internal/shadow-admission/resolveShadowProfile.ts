import type {
  IAutoMovieLight,
  IAutoMovieResolveShadowProfile,
  IAutoMovieSceneShadows,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { toValidation } from "../validation-shared/toValidation";

export function resolveShadowProfile(
  props: IAutoMovieResolveShadowProfile.IProps,
): IAutoMovieResolveShadowProfile.IResult {
  // A pass with no shadow policy draws no shadow map.
  const enabled: boolean = props.shadows?.enabled ?? false;
  const type: IAutoMovieSceneShadows["type"] = props.shadows?.type ?? "pcf";
  const out: IAutoMovieViolationCollector =
    new AutoMovieGeometryViolationCollector();
  const { filters }: IAutoMovieResolveShadowProfile.IProps = props;
  if (enabled && filters !== undefined)
    props.lights.forEach(
      (
        light: Pick<IAutoMovieLight, "id" | "type" | "castShadow">,
        index: number,
      ): void => {
        if (
          light.castShadow === true &&
          light.type !== "area" &&
          !(filters[light.type] ?? []).includes(type)
        )
          out.push(
            "type",
            `$input.lights[${index}].castShadow`,
            `The renderer cannot draw the "${type}" shadow of the ${light.type} light "${light.id}"; it states ${(filters[light.type] ?? []).join(", ") || "no filter"} for that kind.`,
            light.castShadow,
          );
      },
    );
  return toValidation(out.items, (): IAutoMovieResolveShadowProfile.IProfile => ({
    enabled,
    type,
    casters: props.lights
      .filter(
        (light: Pick<IAutoMovieLight, "id" | "type" | "castShadow">): boolean =>
          enabled && light?.type !== "area" && light?.castShadow === true,
      )
      .map(
        (
          light: Pick<IAutoMovieLight, "id" | "type" | "castShadow">,
        ): { light: string; depthFaces: number; filterDraws: number } => ({
          light: light.id,
          depthFaces: light.type === "point" ? 6 : 1,
          filterDraws: type === "vsm" ? 2 : 0,
        }),
      ),
  }));
}
