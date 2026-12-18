import type {
  IAutoMovieBody,
  IAutoMovieCompiledModel,
} from "@automovie/interface";

import type { IAutoMovieArchetypeProps } from "../../models/core/IAutoMovieArchetypeProps";

/**
 * Construct the model body from one archetype's declared physical metadata. A
 * visual-only archetype has a null body. An unknown coefficient stays absent;
 * the body never invents a rebound.
 *
 * @param props Derived mass properties and declared or measured contact data.
 * @returns A fresh body with fresh centre, drag and contact records, or null
 *   without mass properties.
 */
export function createArchetypeBody<
  Physical extends IAutoMovieCompiledModel.IMassProperties | null,
>(props: Props<Physical>): Physical extends null ? null : IAutoMovieBody;

export function createArchetypeBody(
  props: Props<IAutoMovieCompiledModel.IMassProperties | null>,
): IAutoMovieBody | null {
  const properties: IAutoMovieCompiledModel.IMassProperties | null =
    props.properties;
  if (properties === null) return null;
  return {
    mass: properties.mass,
    centerOfMass: { ...properties.centerOfMass },
    ...(props.friction === null ? {} : { friction: props.friction }),
    ...(props.kineticFriction === null
      ? {}
      : { kineticFriction: props.kineticFriction }),
    ...(props.restitution === null ? {} : { restitution: props.restitution }),
    ...(props.drag === null ? {} : { drag: { ...props.drag } }),
    ...(props.contact === null ? {} : { contact: { ...props.contact } }),
  };
}
/**
 * The existing scalar body metadata and the mass properties it describes.
 */
type Props<Physical extends IAutoMovieCompiledModel.IMassProperties | null> = Pick<
  IAutoMovieArchetypeProps<string, string, Physical>,
  | "properties"
  | "friction"
  | "kineticFriction"
  | "restitution"
  | "drag"
  | "contact"
>;
