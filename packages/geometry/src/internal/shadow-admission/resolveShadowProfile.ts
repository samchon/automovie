import type {
  IAutoMovieLight,
  IAutoMovieResolveShadowProfile,
  IAutoMovieSceneShadows,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { foldConstraintFindings } from "../validation-shared/foldConstraintFindings";

/**
 * The shadow maps of a pass, one for each casting light that the renderer draws.
 *
 * A light whose shadow it cannot draw with the policy's filter is told and left out
 * alone.
 */
export function resolveShadowProfile(
  props: IAutoMovieResolveShadowProfile.IProps,
): IAutoMovieResolveShadowProfile.IResult {
  // A pass with no shadow policy draws no shadow map.
  const enabled: boolean = props.shadows?.enabled ?? false;
  const type: IAutoMovieSceneShadows["type"] = props.shadows?.type ?? "pcf";
  const out: IAutoMovieViolationCollector =
    new AutoMovieGeometryViolationCollector();
  const { filters }: IAutoMovieResolveShadowProfile.IProps = props;
  const casters: IAutoMovieResolveShadowProfile.ICaster[] = [];
  if (enabled)
    props.lights.forEach(
      (
        light: Pick<IAutoMovieLight, "id" | "type" | "castShadow">,
        index: number,
      ): void => {
        if (light.castShadow !== true) return;
        const drawn: readonly IAutoMovieSceneShadows["type"][] =
          filters === undefined ? [type] : filters[light.type] ?? [];
        if (drawn.includes(type))
          casters.push({
            light: light.id,
            depthFaces: light.type === "point" || light.type === "area" ? 6 : 1,
            filterDraws: type === "vsm" ? 2 : 0,
          });
        else
          out.push(
            "type",
            `$input.lights[${index}].castShadow`,
            `The renderer cannot draw the "${type}" shadow of the ${light.type} light "${light.id}"; it states ${drawn.join(", ") || "no filter"} for that kind.`,
            light.castShadow,
          );
      },
    );
  const value: IAutoMovieResolveShadowProfile.IProfile = { enabled, type, casters };
  const { errors, ...advice }: ReturnType<typeof foldConstraintFindings> =
    foldConstraintFindings(out.items);
  return errors.length === 0
    ? { success: true, value, ...advice }
    : { success: false, value, errors, ...advice };
}
