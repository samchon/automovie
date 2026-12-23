import type { IProductionConfigProps } from "../configuration/IProductionConfigProps";
import type { AuthoredLayer } from "./AuthoredLayer";

/**
 * Selects the narrative layers authored by the declared production route.
 */
export function productionLayers(
  props: IProductionConfigProps,
): readonly AuthoredLayer[] {
  return props.mode === "long"
    ? ["settings", "treatments", "scripts", "screenplay"]
    : props.mode === "short"
      ? ["brief", "screenplay"]
      : [];
}
