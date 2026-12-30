import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withCountLimits } from "../authored-measures/withCountLimits";
import { touching } from "../contact-surfaces/touching";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { TOOTHBRUSH_BUILD } from "./TOOTHBRUSH_BUILD";
import { TOOTHBRUSH_COLORS } from "./TOOTHBRUSH_COLORS";
import { drawCareItem } from "./drawCareItem";

/**
 * A toothbrush lying along `+Z`: a round handle from its butt and, as wide as
 * the handle, the head that ends it with its rows of tufts standing up.
 */
export function createToothbrushArchetype(
  params: AutoMovieArchetypeToothbrush.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeToothbrush.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const headLength = quantity<Dimension>("headLength");
  const bristleHeight = quantity<Dimension>("bristleHeight");
  const neck = difference<Dimension>(length, headLength);
  const radius = scaled<Dimension>(0.5, width);
  const build = { ...TOOTHBRUSH_BUILD, ...params.build };
  const colors = { ...TOOTHBRUSH_COLORS, ...params.colors };
  // The rows from `-X` to `+X`, about the head's middle.
  const outermost = scaled<never>(
    scaled<never>(0.5, difference<never>(build.rows, 1)),
    build.rowSpacing,
  );
  const id = "tuft{row}";
  const across = difference<Scoped>(
    scaled<Scoped>({ dimension: "{row.previous}" }, build.rowSpacing), outermost,
  );
  const tuft = scaled<Dimension>(build.tuft, width);
  const { squeeze } = params;
  const count = {
    name: "rows", value: build.rows, least: 1, most: MOST_COPIES,
    reason: "The brush has a row of tufts.",
  };
  const draw = withCountLimits(drawCareItem("toothbrush", params, seed), [
    [count.name, count.value, count.least, count.reason],
  ]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.toothbrush,
    draw,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: neck } },
        },
        color: colors.handle,
        roughness: SURFACE_ROUGHNESS.mouldedPlastic,
      },
      {
        id: "head",
        shape: {
          type: "box",
          width,
          height: difference(quantity("headHeight"), bristleHeight),
          depth: headLength,
        },
        color: colors.head,
        roughness: SURFACE_ROUGHNESS.mouldedPlastic,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: length } },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
    ],
    groups: [{
      index: "row",
      first: 1,
      count,
      each: {
        parts: [{
          id,
          shape: {
            type: "cylinder" as const,
            radius: scaled<Dimension>(0.5, tuft),
            height: bristleHeight,
          },
          color: colors.tufts,
          roughness: SURFACE_ROUGHNESS.bristles,
          ...(squeeze === undefined ? {} : { yields: squeeze }),
        }],
        repeats: [{
          parts: [id],
          at: {
            part: "head",
            align: { y: "max" as const },
            offset: { x: scaled<Scoped>(across, width) },
          },
          course: {
            type: "line" as const,
            along: "z" as const,
            align: "center" as const,
            // The tufts keep the border at the head's ends that they keep at its sides.
            length: difference<Dimension>(
              headLength,
              scaled(difference<never>(1, scaled<never>(2, outermost)), width),
            ),
          },
          spacing: { least: sum<Dimension>(tuft, quantity("tuftGap")) },
        }],
        connections: [{
          parent: { part: null },
          child: { part: id, align: { y: "min" } },
        }],
      },
    }],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length: neck,
      },
      {
        id: "face",
        at: {
          part: "head",
          align: { y: "max" },
          offset: { y: bristleHeight },
        },
        width,
        depth: headLength,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = GroomingPropDrawDimension;
