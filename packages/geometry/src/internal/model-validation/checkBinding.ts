import { AutoMovieTextureCoordinateSource } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICheckBindingProps } from "./ICheckBindingProps";
import type { ITextureUAxis } from "./ITextureUAxis";
import type { ITextureVAxis } from "./ITextureVAxis";

/**
 * Reject excessive normalized spans or warn when1/abs(scale) exceeds a
 * surface-metre span unless clamped.
 *
 * Two fixed axes carry their own scale/wrap and exact slot path.
 *
 * Omitted/source-uv coordinates are exempt; invalid scale admission belongs to
 * validateTextureBinding.
 *
 * Normalized1e-9 slack, relative tile slack and warning/error distinction are
 * stated.
 *
 * Two axes use constant arithmetic and diagnostic text work.
 *
 * Both axes share the measured part span and existing material/slot identity.
 *
 * Only caller-owned diagnostics remain; no UV rewrite or texture resource is
 * acquired.
 */
export function checkBinding(props: ICheckBindingProps): void {
  const source: AutoMovieTextureCoordinateSource | undefined =
    props.binding.coordinateSource;
  if (source === undefined || source === "source-uv") return;
  const axes: (ITextureUAxis | ITextureVAxis)[] = [
    {
      name: "u" as const,
      span: props.span.u,
      scale: props.binding.transform?.scale.x,
      wrap: props.binding.sampler?.wrapS,
    },
    {
      name: "v" as const,
      span: props.span.v,
      scale: props.binding.transform?.scale.y,
      wrap: props.binding.sampler?.wrapT,
    },
  ];
  for (const axis of axes) {
    const path: string = `${props.path}.material.${props.slot}.${axis.name}`;
    if (source === "normalized") {
      // A declared normalized set covers its surface exactly once, so a span
      // past one is the declaration disagreeing with the geometry rather than a
      // scale anyone chose. Reported without the transform, because the
      // contradiction is in the set itself.
      if (axis.span > 1 + weldDistance(1))
        props.out.push(
          "type",
          path,
          `part "${props.part.id}" spans ${axis.span} in ${axis.name} but material "${props.material.id}" declares "normalized" texture coordinates on ${props.slot}; a normalized set covers its surface exactly once, so declare "surface-metres" or normalize the set`,
          axis.span,
          axis.span - 1,
        );
      continue;
    }
    // "surface-metres": the span is the surface's own extent and 1 / scale is
    // the tile the finish claims, so the two are directly comparable metres.
    if (axis.scale === undefined) continue;
    if (axis.scale === 0) continue;
    if (axis.wrap === "clamp") continue;
    const tile: number = 1 / Math.abs(axis.scale);
    if (tile <= axis.span + weldDistance(axis.span)) continue;
    props.out.warn(
      "range",
      path,
      `part "${props.part.id}" spans ${axis.span} m in ${axis.name} but material "${props.material.id}" implies a tile of ${tile} m on ${props.slot}; the surface cannot show one whole turn of a repeating image, so state the tile the surface can carry or clamp the axis to declare a deliberate fit`,
      tile,
      tile - axis.span,
    );
  }
}
